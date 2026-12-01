import { z } from "zod";
import {
  createPostSchema,
  updatePostSchema,
  paginationQuerySchema,
} from "./post.validation";

export type CreatePostDto = z.infer<typeof createPostSchema>;
export type UpdatePostDto = z.infer<typeof updatePostSchema>;
export type PaginationQueryDto = z.infer<typeof paginationQuerySchema>;
