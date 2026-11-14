import { OAuth2Client } from "google-auth-library";
import { userRepository } from "../../db/repositories/user.repository";
import { AuthProvider, UserDocument } from "../../db/models/user.model";
import { redisService } from "../../config/redis";
import { AppError } from "../../utils/app-error";
import { hashText, compareHash, sha256 } from "../../utils/hash";
import { generateNumericOtp } from "../../utils/otp";
import { sendEmail } from "../../utils/email";
import { signAccessToken, signRefreshToken, verifyRefreshToken } from "../../utils/jwt";
import { env } from "../../config/env";
import {
  RegisterDto,
  ConfirmEmailDto,
  ResendOtpDto,
  LoginDto,
  RefreshTokenDto,
  ForgotPasswordDto,
  ResetPasswordDto,
  GoogleAuthDto,
  AuthTokensResponse,
} from "./auth.types";

const googleClient = new OAuth2Client(env.GOOGLE_CLIENT_ID);
const MAX_OTP_ATTEMPTS = 5;

export class AuthService {
  // generate tokens and save refresh token in redis
  private async createSession(user: UserDocument): Promise<AuthTokensResponse> {
    const userId = user._id.toString();
    const access = signAccessToken(userId, user.email);
    const refresh = signRefreshToken(userId, user.email);

    await redisService.storeRefreshToken(userId, refresh.jti, sha256(refresh.token), 7 * 24 * 60 * 60);

    return {
      accessToken: access.token,
      refreshToken: refresh.token,
      user: {
        id: userId,
        username: user.username,
        email: user.email,
        fullName: user.fullName,
        avatarUrl: user.avatarUrl,
        isPrivate: user.isPrivate,
      },
    };
  }

  async register(dto: RegisterDto) {
    const existingEmail = await userRepository.findOne({ email: dto.email.toLowerCase() });
    if (existingEmail) {
      throw new AppError("email already exists", 409);
    }

    const existingUsername = await userRepository.findOne({ username: dto.username.toLowerCase() });
    if (existingUsername) {
      throw new AppError("username is already taken", 409);
    }

    const hashedPassword = await hashText(dto.password);
    const user = await userRepository.create({
      username: dto.username.toLowerCase(),
      email: dto.email.toLowerCase(),
      fullName: dto.fullName,
      password: hashedPassword,
      isVerified: false,
      provider: AuthProvider.LOCAL,
    });

    let otp = generateNumericOtp(6);
    // console.log("verify otp:", otp);
    let otpHash = await hashText(otp);
    await redisService.setOtp("verify", user.email, otpHash, 600);

    await sendEmail(
      user.email,
      "Verify your email",
      `<p>Hi ${user.fullName},</p><p>Your verification OTP code is: <b>${otp}</b></p>`
    );

    return { email: user.email };
  }

  async confirmEmail(dto: ConfirmEmailDto) {
    const email = dto.email.toLowerCase();
    const user = await userRepository.findOne({ email });
    if (!user) {
      throw new AppError("User not found", 404);
    }

    if (user.isVerified) {
      throw new AppError("Email is already verified", 400);
    }

    const storedOtpHash = await redisService.getOtp("verify", email);
    if (!storedOtpHash) {
      throw new AppError("OTP expired or invalid", 400);
    }

    const attempts = await redisService.incrementOtpAttempts("verify", email);
    if (attempts > MAX_OTP_ATTEMPTS) {
      await redisService.deleteOtp("verify", email);
      throw new AppError("too many failed attempts, please request a new otp", 429);
    }

    const isValid = await compareHash(dto.otp, storedOtpHash);
    if (!isValid) {
      throw new AppError("Invalid OTP", 400);
    }

    await redisService.deleteOtp("verify", email);
    const updatedUser = await userRepository.findOneAndUpdate(
      { _id: user._id },
      { $set: { isVerified: true } }
    );

    if (!updatedUser) {
      throw new AppError("Failed to verify user", 500);
    }

    return this.createSession(updatedUser);
  }

  async resendVerificationOtp(dto: ResendOtpDto) {
    const email = dto.email.toLowerCase();
    const user = await userRepository.findOne({ email });
    if (!user) {
      throw new AppError("User not found", 404);
    }

    if (user.isVerified) {
      throw new AppError("Email is already verified", 400);
    }

    const otp = generateNumericOtp(6);
    const otpHash = await hashText(otp);
    await redisService.setOtp("verify", email, otpHash, 600);

    await sendEmail(
      email,
      "New Verification Code",
      `<p>Your new OTP code is: <b>${otp}</b></p>`
    );
  }

