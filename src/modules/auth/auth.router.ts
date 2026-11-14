import { Router } from "express";
import { authController } from "./auth.controller";
import { validate } from "../../middlewares/validate.middleware";
import { authenticate } from "../../middlewares/auth.middleware";
import { rateLimiter } from "../../middlewares/rate-limit.middleware";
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

const router = Router();

router.post(
  "/register",
  rateLimiter("register", 5, 300),
  validate({ body: registerSchema }),
  authController.register
);

router.post(
  "/confirm-email",
  rateLimiter("confirm_email", 10, 300),
  validate({ body: confirmEmailSchema }),
  authController.confirmEmail
);

router.post(
  "/resend-otp",
  rateLimiter("resend_otp", 3, 300),
  validate({ body: resendOtpSchema }),
  authController.resendOtp
);

router.post(
  "/login",
  rateLimiter("login", 10, 300),
  validate({ body: loginSchema }),
  authController.login
);

router.post(
  "/refresh-token",
  rateLimiter("refresh", 20, 300),
  validate({ body: refreshTokenSchema }),
  authController.refreshToken
);

router.post("/logout", authenticate, authController.logout);

router.post(
  "/forgot-password",
  rateLimiter("forgot_password", 5, 300),
  validate({ body: forgotPasswordSchema }),
  authController.forgotPassword
);

router.post(
  "/reset-password",
  rateLimiter("reset_password", 5, 300),
  validate({ body: resetPasswordSchema }),
  authController.resetPassword
);

router.post(
  "/google",
  rateLimiter("google_auth", 10, 300),
  validate({ body: googleAuthSchema }),
  authController.googleAuth
);

export default router;
