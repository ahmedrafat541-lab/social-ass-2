import { Request, Response } from "express";
import { asyncHandler } from "../../utils/async-handler";
import { successResponse } from "../../utils/response";
import { commentService } from "./comment.service";
import { PaginationQueryDto } from "./comment.types";

export class CommentController {
  createComment = asyncHandler(async (req: Request, res: Response) => {
    const files = req.files as Express.Multer.File[] | undefined;
    const comment = await commentService.createComment(
      req.user!.id,
      req.params.postId,
      req.body,
      files
    );
    return successResponse({
      res,
      statusCode: 201,
      message: "Comment created successfully",
      data: comment,
    });
  });

  getPostComments = asyncHandler(async (req: Request, res: Response) => {
    const result = await commentService.getPostComments(
      req.user!.id,
      req.params.postId,
      req.query as unknown as PaginationQueryDto
    );
    return successResponse({ res, data: result });
  });

  getCommentById = asyncHandler(async (req: Request, res: Response) => {
    const comment = await commentService.getCommentById(req.user!.id, req.params.commentId);
    return successResponse({ res, data: comment });
  });

  updateComment = asyncHandler(async (req: Request, res: Response) => {
    const comment = await commentService.updateComment(
      req.user!.id,
      req.params.commentId,
      req.body
    );
    return successResponse({
      res,
      message: "Comment updated successfully",
      data: comment,
    });
  });

  deleteComment = asyncHandler(async (req: Request, res: Response) => {
    await commentService.deleteComment(req.user!.id, req.params.commentId);
    return successResponse({
      res,
      message: "Comment deleted successfully",
    });
  });
}

export const commentController = new CommentController();