  async login(dto: LoginDto) {
    const user = await userRepository.findByEmailWithPassword(dto.email);
    if (!user || !user.password) {
      throw new AppError("invalid email or password", 401);
    }

    const isPasswordValid = await compareHash(dto.password, user.password);
    if (!isPasswordValid) {
      throw new AppError("invalid email or password", 401);
    }

    if (!user.isVerified) {
      throw new AppError("Please verify your email first", 403);
    }

    return this.createSession(user);
  }

  async refreshToken(dto: RefreshTokenDto) {
    let payload;
    try {
      payload = verifyRefreshToken(dto.refreshToken);
    } catch {
      throw new AppError("Invalid or expired refresh token", 401);
    }

    const storedHash = await redisService.getRefreshToken(payload.userId, payload.jti);
    if (!storedHash || storedHash !== sha256(dto.refreshToken)) {
      throw new AppError("Invalid refresh token", 401);
    }

    await redisService.revokeRefreshToken(payload.userId, payload.jti);

    const user = await userRepository.findById(payload.userId);
    if (!user) {
      throw new AppError("User not found", 404);
    }

    return this.createSession(user);
  }

  async logout(
    userId: string,
    accessJti: string,
    accessExp: number | undefined,
    refreshToken?: string
  ) {
    // blacklist access token on logout
    if (accessExp) {
      const remainingSeconds = Math.floor(accessExp - Date.now() / 1000);
      await redisService.blacklistAccessToken(accessJti, remainingSeconds);
    }

    if (refreshToken) {
      try {
        const decoded = verifyRefreshToken(refreshToken);
        if (decoded.userId === userId) {
          await redisService.revokeRefreshToken(userId, decoded.jti);
        }
      } catch (err) {
        // ignore invalid refresh token on logout
        return;
      }
    }
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    const email = dto.email.toLowerCase();
    const user = await userRepository.findOne({ email });
    if (!user) {
      return;
    }

    let otp = generateNumericOtp(6);
    // console.log("reset otp:", otp);
    let otpHash = await hashText(otp);
    await redisService.setOtp("reset", email, otpHash, 600);

    await sendEmail(
      email,
      "Reset Password",
      `<p>Hi ${user.fullName},</p><p>Your password reset OTP is: <b>${otp}</b></p>`
    );
  }

  async resetPassword(dto: ResetPasswordDto) {
    const email = dto.email.toLowerCase();
    const storedOtpHash = await redisService.getOtp("reset", email);
    if (!storedOtpHash) {
      throw new AppError("OTP expired or not found", 400);
    }

    const attempts = await redisService.incrementOtpAttempts("reset", email);
    if (attempts > MAX_OTP_ATTEMPTS) {
      await redisService.deleteOtp("reset", email);
      throw new AppError("too many attempts, request a new otp", 429);
    }

    const isValid = await compareHash(dto.otp, storedOtpHash);
    if (!isValid) {
      throw new AppError("Invalid OTP", 400);
    }

    await redisService.deleteOtp("reset", email);

    const user = await userRepository.findOne({ email });
    if (!user) {
      throw new AppError("User not found", 404);
    }

    const hashedPassword = await hashText(dto.newPassword);
    await userRepository.updateOne({ _id: user._id }, { $set: { password: hashedPassword } });
    await redisService.revokeAllUserSessions(user._id.toString());
  }

  async googleLogin(dto: GoogleAuthDto) {
    let ticket;
    try {
      ticket = await googleClient.verifyIdToken({
        idToken: dto.idToken,
        audience: env.GOOGLE_CLIENT_ID,
      });
    } catch {
      throw new AppError("Invalid Google token", 401);
    }

    const payload = ticket.getPayload();
    if (!payload || !payload.email) {
      throw new AppError("Google account has no email", 400);
    }

    const email = payload.email.toLowerCase();
    let user = await userRepository.findOne({ email });

    if (!user) {
      const username = email.split("@")[0] + "_" + Date.now().toString().slice(-4);

      user = await userRepository.create({
        username,
        email,
        fullName: payload.name || username,
        avatarUrl: payload.picture || "",
        isVerified: true,
        provider: AuthProvider.GOOGLE,
        googleId: payload.sub,
      });
    } else if (!user.isVerified || !user.googleId) {
      user =
        (await userRepository.findOneAndUpdate(
          { _id: user._id },
          {
            $set: {
              isVerified: true,
              googleId: payload.sub,
            },
          }
        )) || user;
    }

    return this.createSession(user);
  }
}

export const authService = new AuthService();