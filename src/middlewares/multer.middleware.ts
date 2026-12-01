import multer, { FileFilterCallback } from "multer";
import { Request } from "express";
import { AppError } from "../utils/app-error";

export const allowedImageTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/jpg",
];

export const cloudUpload = (allowedTypes: string[] = allowedImageTypes) => {
  const storage = multer.memoryStorage();

  const fileFilter = (
    req: Request,
    file: Express.Multer.File,
    cb: FileFilterCallback
  ) => {
    if (!allowedTypes.includes(file.mimetype)) {
      return cb(new AppError("Invalid file type", 400));
    }
    cb(null, true);
  };

  return multer({ storage, fileFilter });
};
