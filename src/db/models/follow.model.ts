import { Schema, model, Types, HydratedDocument } from "mongoose";

export enum FollowStatus {
  ACCEPTED = "accepted",
  PENDING = "pending",
}

export interface IFollow {
  follower: Types.ObjectId;
  following: Types.ObjectId;
  status: FollowStatus;
  createdAt: Date;
  updatedAt: Date;
}

export type FollowDocument = HydratedDocument<IFollow>;

const followSchema = new Schema<IFollow>(
  {
    follower: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    following: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: Object.values(FollowStatus),
      default: FollowStatus.ACCEPTED,
    },
  },
  {
    timestamps: true,
  }
);

followSchema.index({ follower: 1, following: 1 }, { unique: true });

export const FollowModel = model<IFollow>("Follow", followSchema);