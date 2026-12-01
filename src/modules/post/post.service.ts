import crypto from "crypto";
import { Types } from "mongoose";
import { postRepository } from "../../db/repositories/post.repository";
import { userRepository } from "../../db/repositories/user.repository";
import { AppError } from "../../utils/app-error";
import s3Service from "../../utils/s3.service";
import { CreatePostDto, UpdatePostDto, PaginationQueryDto } from "./post.types";

export class PostService {
  async createPost(userId: string, dto: CreatePostDto, files?: Express.Multer.File[]) {
    if (!dto.content && (!files || files.length === 0)) {
      throw new AppError("Post content or attachments is required", 400);
    }

    let tagIds: Types.ObjectId[] = [];
    if (dto.tags?.length) {
      const uniqueTags = [...new Set(dto.tags)];
      const users = await userRepository.find({ _id: { $in: uniqueTags } });
      if (users.length !== uniqueTags.length) {
        throw new AppError("One or more tagged users not found", 404);
      }
      tagIds = uniqueTags.map((id) => new Types.ObjectId(id));
    }

    let folderId: string | undefined;
    let attachments: string[] = [];

    if (files && files.length > 0) {
      folderId = crypto.randomUUID();
      attachments = await s3Service.uploadFiles({
        files,
        path: `users/${userId}/posts/${folderId}`,
      });
    }

    return postRepository.create({
      content: dto.content,
      attachments,
      folderId,
      createdBy: new Types.ObjectId(userId),
      tags: tagIds,
      allowComments: dto.allowComments,
      availability: dto.availability,
    });
  }

  async getAllPosts(userId: string, query: PaginationQueryDto) {
    const { page, limit } = query;
    const skip = (page - 1) * limit;
    const filter = { createdBy: new Types.ObjectId(userId) };

    const [posts, total] = await Promise.all([
      postRepository.find(filter, undefined, {
        sort: { createdAt: -1 },
        skip,
        limit,
      }),
      postRepository.countDocuments(filter),
    ]);

    return {
      posts,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getPostById(postId: string) {
    const post = await postRepository.findOne({ _id: postId }, undefined, {
      populate: { path: "createdBy", select: "username fullName email avatarUrl" },
    });

    if (!post) {
      throw new AppError("Post not found", 404);
    }

    return post;
  }

  async updatePost(
    userId: string,
    postId: string,
    dto: UpdatePostDto,
    files?: Express.Multer.File[]
  ) {
    const post = await postRepository.findOne({
      _id: postId,
      createdBy: new Types.ObjectId(userId),
    });

    if (!post) {
      throw new AppError("Post not found or you are not authorized", 404);
    }

    if (dto.content !== undefined) {
      post.content = dto.content;
    }
    if (dto.allowComments !== undefined) {
      post.allowComments = dto.allowComments;
    }
    if (dto.availability !== undefined) {
      post.availability = dto.availability;
    }

    if (dto.removeFiles?.length) {
      const currentAttachments = post.attachments || [];
      for (const key of dto.removeFiles) {
        if (!currentAttachments.includes(key)) {
          throw new AppError(`File not found in post attachments: ${key}`, 400);
        }
      }
      await s3Service.deleteFiles(dto.removeFiles);
      post.attachments = currentAttachments.filter((key) => !dto.removeFiles!.includes(key));
    }

    if (files && files.length > 0) {
      const folderId = post.folderId || crypto.randomUUID();
      post.folderId = folderId;
      const uploadedKeys = await s3Service.uploadFiles({
        files,
        path: `users/${userId}/posts/${folderId}`,
      });
      post.attachments = [...(post.attachments || []), ...uploadedKeys];
    }

    if (dto.tags?.length) {
      const uniqueTags = [...new Set(dto.tags)];
      const users = await userRepository.find({ _id: { $in: uniqueTags } });
      if (users.length !== uniqueTags.length) {
        throw new AppError("One or more tagged users not found", 404);
      }

      const existingTagIds = new Set((post.tags || []).map((id) => id.toString()));
      for (const tagId of uniqueTags) {
        if (!existingTagIds.has(tagId)) {
          post.tags = [...(post.tags || []), new Types.ObjectId(tagId)];
          existingTagIds.add(tagId);
        }
      }
    }

    if (dto.removeTags?.length) {
      const removeSet = new Set(dto.removeTags);
      post.tags = (post.tags || []).filter((id) => !removeSet.has(id.toString()));
    }

    if (!post.content && (!post.attachments || post.attachments.length === 0)) {
      throw new AppError("Post must have content or attachments", 400);
    }

    await post.save();
    return post;
  }

  async deletePost(userId: string, postId: string) {
    const post = await postRepository.findOne({
      _id: postId,
      createdBy: new Types.ObjectId(userId),
    });

    if (!post) {
      throw new AppError("Post not found or you are not authorized", 404);
    }

    if (post.folderId && post.attachments && post.attachments.length > 0) {
      try {
        await s3Service.deleteFiles(post.attachments);
      } catch {
      }
    }

    await postRepository.deleteOne({ _id: post._id });
  }

  async likeUnlikePost(userId: string, postId: string, flag?: string) {
    const update =
      flag === "unlike"
        ? { $pull: { likes: new Types.ObjectId(userId) } }
        : { $addToSet: { likes: new Types.ObjectId(userId) } };

    const post = await postRepository.findOneAndUpdate({ _id: postId }, update);
    if (!post) {
      throw new AppError("Post not found", 404);
    }

    return post;
  }
}

export const postService = new PostService();
