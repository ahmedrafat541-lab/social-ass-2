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
  let statusCode = err instanceof AppError ? err.statusCode : 500;
  let message = err.message || "Something went wrong";

  if (err.name === "CastError") {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  } else if (err.name === "ValidationError") {
    statusCode = 422;
    message = err.message || "Validation error";
  } else if (err.code === 11000) {
    statusCode = 409;
    const fields = Object.keys(err.keyValue || {}).join(", ");
    message = fields ? `Duplicate value for ${fields}` : "Duplicate key error";
  }

  return res.status(statusCode).json({
    success: false,
    message,
    errors: err.errors || undefined,
    stack: env.NODE_ENV === "development" ? err.stack : undefined,
  });
};