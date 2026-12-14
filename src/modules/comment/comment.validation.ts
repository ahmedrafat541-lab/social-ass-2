import { z } from "zod";

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const postIdParamSchema = z.object({
  postId: z.string().regex(objectIdRegex, "Invalid post ID"),
});

export const commentIdParamSchema = z.object({
  commentId: z.string().regex(objectIdRegex, "Invalid comment ID"),
});

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const createCommentSchema = z.object({
  content: z.preprocess(
    (val) => (typeof val === "string" && val.trim() === "" ? undefined : val),
    z.string().trim().min(1).max(2000).optional()
  ),
  parentId: z.string().regex(objectIdRegex, "Invalid parent comment ID").optional(),
});

export const updateCommentSchema = z.object({
  content: z.string().trim().min(1).max(2000),
});
