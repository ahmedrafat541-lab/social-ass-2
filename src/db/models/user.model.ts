import { Schema, model, HydratedDocument, Query } from "mongoose";
import bcrypt from "bcrypt";

export enum AuthProvider {
  LOCAL = "local",
  GOOGLE = "google",
}

export interface IUser {
  username: string;
  email: string;
  password?: string;
  fullName: string;
  bio: string;
  avatarUrl: string;
  isVerified: boolean;
  isPrivate: boolean;
  isDeleted?: boolean;
  provider: AuthProvider;
  googleId?: string;
  followersCount: number;
  followingCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export type UserDocument = HydratedDocument<IUser>;

const userSchema = new Schema<IUser>(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      index: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      index: true,
    },
    password: {
      type: String,
      select: false,
    },
    fullName: {
      type: String,
      required: true,
      trim: true,
    },
    bio: {
      type: String,
      default: "",
      maxlength: 250,
    },
    avatarUrl: {
      type: String,
      default: "",
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    isPrivate: {
      type: Boolean,
      default: false,
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
    provider: {
      type: String,
      enum: Object.values(AuthProvider),
      default: AuthProvider.LOCAL,
    },
    googleId: {
      type: String,
      sparse: true,
    },
    followersCount: {
      type: Number,
      default: 0,
    },
    followingCount: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

userSchema.pre("save", async function () {
  if (!this.isModified("password") || !this.password) return;
  this.password = await bcrypt.hash(this.password, 10);
});

userSchema.pre(/^find/, function (this: Query<any, IUser>) {
  const query = this.getQuery();
  if (query.paranoid === false) {
    delete query.paranoid;
  } else {
    this.setQuery({ ...query, isDeleted: { $ne: true } });
  }
});

export const UserModel = model<IUser>("User", userSchema);
