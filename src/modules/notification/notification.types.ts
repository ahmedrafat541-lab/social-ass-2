import { z } from "zod";
import {
  createNotificationSchema,
  paginationQuerySchema,
} from "./notification.validation";

export type CreateNotificationDto = z.infer<typeof createNotificationSchema>;
export type PaginationQueryDto = z.infer<typeof paginationQuerySchema>;
