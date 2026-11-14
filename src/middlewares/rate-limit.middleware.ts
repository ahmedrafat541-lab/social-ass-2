import { Request, Response, NextFunction } from "express";
import { redisService } from "../config/redis";
import { AppError } from "../utils/app-error";

export const rateLimiter = (prefix: string, maxRequests: number, windowSeconds: number) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const ip = req.ip || req.socket.remoteAddress || "unknown";
      const key = `ratelimit:${prefix}:${ip}`;
      const requests = await redisService.incrementRateLimit(key, windowSeconds);

      if (requests > maxRequests) {
        return next(new AppError("Too many requests, try again later", 429));
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};