import { Request, Response } from "express";
import { asyncHandler } from "../../utils/async-handler";
import { successResponse } from "../../utils/response";
import { authService } from "./auth.service";

export class AuthController {
  register = asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.register(req.body);
    return successResponse({
      res,
      statusCode: 201,
      message: "Registered successfully, check your email for OTP",
      data: result,
    });
  });

  confirmEmail = asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.confirmEmail(req.body);
    return successResponse({ res, message: "Email verified successfully", data: result });
  });

  resendOtp = asyncHandler(async (req: Request, res: Response) => {
    await authService.resendVerificationOtp(req.body);
    return successResponse({ res, message: "OTP sent to your email" });
  });

  login = asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.login(req.body);
    return successResponse({ res, message: "Logged in successfully", data: result });
  });

  refreshToken = asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.refreshToken(req.body);
    return successResponse({ res, message: "Token refreshed", data: result });
  });

  logout = asyncHandler(async (req: Request, res: Response) => {
    const user = req.user!;
    const { refreshToken } = req.body;
    await authService.logout(user.id, user.jti, user.exp, refreshToken);
    return successResponse({ res, message: "Logged out successfully" });
  });

  forgotPassword = asyncHandler(async (req: Request, res: Response) => {
    await authService.forgotPassword(req.body);
    return successResponse({ res, message: "Reset OTP sent to your email" });
  });

  resetPassword = asyncHandler(async (req: Request, res: Response) => {
    await authService.resetPassword(req.body);
    return successResponse({ res, message: "Password reset successfully" });
  });

  googleAuth = asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.googleLogin(req.body);
    return successResponse({ res, message: "Logged in with Google", data: result });
  });
}

export const authController = new AuthController();