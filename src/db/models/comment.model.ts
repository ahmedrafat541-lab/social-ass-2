import { Schema, model, HydratedDocument, Query, Types } from "mongoose";

export interface IComment {
  content?: string;
  attachments?: string[];
  postId: Types.ObjectId;
  parentId?: Types.ObjectId | null;
  createdBy: Types.ObjectId;
  likes?: Types.ObjectId[];
  isDeleted?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export type CommentDocument = HydratedDocument<IComment>;

const commentSchema = new Schema<IComment>(
  {
    content: {
      type: String,
      trim: true,
      maxlength: 2000,
      required: function (this: IComment) {
        return !this.attachments || this.attachments.length === 0;
      },
    },
    attachments: {
      type: [String],
      default: [],
    },
    postId: {
      type: Schema.Types.ObjectId,
      ref: "Post",
      required: true,
      index: true,
    },
    parentId: {
      type: Schema.Types.ObjectId,
      ref: "Comment",
      default: null,
      index: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    likes: {
      type: [{ type: Schema.Types.ObjectId, ref: "User" }],
      default: [],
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

commentSchema.pre(/^find/, function (this: Query<any, IComment>) {
  const query = this.getQuery();
  if (query.paranoid === false) {
    delete query.paranoid;
  } else {
    this.setQuery({ ...query, isDeleted: { $ne: true } });
  }
});

export const CommentModel = model<IComment>("Comment", commentSchema);
