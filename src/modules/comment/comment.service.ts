import { Types } from "mongoose";
import { commentRepository } from "../../db/repositories/comment.repository";
import { postRepository } from "../../db/repositories/post.repository";
import { AllowCommentsEnum } from "../../db/models/post.model";
import { AppError } from "../../utils/app-error";
import s3Service from "../../utils/s3.service";
import { CreateCommentDto, UpdateCommentDto, PaginationQueryDto } from "./comment.types";

export class CommentService {
  async createComment(
    userId: string,
    postId: string,
    dto: CreateCommentDto,
    files?: Express.Multer.File[]
  ) {
    if (!dto.content && (!files || files.length === 0)) {
      throw new AppError("Comment content or attachments is required", 400);
    }

    const post = await postRepository.findById(postId);
    if (!post) {
      throw new AppError("Post not found", 404);
    }

    if (post.allowComments === AllowCommentsEnum.deny) {
      throw new AppError("Comments are disabled on this post", 403);
    }

    let attachments: string[] = [];
    if (files && files.length > 0) {
      attachments = await s3Service.uploadFiles({
        files,
        path: `posts/${post._id}/comments`,
      });
    }

    return commentRepository.create({
      content: dto.content,
      attachments,
      postId: post._id,
      createdBy: new Types.ObjectId(userId),
    });
  }

  async getPostComments(postId: string, query: PaginationQueryDto) {
    const post = await postRepository.findById(postId);
    if (!post) {
      throw new AppError("Post not found", 404);
    }

    const { page, limit } = query;
    const skip = (page - 1) * limit;
    const filter = { postId: new Types.ObjectId(postId) };

    const [comments, total] = await Promise.all([
      commentRepository.find(filter, undefined, {
        sort: { createdAt: -1 },
        skip,
        limit,
        populate: { path: "createdBy", select: "username fullName email avatarUrl" },
      }),
      commentRepository.countDocuments(filter),
    ]);

    return {
      comments,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getCommentById(commentId: string) {
    const comment = await commentRepository.findOne({ _id: commentId }, undefined, {
      populate: { path: "createdBy", select: "username fullName email avatarUrl" },
    });

    if (!comment) {
      throw new AppError("Comment not found", 404);
    }

    return comment;
  }

  async updateComment(userId: string, commentId: string, dto: UpdateCommentDto) {
    const comment = await commentRepository.findOne({
      _id: commentId,
      createdBy: new Types.ObjectId(userId),
    });

    if (!comment) {
      throw new AppError("Comment not found or you are not authorized", 404);
    }

    comment.content = dto.content;
    await comment.save();
    return comment;
  }

  async deleteComment(userId: string, commentId: string) {
    const comment = await commentRepository.findById(commentId);
    if (!comment) {
      throw new AppError("Comment not found", 404);
    }

    const post = await postRepository.findById(comment.postId.toString());
    const isCommentOwner = comment.createdBy.toString() === userId;
    const isPostOwner = post?.createdBy.toString() === userId;

    if (!isCommentOwner && !isPostOwner) {
      throw new AppError("You are not authorized to delete this comment", 403);
    }

    if (comment.attachments && comment.attachments.length > 0) {
      try {
        await s3Service.deleteFiles(comment.attachments);
      } catch {
      }
    }

    await commentRepository.deleteOne({ _id: comment._id });
  }
}

export const commentService = new CommentService();
