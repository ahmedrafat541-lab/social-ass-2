import { z } from "zod";
import {
  updateProfileSchema,
  updatePrivacySchema,
  changePasswordSchema,
  searchUsersQuerySchema,
  paginationQuerySchema,
} from "./user.validation";

export type UpdateProfileDto = z.infer<typeof updateProfileSchema>;
export type UpdatePrivacyDto = z.infer<typeof updatePrivacySchema>;
export type ChangePasswordDto = z.infer<typeof changePasswordSchema>;
export type SearchUsersQueryDto = z.infer<typeof searchUsersQuerySchema>;
export type PaginationQueryDto = z.infer<typeof paginationQuerySchema>;
