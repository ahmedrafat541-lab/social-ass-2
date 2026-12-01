import { Response } from "express";

export const successResponse = ({
  res,
  statusCode = 200,
  message = "Done",
  data,
}: {
  res: Response;
  statusCode?: number;
  message?: string;
  data?: any;
}): Response => {
  return res.status(statusCode).json({
    message,
    statusCode,
    ...(data !== undefined ? { data } : {}),
  });
};

export const sendSuccess = <T>(
  res: Response,
  data: T,
  message = "Success",
  statusCode = 200
): Response => {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
};
