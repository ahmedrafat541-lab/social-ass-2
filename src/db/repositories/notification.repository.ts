import { Types } from "mongoose";
import { BaseRepository } from "../base.repository";
import { INotification, NotificationModel } from "../models/notification.model";

export class NotificationRepository extends BaseRepository<INotification> {
  constructor() {
    super(NotificationModel);
  }

  async markAllAsRead(recipientId: string) {
    return this.model.updateMany(
      { recipient_id: new Types.ObjectId(recipientId), is_read: false },
      { $set: { is_read: true } }
    );
  }
}

export const notificationRepository = new NotificationRepository();
