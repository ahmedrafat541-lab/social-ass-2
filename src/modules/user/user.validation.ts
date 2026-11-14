import { z } from "zod";

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const userIdParamSchema = z.object({
  userId: z.string().regex(objectIdRegex, "Invalid user ID"),
});

export const followerIdParamSchema = z.object({
  followerId: z.string().regex(objectIdRegex, "Invalid follower ID"),
});

export const updateProfileSchema = z.object({
  username: z
    .string()
    .min(3)
    .max(30)
    .regex(/^[a-zA-Z0-9_]+$/, "Username can only contain letters, numbers, and underscores")
    .optional(),
  fullName: z.string().min(2).max(60).optional(),
  bio: z.string().max(250).optional(),
  avatarUrl: z.string().url().or(z.literal("")).optional(),
});

export const updatePrivacySchema = z.object({
  isPrivate: z.boolean(),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1),
    newPassword: z.string().min(8).max(64),
    confirmNewPassword: z.string().min(8).max(64),
  })
  .superRefine((data, ctx) => {
    if (data.newPassword !== data.confirmNewPassword) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "New passwords do not match",
        path: ["confirmNewPassword"],
      });
    }
    if (data.currentPassword === data.newPassword) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "New password must be different from current password",
        path: ["newPassword"],
      });
    }
  });

export const searchUsersQuerySchema = z.object({
  q: z.string().min(1).max(50),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});
