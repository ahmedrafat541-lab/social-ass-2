import { Types } from "mongoose";
import { userRepository } from "../../db/repositories/user.repository";
import { followRepository } from "../../db/repositories/follow.repository";
import { FollowStatus } from "../../db/models/follow.model";
import { NotificationTypeEnum } from "../../db/models/notification.model";
import { redisService } from "../../config/redis";
import { AppError } from "../../utils/app-error";
import { compareHash, hashText } from "../../utils/hash";
import { notificationService } from "../notification/notification.service";
import {
  UpdateProfileDto,
  UpdatePrivacyDto,
  ChangePasswordDto,
  SearchUsersQueryDto,
  PaginationQueryDto,
} from "./user.types";

export class UserService {
  async getMyProfile(userId: string) {
    const user = await userRepository.findById(userId);
    if (!user) {
      throw new AppError("User not found", 404);
    }
    return user;
  }

  async getUserProfile(viewerId: string, targetUserId: string) {
    const targetUser = await userRepository.findById(targetUserId);
    if (!targetUser || !targetUser.isVerified) {
      throw new AppError("User not found", 404);
    }

    const isOwner = viewerId === targetUserId;
    const followRelation = isOwner
      ? null
      : await followRepository.findOne({
        follower: new Types.ObjectId(viewerId),
        following: new Types.ObjectId(targetUserId),
      });

    const isFollowing = followRelation?.status === FollowStatus.ACCEPTED;
    const followStatus = followRelation ? followRelation.status : "none";

    // check if account is private and viewer is not following
    if (targetUser.isPrivate && !isOwner && !isFollowing) {
      return {
        id: targetUser._id,
        username: targetUser.username,
        fullName: targetUser.fullName,
        avatarUrl: targetUser.avatarUrl,
        isPrivate: true,
        followersCount: targetUser.followersCount,
        followingCount: targetUser.followingCount,
        followStatus,
        restricted: true,
      };
    }

    return {
      id: targetUser._id,
      username: targetUser.username,
      fullName: targetUser.fullName,
      bio: targetUser.bio,
      avatarUrl: targetUser.avatarUrl,
      isPrivate: targetUser.isPrivate,
      followersCount: targetUser.followersCount,
      followingCount: targetUser.followingCount,
      createdAt: targetUser.createdAt,
      followStatus,
      restricted: false,
    };
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    if (dto.username) {
      const existing = await userRepository.findOne({
        username: dto.username.toLowerCase(),
        _id: { $ne: userId },
      });
      if (existing) {
        throw new AppError("Username is already taken", 409);
      }
      dto.username = dto.username.toLowerCase();
    }

    const updated = await userRepository.findOneAndUpdate({ _id: userId }, { $set: dto });
    if (!updated) {
      throw new AppError("User not found", 404);
    }

    return updated;
  }

  async updatePrivacy(userId: string, dto: UpdatePrivacyDto) {
    const user = await userRepository.findOneAndUpdate(
      { _id: userId },
      { $set: { isPrivate: dto.isPrivate } }
    );
    if (!user) {
      throw new AppError("User not found", 404);
    }

    // auto accept pending requests when switching to public
    if (!dto.isPrivate) {
      const pendingRequests = await followRepository.find({
        following: new Types.ObjectId(userId),
        status: FollowStatus.PENDING,
      });

      for (const req of pendingRequests) {
        await followRepository.updateOne(
          { _id: req._id },
          { $set: { status: FollowStatus.ACCEPTED } }
        );
        await userRepository.updateOne({ _id: userId }, { $inc: { followersCount: 1 } });
        await userRepository.updateOne({ _id: req.follower }, { $inc: { followingCount: 1 } });
      }
    }

    return userRepository.findById(userId);
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await userRepository.findByIdWithPassword(userId);
    if (!user) {
      throw new AppError("User not found", 404);
    }

    if (!user.password) {
      throw new AppError("Cannot change password for Google accounts", 400);
    }

    const isMatch = await compareHash(dto.currentPassword, user.password);
    if (!isMatch) {
      throw new AppError("Incorrect current password", 400);
    }

    const newHashedPassword = await hashText(dto.newPassword);
    await userRepository.updateOne({ _id: userId }, { $set: { password: newHashedPassword } });
    await redisService.revokeAllUserSessions(userId);
  }

