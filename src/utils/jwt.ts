import jwt, { SignOptions } from "jsonwebtoken";
import crypto from "crypto";
import { env } from "../config/env";

export interface TokenPayload {
  userId: string;
  email: string;
  jti: string;
  iat?: number;
  exp?: number;
}

export const signAccessToken = (userId: string, email: string): { token: string; jti: string } => {
  const jti = crypto.randomUUID();
  const options: SignOptions = {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN as SignOptions["expiresIn"],
  };
  const token = jwt.sign({ userId, email, jti }, env.JWT_ACCESS_SECRET, options);
  return { token, jti };
};

export const signRefreshToken = (userId: string, email: string): { token: string; jti: string } => {
  const jti = crypto.randomUUID();
  const options: SignOptions = {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN as SignOptions["expiresIn"],
  };
  const token = jwt.sign({ userId, email, jti }, env.JWT_REFRESH_SECRET, options);
  return { token, jti };
};

export const verifyAccessToken = (token: string): TokenPayload => {
  return jwt.verify(token, env.JWT_ACCESS_SECRET) as TokenPayload;
};

export const verifyRefreshToken = (token: string): TokenPayload => {
  return jwt.verify(token, env.JWT_REFRESH_SECRET) as TokenPayload;
};
