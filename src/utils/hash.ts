import bcrypt from "bcrypt";
import crypto from "crypto";

export const hashText = async (plain: string): Promise<string> => {
  return bcrypt.hash(plain, 10);
};

export const compareHash = async (plain: string, hashed: string): Promise<boolean> => {
  return bcrypt.compare(plain, hashed);
};

export const sha256 = (text: string): string => {
  return crypto.createHash("sha256").update(text).digest("hex");
};
