import { Schema, model, HydratedDocument, Query, Types } from "mongoose";

export enum AllowCommentsEnum {
  allow = "allow",
  deny = "deny",
}

export enum AvailabilityEnum {
  public = "public",
  friends = "friends",
  onlyMe = "onlyMe",
}

export interface IPost {
  content?: string;
  attachments?: string[];
  folderId?: string;
  createdBy: Types.ObjectId;
  tags?: Types.ObjectId[];
  likes?: Types.ObjectId[];
  allowComments: AllowCommentsEnum;
  availability: AvailabilityEnum;
  isDeleted?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export type PostDocument = HydratedDocument<IPost>;

const postSchema = new Schema<IPost>(
  {
    content: {
      type: String,
      trim: true,
      maxlength: 5000,
      required: function (this: IPost) {
        return !this.attachments || this.attachments.length === 0;
      },
    },
    attachments: {
      type: [String],
      default: [],
    },
    folderId: {
      type: String,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    tags: {
      type: [{ type: Schema.Types.ObjectId, ref: "User" }],
      default: [],
    },
    likes: {
      type: [{ type: Schema.Types.ObjectId, ref: "User" }],
      default: [],
    },
    allowComments: {
      type: String,
      enum: Object.values(AllowCommentsEnum),
      default: AllowCommentsEnum.allow,
    },
    availability: {
      type: String,
      enum: Object.values(AvailabilityEnum),
      default: AvailabilityEnum.public,
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

postSchema.pre(/^find/, function (this: Query<any, IPost>) {
  const query = this.getQuery();
  if (query.paranoid === false) {
    delete query.paranoid;
  } else {
    this.setQuery({ ...query, isDeleted: { $ne: true } });
  }
});

export const PostModel = model<IPost>("Post", postSchema);
