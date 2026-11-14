import { Request, Response } from "express";
import { asyncHandler } from "../../utils/async-handler";
import { sendSuccess } from "../../utils/response";
import { authService } from "./auth.service";

export class AuthController {
  register = asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.register(req.body);
    return sendSuccess(res, result, "Registered successfully, check your email for OTP", 201);
  });

  confirmEmail = asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.confirmEmail(req.body);
    return sendSuccess(res, result, "Email verified successfully");
  });

  resendOtp = asyncHandler(async (req: Request, res: Response) => {
    await authService.resendVerificationOtp(req.body);
    return sendSuccess(res, null, "OTP sent to your email");
  });

  login = asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.login(req.body);
    return sendSuccess(res, result, "Logged in successfully");
  });

  refreshToken = asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.refreshToken(req.body);
    return sendSuccess(res, result, "Token refreshed");
  });

  logout = asyncHandler(async (req: Request, res: Response) => {
    const user = req.user!;
    const { refreshToken } = req.body;
    await authService.logout(user.id, user.jti, user.exp, refreshToken);
    return sendSuccess(res, null, "Logged out successfully");
  });

  forgotPassword = asyncHandler(async (req: Request, res: Response) => {
    await authService.forgotPassword(req.body);
    return sendSuccess(res, null, "Reset OTP sent to your email");
  });

  resetPassword = asyncHandler(async (req: Request, res: Response) => {
    await authService.resetPassword(req.body);
    return sendSuccess(res, null, "Password reset successfully");
  });

  googleAuth = asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.googleLogin(req.body);
    return sendSuccess(res, result, "Logged in with Google");
  });
}

export const authController = new AuthController();