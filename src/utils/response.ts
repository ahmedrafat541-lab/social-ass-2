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
