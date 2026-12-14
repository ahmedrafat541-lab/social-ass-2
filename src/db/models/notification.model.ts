
import crypto from "crypto";
import { Schema, model, HydratedDocument, Types } from "mongoose";

export enum NotificationTypeEnum {
  LIKE = "like",
  COMMENT = "comment",
  FOLLOW = "follow",
  FOLLOW_REQUEST = "follow_request",
  FOLLOW_ACCEPTED = "follow_accepted",
  REPLY = "reply",
}

export interface INotification {
  notification_id: string;
  recipient_id: Types.ObjectId;
  sender_id: Types.ObjectId;
  type: NotificationTypeEnum;
  target_id?: Types.ObjectId;
  comment_id?: Types.ObjectId;
  is_seen: boolean;
  created_at: Date;
}

export type NotificationDocument = HydratedDocument<INotification>;

const notificationSchema = new Schema<INotification>({
  notification_id: {
    type: String,
    unique: true,
    default: () => crypto.randomUUID(),
  },
  recipient_id: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true,
  },
  sender_id: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  type: {
    type: String,
    enum: Object.values(NotificationTypeEnum),
    required: true,
  },
  target_id: {
    type: Schema.Types.ObjectId,
  },
  comment_id: {
    type: Schema.Types.ObjectId,
    ref: "Comment",
    index: true,
  },
  is_seen: {
    type: Boolean,
    default: false,
  },
  created_at: {
    type: Date,
    default: Date.now,
  },
});

notificationSchema.index({ recipient_id: 1, created_at: -1 });
notificationSchema.index({ recipient_id: 1, is_seen: 1 });

export const NotificationModel = model<INotification>("Notification", notificationSchema);