import { z } from "zod";
import { NotificationTypeEnum } from "../../db/models/notification.model";

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const notificationIdParamSchema = z.object({
  notificationId: z
    .string()
    .uuid("Invalid notification ID")
    .or(z.string().regex(objectIdRegex, "Invalid notification ID")),
});

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const createNotificationSchema = z.object({
  recipient_id: z.string().regex(objectIdRegex, "Invalid recipient ID"),
  type: z.nativeEnum(NotificationTypeEnum),
  target_id: z.string().regex(objectIdRegex, "Invalid target ID").optional(),
  comment_id: z.string().regex(objectIdRegex, "Invalid comment ID").optional(),
});
