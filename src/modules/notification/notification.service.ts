
import { Types } from "mongoose";
import { NotificationTypeEnum } from "../../db/models/notification.model";
import { notificationRepository } from "../../db/repositories/notification.repository";
import { userRepository } from "../../db/repositories/user.repository";
import { AppError } from "../../utils/app-error";
import { CreateNotificationDto, PaginationQueryDto } from "./notification.types";

export class NotificationService {
  async createNotification(senderId: string, dto: CreateNotificationDto) {
    if (senderId === dto.recipient_id) {
      return null;
    }

    const recipient = await userRepository.findById(dto.recipient_id);
    if (!recipient) {
      throw new AppError("Recipient not found", 404);
    }

    if (dto.type === NotificationTypeEnum.LIKE) {
      const existingLike = await notificationRepository.findOne({
        sender_id: new Types.ObjectId(senderId),
        recipient_id: new Types.ObjectId(dto.recipient_id),
        type: NotificationTypeEnum.LIKE,
        ...(dto.target_id ? { target_id: new Types.ObjectId(dto.target_id) } : {}),
      });

      if (existingLike) {
        return null;
      }
    }

    return notificationRepository.create({
      recipient_id: new Types.ObjectId(dto.recipient_id),
      sender_id: new Types.ObjectId(senderId),
      type: dto.type,
      ...(dto.target_id ? { target_id: new Types.ObjectId(dto.target_id) } : {}),
      ...(dto.comment_id ? { comment_id: new Types.ObjectId(dto.comment_id) } : {}),
    });
  }

  async getUserNotifications(userId: string, query: PaginationQueryDto) {
    const { page, limit } = query;
    const skip = (page - 1) * limit;
    const filter = { recipient_id: new Types.ObjectId(userId) };
    const unseenFilter = { ...filter, is_seen: false };

    const [notifications, total, unseenCount] = await Promise.all([
      notificationRepository.find(filter, undefined, {
        sort: { created_at: -1 },
        skip,
        limit,
        populate: { path: "sender_id", select: "username fullName avatarUrl" },
      }),
      notificationRepository.countDocuments(filter),
      notificationRepository.countDocuments(unseenFilter),
    ]);

    return {
      notifications,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      unseenCount,
    };
  }

  async markAsRead(userId: string, notificationId: string) {
    const filter = Types.ObjectId.isValid(notificationId)
      ? { _id: notificationId, recipient_id: new Types.ObjectId(userId) }
      : { notification_id: notificationId, recipient_id: new Types.ObjectId(userId) };

    const notification = await notificationRepository.findOneAndUpdate(filter, {
      $set: { is_seen: true },
    });

    if (!notification) {
      throw new AppError("Notification not found", 404);
    }

    return notification;
  }

  async markAllAsRead(userId: string) {
    await notificationRepository.markAllAsRead(userId);
  }

  async deleteNotification(userId: string, notificationId: string) {
    const filter = Types.ObjectId.isValid(notificationId)
      ? { _id: notificationId, recipient_id: new Types.ObjectId(userId) }
      : { notification_id: notificationId, recipient_id: new Types.ObjectId(userId) };

    const result = await notificationRepository.deleteOne(filter);

    if (result.deletedCount === 0) {
      throw new AppError("Notification not found", 404);
    }
  }
}

export const notificationService = new NotificationService();