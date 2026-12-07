import { Request, Response } from "express";
import { asyncHandler } from "../../utils/async-handler";
import { successResponse } from "../../utils/response";
import { postService } from "./post.service";
import { PaginationQueryDto } from "./post.types";

export class PostController {
  createPost = asyncHandler(async (req: Request, res: Response) => {
    const files = req.files as Express.Multer.File[] | undefined;
    const post = await postService.createPost(req.user!.id, req.body, files);
    return successResponse({
      res,
      statusCode: 201,
      message: "Post created successfully",
      data: post,
    });
  });

  getAllPosts = asyncHandler(async (req: Request, res: Response) => {
    const result = await postService.getAllPosts(
      req.user!.id,
      req.query as unknown as PaginationQueryDto
    );
    return successResponse({ res, data: result });
  });

  getFeed = asyncHandler(async (req: Request, res: Response) => {
    const result = await postService.getFeed(
      req.user!.id,
      req.query as unknown as PaginationQueryDto
    );
    return successResponse({ res, data: result });
  });

  getPostById = asyncHandler(async (req: Request, res: Response) => {
    const post = await postService.getPostById(req.user!.id, req.params.postId);
    return successResponse({ res, data: post });
  });

  updatePost = asyncHandler(async (req: Request, res: Response) => {
    const files = req.files as Express.Multer.File[] | undefined;
    const post = await postService.updatePost(
      req.user!.id,
      req.params.postId,
      req.body,
      files
    );
    return successResponse({
      res,
      message: "Post updated successfully",
      data: post,
    });
  });

  deletePost = asyncHandler(async (req: Request, res: Response) => {
    await postService.deletePost(req.user!.id, req.params.postId);
    return successResponse({
      res,
      message: "Post deleted successfully",
    });
  });

  likeUnlikePost = asyncHandler(async (req: Request, res: Response) => {
    const flag = (req.query.flag || req.query.action) as string | undefined;
    const post = await postService.likeUnlikePost(req.user!.id, req.params.postId, flag);
    return successResponse({
      res,
      message: flag === "unlike" ? "Post unliked" : "Post liked",
      data: post,
    });
  });
}

export const postController = new PostController();
