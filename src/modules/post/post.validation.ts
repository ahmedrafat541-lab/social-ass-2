import { z } from "zod";
import { AllowCommentsEnum, AvailabilityEnum } from "../../db/models/post.model";

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const objectIdArraySchema = z
  .union([
    z.array(z.string().regex(objectIdRegex, "Invalid user ID")),
    z.string().regex(objectIdRegex, "Invalid user ID"),
  ])
  .transform((val) => (Array.isArray(val) ? val : [val]));

const stringArraySchema = z
  .union([z.array(z.string().min(1)), z.string().min(1)])
  .transform((val) => (Array.isArray(val) ? val : [val]));

export const postIdParamSchema = z.object({
  postId: z.string().regex(objectIdRegex, "Invalid post ID"),
});

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const createPostSchema = z.object({
  content: z.string().trim().min(1).max(5000).optional(),
  allowComments: z.nativeEnum(AllowCommentsEnum).optional(),
  availability: z.nativeEnum(AvailabilityEnum).optional(),
  tags: objectIdArraySchema.optional(),
});

export const updatePostSchema = z.object({
  content: z.string().trim().min(1).max(5000).optional(),
  allowComments: z.nativeEnum(AllowCommentsEnum).optional(),
  availability: z.nativeEnum(AvailabilityEnum).optional(),
  tags: objectIdArraySchema.optional(),
  removeTags: objectIdArraySchema.optional(),
  removeFiles: stringArraySchema.optional(),
});

export const likePostQuerySchema = z.object({
  flag: z.enum(["like", "unlike"]).optional(),
  action: z.enum(["like", "unlike"]).optional(),
});