  async followUser(followerId: string, targetUserId: string) {
    if (followerId === targetUserId) {
      throw new AppError("You cannot follow yourself", 400);
    }

    const targetUser = await userRepository.findById(targetUserId);
    if (!targetUser || !targetUser.isVerified) {
      throw new AppError("User not found", 404);
    }

    const existingFollow = await followRepository.findOne({
      follower: new Types.ObjectId(followerId),
      following: new Types.ObjectId(targetUserId),
    });

    if (existingFollow) {
      throw new AppError(
        existingFollow.status === FollowStatus.PENDING
          ? "Follow request already sent"
          : "Already following this user",
        409
      );
    }

    const status = targetUser.isPrivate ? FollowStatus.PENDING : FollowStatus.ACCEPTED;

    await followRepository.create({
      follower: new Types.ObjectId(followerId),
      following: new Types.ObjectId(targetUserId),
      status,
    });

    if (status === FollowStatus.ACCEPTED) {
      await userRepository.updateOne({ _id: targetUserId }, { $inc: { followersCount: 1 } });
      await userRepository.updateOne({ _id: followerId }, { $inc: { followingCount: 1 } });
    }

    try {
      await notificationService.createNotification(followerId, {
        recipient_id: targetUserId,
        type:
          status === FollowStatus.PENDING
            ? NotificationTypeEnum.FOLLOW_REQUEST
            : NotificationTypeEnum.FOLLOW,
        target_id: followerId,
      });
    } catch (error) {
      console.error(error);
    }

    return { status };
  }

  async unfollowUser(followerId: string, targetUserId: string) {
    if (followerId === targetUserId) {
      throw new AppError("You cannot unfollow yourself", 400);
    }

    const existingFollow = await followRepository.findOne({
      follower: new Types.ObjectId(followerId),
      following: new Types.ObjectId(targetUserId),
    });

    if (!existingFollow) {
      throw new AppError("You are not following this user", 400);
    }

    await followRepository.deleteOne({ _id: existingFollow._id });

    if (existingFollow.status === FollowStatus.ACCEPTED) {
      await userRepository.updateOne(
        { _id: targetUserId, followersCount: { $gt: 0 } },
        { $inc: { followersCount: -1 } }
      );
      await userRepository.updateOne(
        { _id: followerId, followingCount: { $gt: 0 } },
        { $inc: { followingCount: -1 } }
      );
    }
  }

  async getFollowRequests(userId: string, query: PaginationQueryDto) {
    const skip = (query.page - 1) * query.limit;
    return followRepository.findPendingRequests(userId, skip, query.limit);
  }

  async respondToFollowRequest(userId: string, followerId: string, action: "accept" | "reject") {
    const followDoc = await followRepository.findOne({
      follower: new Types.ObjectId(followerId),
      following: new Types.ObjectId(userId),
      status: FollowStatus.PENDING,
    });

    if (!followDoc) {
      throw new AppError("Follow request not found", 404);
    }

    if (action === "reject") {
      await followRepository.deleteOne({ _id: followDoc._id });
      return { status: "rejected" };
    }

    await followRepository.updateOne(
      { _id: followDoc._id },
      { $set: { status: FollowStatus.ACCEPTED } }
    );
    await userRepository.updateOne({ _id: userId }, { $inc: { followersCount: 1 } });
    await userRepository.updateOne({ _id: followerId }, { $inc: { followingCount: 1 } });

    try {
      await notificationService.createNotification(userId, {
        recipient_id: followerId,
        type: NotificationTypeEnum.FOLLOW_ACCEPTED,
        target_id: userId,
      });
    } catch (error) {
      console.error(error);
    }

    return { status: "accepted" };
  }

  private async checkViewPermission(viewerId: string, targetUserId: string) {
    if (viewerId === targetUserId) return;

    const targetUser = await userRepository.findById(targetUserId);
    if (!targetUser || !targetUser.isVerified) {
      throw new AppError("User not found", 404);
    }

    if (targetUser.isPrivate) {
      const relation = await followRepository.findOne({
        follower: new Types.ObjectId(viewerId),
        following: new Types.ObjectId(targetUserId),
        status: FollowStatus.ACCEPTED,
      });

      if (!relation) {
        throw new AppError("This account is private", 403);
      }
    }
  }

  async getFollowers(viewerId: string, targetUserId: string, query: PaginationQueryDto) {
    await this.checkViewPermission(viewerId, targetUserId);
    const skip = (query.page - 1) * query.limit;
    const list = await followRepository.findFollowersPopulated(targetUserId, skip, query.limit);
    return list.map((item) => item.follower);
  }

  async getFollowing(viewerId: string, targetUserId: string, query: PaginationQueryDto) {
    await this.checkViewPermission(viewerId, targetUserId);
    const skip = (query.page - 1) * query.limit;
    const list = await followRepository.findFollowingPopulated(targetUserId, skip, query.limit);
    return list.map((item) => item.following);
  }

  async searchUsers(userId: string, query: SearchUsersQueryDto) {
    const skip = (query.page - 1) * query.limit;
    return userRepository.searchUsers(query.q, userId, skip, query.limit);
  }

  async getSuggestions(userId: string, query: PaginationQueryDto) {
    const followingIds = await followRepository.getFollowingIds(userId);
    const excludeIds = [userId, ...followingIds];
    return userRepository.findSuggestedUsers(excludeIds, query.limit);
  }
}

export const userService = new UserService();