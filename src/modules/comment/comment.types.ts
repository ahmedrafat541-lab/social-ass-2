import { z } from "zod";
import {
  createCommentSchema,
  updateCommentSchema,
  paginationQuerySchema,
} from "./comment.validation";

export type CreateCommentDto = z.infer<typeof createCommentSchema>;
export type UpdateCommentDto = z.infer<typeof updateCommentSchema>;
export type PaginationQueryDto = z.infer<typeof paginationQuerySchema>;
