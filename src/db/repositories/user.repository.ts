import { BaseRepository } from "../base.repository";
import { IUser, UserModel } from "../models/user.model";

export class UserRepository extends BaseRepository<IUser> {
  constructor() {
    super(UserModel);
  }

  async findByEmailWithPassword(email: string) {
    return this.model.findOne({ email: email.toLowerCase() }).select("+password");
  }

  async findByIdWithPassword(id: string) {
    return this.model.findById(id).select("+password");
  }

  async searchUsers(query: string, excludeUserId: string, skip: number, limit: number) {
    const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "i");
    return this.model
      .find({
        _id: { $ne: excludeUserId },
        isVerified: true,
        $or: [{ username: regex }, { fullName: regex }],
      })
      .select("username fullName avatarUrl bio isPrivate followersCount followingCount")
      .skip(skip)
      .limit(limit);
  }

  async findSuggestedUsers(excludeIds: string[], limit: number) {
    return this.model
      .find({
        _id: { $nin: excludeIds },
        isVerified: true,
      })
      .sort({ followersCount: -1, createdAt: -1 })
      .select("username fullName avatarUrl bio isPrivate followersCount followingCount")
      .limit(limit);
  }
}

export const userRepository = new UserRepository();