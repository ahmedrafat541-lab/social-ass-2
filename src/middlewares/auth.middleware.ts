import { Request, Response, NextFunction } from "express";
import { verifyAccessToken, TokenPayload } from "../utils/jwt";
import { redisService } from "../config/redis";
import { userRepository } from "../db/repositories/user.repository";
import { AppError } from "../utils/app-error";


declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
        username: string;
        jti: string;
        exp?: number;
      };
      decoded?: TokenPayload;
    }
  }
}

export const authenticate = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      throw new AppError("Unauthorized, token is required", 401);
    }

    const [prefix, token] = authHeader.split(" ");
    if (prefix !== "Bearer" || !token) {
      throw new AppError("Unauthorized, invalid token format", 401);
    }

    let decoded: TokenPayload;

    try {
      decoded = verifyAccessToken(token);
    } catch {
      throw new AppError("Invalid or expired token", 401);
    }

    // check if token was blacklisted on logout
    const isBlacklisted = await redisService.isAccessTokenBlacklisted(decoded.jti);
    if (isBlacklisted) {
      throw new AppError("Token is no longer valid, please login again", 401);
    }

    const user = await userRepository.findById(decoded.userId);
    if (!user) {
      throw new AppError("User not found", 401);
    }

    if (!user.isVerified) {
      throw new AppError("Please verify your email first", 403);
    }

    req.decoded = decoded;
    req.user = {
      id: user._id.toString(),
      email: user.email,
      username: user.username,
      jti: decoded.jti,
      exp: decoded.exp,
    };

    next();
  } catch (error) {
    next(error);
  }
};