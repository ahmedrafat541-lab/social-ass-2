import { z } from "zod";
import {
  registerSchema,
  confirmEmailSchema,
  resendOtpSchema,
  loginSchema,
  refreshTokenSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  googleAuthSchema,
} from "./auth.validation";

export type RegisterDto = z.infer<typeof registerSchema>;
export type ConfirmEmailDto = z.infer<typeof confirmEmailSchema>;
export type ResendOtpDto = z.infer<typeof resendOtpSchema>;
export type LoginDto = z.infer<typeof loginSchema>;
export type RefreshTokenDto = z.infer<typeof refreshTokenSchema>;
export type ForgotPasswordDto = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordDto = z.infer<typeof resetPasswordSchema>;
export type GoogleAuthDto = z.infer<typeof googleAuthSchema>;

export interface AuthTokensResponse {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    username: string;
    email: string;
    fullName: string;
    avatarUrl: string;
    isPrivate: boolean;
  };
}
