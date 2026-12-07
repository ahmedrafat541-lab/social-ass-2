import { BaseRepository } from "../base.repository";
import { IFollow, FollowModel, FollowStatus } from "../models/follow.model";

export class FollowRepository extends BaseRepository<IFollow> {
  constructor() {
    super(FollowModel);
  }

  async findFollowersPopulated(userId: string, skip: number, limit: number) {
    return this.model
      .find({ following: userId, status: FollowStatus.ACCEPTED })
      .populate("follower", "username fullName avatarUrl bio isPrivate")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);
  }

  async findFollowingPopulated(userId: string, skip: number, limit: number) {
    return this.model
      .find({ follower: userId, status: FollowStatus.ACCEPTED })
      .populate("following", "username fullName avatarUrl bio isPrivate")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);
  }

  async findPendingRequests(userId: string, skip: number, limit: number) {
    return this.model
      .find({ following: userId, status: FollowStatus.PENDING })
      .populate("follower", "username fullName avatarUrl bio")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);
  }

  async getFollowingIds(userId: string): Promise<string[]> {
    const docs = await this.model.find({ follower: userId }).select("following");
    return docs.map((d) => d.following.toString());
  }

  async getAcceptedFollowingIds(userId: string): Promise<string[]> {
    const docs = await this.model
      .find({ follower: userId, status: FollowStatus.ACCEPTED })
      .select("following");
    return docs.map((d) => d.following.toString());
  }
}

export const followRepository = new FollowRepository();