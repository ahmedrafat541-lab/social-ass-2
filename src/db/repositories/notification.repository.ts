
import { Types } from "mongoose";
import { BaseRepository } from "../base.repository";
import { INotification, NotificationModel } from "../models/notification.model";

export class NotificationRepository extends BaseRepository<INotification> {
  constructor() {
    super(NotificationModel);
  }

  async markAllAsRead(recipientId: string) {
    return this.model.updateMany(
      { recipient_id: new Types.ObjectId(recipientId), is_seen: false },
      { $set: { is_seen: true } }
    );
  }

  async deleteByTargetIds(targetIds: Types.ObjectId[]) {
    return this.model.deleteMany({ target_id: { $in: targetIds } });
  }

  async deleteByCommentIds(commentIds: Types.ObjectId[]) {
    return this.model.deleteMany({ comment_id: { $in: commentIds } });
  }
}

export const notificationRepository = new NotificationRepository();