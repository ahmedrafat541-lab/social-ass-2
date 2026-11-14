import { Request, Response, NextFunction } from "express";
import { AppError } from "../utils/app-error";
import { env } from "../config/env";

export const notFoundHandler = (req: Request, res: Response, next: NextFunction) => {
  next(new AppError(`route ${req.originalUrl} not found`, 404));
};

export const globalErrorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  // console.log("Error:", err);
  const statusCode = err instanceof AppError ? err.statusCode : 500;
  const message = err.message || "Something went wrong";

  return res.status(statusCode).json({
    success: false,
    message,
    errors: err.errors || undefined,
    stack: env.NODE_ENV === "development" ? err.stack : undefined,
  });
};