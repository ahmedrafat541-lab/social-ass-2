import { Types } from "mongoose";
import { commentRepository } from "../../db/repositories/comment.repository";
import { postRepository } from "../../db/repositories/post.repository";
import { notificationRepository } from "../../db/repositories/notification.repository";
import { notificationService } from "../notification/notification.service";
import { postService } from "../post/post.service";
import { AllowCommentsEnum } from "../../db/models/post.model";
import { NotificationTypeEnum } from "../../db/models/notification.model";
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

    const allowed = await postService.canViewPost(userId, post);
    if (!allowed) {
      throw new AppError("You are not allowed to comment on this post", 403);
    }

    if (post.allowComments === AllowCommentsEnum.deny) {
      throw new AppError("Comments are disabled on this post", 403);
    }

    let parentComment = null;
    if (dto.parentId) {
      parentComment = await commentRepository.findById(dto.parentId);
      if (!parentComment || parentComment.isDeleted) {
        throw new AppError("Parent comment not found", 404);
      }
      if (parentComment.postId.toString() !== post._id.toString()) {
        throw new AppError("Parent comment does not belong to this post", 400);
      }
    }

    let attachments: string[] = [];
    if (files && files.length > 0) {
      attachments = await s3Service.uploadFiles({
        files,
        path: `posts/${post._id}/comments`,
      });
    }

    let comment;
    try {
      comment = await commentRepository.create({
        content: dto.content,
        attachments,
        postId: post._id,
        parentId: dto.parentId ? new Types.ObjectId(dto.parentId) : null,
        createdBy: new Types.ObjectId(userId),
      });
    } catch (error) {
      if (attachments.length > 0) {
        try {
          await s3Service.deleteFiles(attachments);
        } catch (err) {
          console.log("s3 rollback error:", err);
        }
      }
      throw error;
    }

    const recipientId = parentComment
      ? parentComment.createdBy.toString()
      : post.createdBy.toString();

    if (recipientId !== userId) {
      try {
        await notificationService.createNotification(userId, {
          recipient_id: recipientId,
          type: parentComment ? NotificationTypeEnum.REPLY : NotificationTypeEnum.COMMENT,
          target_id: post._id.toString(),
          comment_id: comment._id.toString(),
        });
      } catch (error) {
        console.error(error);
      }
    }

    return comment;
  }

  async getPostComments(viewerId: string, postId: string, query: PaginationQueryDto) {
    const post = await postRepository.findById(postId);
    if (!post) {
      throw new AppError("Post not found", 404);
    }

    const allowed = await postService.canViewPost(viewerId, post);
    if (!allowed) {
      throw new AppError("You are not allowed to view comments on this post", 403);
    }

    const { page, limit } = query;
    const skip = (page - 1) * limit;
    const filter = { postId: new Types.ObjectId(postId), parentId: null };

    const [comments, total] = await Promise.all([
      commentRepository.find(filter, undefined, {
        sort: { createdAt: -1 },
        skip,
        limit,
        populate: { path: "createdBy", select: "username fullName avatarUrl" },
      }),
      commentRepository.countDocuments(filter),
    ]);

    const commentsWithReplies = await Promise.all(
      comments.map(async (comment) => {
        const replies = await commentRepository.find(
          { parentId: comment._id },
          undefined,
          {
            sort: { createdAt: 1 },
            populate: { path: "createdBy", select: "username fullName avatarUrl" },
          }
        );
        return {
          ...comment.toObject(),
          replies,
        };
      })
    );

    return {
      comments: commentsWithReplies,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getCommentById(viewerId: string, commentId: string) {
    const comment = await commentRepository.findOne({ _id: commentId }, undefined, {
      populate: { path: "createdBy", select: "username fullName avatarUrl" },
    });

    if (!comment) {
      throw new AppError("Comment not found", 404);
    }

    const post = await postRepository.findById(comment.postId.toString());
    if (!post) {
      throw new AppError("Post not found", 404);
    }

    const allowed = await postService.canViewPost(viewerId, post);
    if (!allowed) {
      throw new AppError("You are not allowed to view this comment", 403);
    }

    return comment;
  }

  async updateComment(userId: string, commentId: string, dto: UpdateCommentDto) {
    const comment = await commentRepository.findOne({
      _id: commentId,
      createdBy: new Types.ObjectId(userId),
    });

    if (!comment) {
      throw new AppError("Comment not found or not authorized", 404);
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

    const allCommentIds: Types.ObjectId[] = [comment._id];
    const allAttachments: string[] = [...(comment.attachments || [])];

    let parentIds: Types.ObjectId[] = [comment._id];
    while (parentIds.length > 0) {
      const replies = await commentRepository.find({ parentId: { $in: parentIds } });
      if (replies.length === 0) break;
      parentIds = replies.map((r) => r._id);
      for (const reply of replies) {
        allCommentIds.push(reply._id);
        if (reply.attachments && reply.attachments.length > 0) {
          allAttachments.push(...reply.attachments);
        }
      }
    }

    await commentRepository.deleteMany({ _id: { $in: allCommentIds } });
    await notificationRepository.deleteByCommentIds(allCommentIds);

    if (allAttachments.length > 0) {
      try {
        await s3Service.deleteFiles(allAttachments);
      } catch (err) {
        console.log("s3 delete error:", err);
      }
    }
  }
}

export const commentService = new CommentService();