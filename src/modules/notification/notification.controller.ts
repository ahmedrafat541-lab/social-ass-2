
import { Request, Response } from "express";
import { asyncHandler } from "../../utils/async-handler";
import { successResponse } from "../../utils/response";
import { notificationService } from "./notification.service";
import { PaginationQueryDto } from "./notification.types";

export class NotificationController {
  getMyNotifications = asyncHandler(async (req: Request, res: Response) => {
    const result = await notificationService.getUserNotifications(
      req.user!.id,
      req.query as unknown as PaginationQueryDto
    );
    return successResponse({ res, data: result });
  });

  markAsRead = asyncHandler(async (req: Request, res: Response) => {
    const notification = await notificationService.markAsRead(
      req.user!.id,
      req.params.notificationId
    );
    return successResponse({
      res,
      message: "Notification marked as read",
      data: notification,
    });
  });

  markAllAsRead = asyncHandler(async (req: Request, res: Response) => {
    await notificationService.markAllAsRead(req.user!.id);
    return successResponse({
      res,
      message: "All notifications marked as read",
    });
  });

  deleteNotification = asyncHandler(async (req: Request, res: Response) => {
    await notificationService.deleteNotification(
      req.user!.id,
      req.params.notificationId
    );
    return successResponse({
      res,
      message: "Notification deleted successfully",
    });
  });
}

export const notificationController = new NotificationController();