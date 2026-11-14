import Redis from "ioredis";
import { env } from "./env";

class RedisService {
  public client: Redis;

  constructor() {
    this.client = new Redis(env.REDIS_URL);

    this.client.on("connect", () => {
      console.log("Redis connected successfully");
    });

    this.client.on("error", (err) => {
      console.error("Redis error:", err);
    });
  }

  // save OTP and reset attempts counter
  async setOtp(type: "verify" | "reset", email: string, otpHash: string, ttlSeconds = 600) {
    const key = `otp:${type}:${email}`;
    const attemptsKey = `otp_attempts:${type}:${email}`;
    await this.client.set(key, otpHash, "EX", ttlSeconds);
    await this.client.set(attemptsKey, "0", "EX", ttlSeconds);
  }

  async getOtp(type: "verify" | "reset", email: string) {
    return this.client.get(`otp:${type}:${email}`);
  }

  async incrementOtpAttempts(type: "verify" | "reset", email: string) {
    const attemptsKey = `otp_attempts:${type}:${email}`;
    return await this.client.incr(attemptsKey);
  }

  async deleteOtp(type: "verify" | "reset", email: string) {
    await this.client.del(`otp:${type}:${email}`, `otp_attempts:${type}:${email}`);
  }

  async storeRefreshToken(userId: string, tokenId: string, token: string, ttlSeconds = 604800) {
    const key = `refresh_token:${userId}:${tokenId}`;
    await this.client.set(key, token, "EX", ttlSeconds);
  }

  async getRefreshToken(userId: string, tokenId: string) {
    const key = `refresh_token:${userId}:${tokenId}`;
    return this.client.get(key);
  }

  async revokeRefreshToken(userId: string, tokenId: string) {
    const key = `refresh_token:${userId}:${tokenId}`;
    await this.client.del(key);
  }

  async revokeAllUserSessions(userId: string) {
    const keys = await this.client.keys(`refresh_token:${userId}:*`);
    if (keys.length > 0) {
      await this.client.del(...keys);
    }
  }

  async blacklistAccessToken(jti: string, ttlSeconds: number) {
    if (ttlSeconds > 0) {
      await this.client.set(`blacklist:access:${jti}`, "1", "EX", ttlSeconds);
    }
  }

  async isAccessTokenBlacklisted(jti: string) {
    const result = await this.client.get(`blacklist:access:${jti}`);
    return result === "1";
  }

  async incrementRateLimit(key: string, windowSeconds: number) {
    const current = await this.client.incr(key);
    if (current === 1) {
      await this.client.expire(key, windowSeconds);
    }
    return current;
  }
}

export const redisService = new RedisService();