import { Request, Response } from "express";
import { asyncHandler } from "../../utils/async-handler";
import { successResponse } from "../../utils/response";
import { userService } from "./user.service";
import { PaginationQueryDto, SearchUsersQueryDto } from "./user.types";

export class UserController {
  getMe = asyncHandler(async (req: Request, res: Response) => {
    const profile = await userService.getMyProfile(req.user!.id);
    return successResponse({ res, data: profile });
  });

  updateMe = asyncHandler(async (req: Request, res: Response) => {
    const updated = await userService.updateProfile(req.user!.id, req.body);
    return successResponse({ res, message: "Profile updated", data: updated });
  });

  updatePrivacy = asyncHandler(async (req: Request, res: Response) => {
    const updated = await userService.updatePrivacy(req.user!.id, req.body);
    return successResponse({ res, message: "Privacy updated", data: updated });
  });

  changePassword = asyncHandler(async (req: Request, res: Response) => {
    await userService.changePassword(req.user!.id, req.body);
    return successResponse({ res, message: "Password updated successfully" });
  });

  searchUsers = asyncHandler(async (req: Request, res: Response) => {
    const users = await userService.searchUsers(
      req.user!.id,
      req.query as unknown as SearchUsersQueryDto
    );
    return successResponse({ res, data: users });
  });

  getSuggestions = asyncHandler(async (req: Request, res: Response) => {
    const suggestions = await userService.getSuggestions(
      req.user!.id,
      req.query as unknown as PaginationQueryDto
    );
    return successResponse({ res, data: suggestions });
  });

  getFollowRequests = asyncHandler(async (req: Request, res: Response) => {
    const requests = await userService.getFollowRequests(
      req.user!.id,
      req.query as unknown as PaginationQueryDto
    );
    return successResponse({ res, data: requests });
  });

  acceptFollowRequest = asyncHandler(async (req: Request, res: Response) => {
    const result = await userService.respondToFollowRequest(
      req.user!.id,
      req.params.followerId,
      "accept"
    );
    return successResponse({ res, message: "Follow request accepted", data: result });
  });

  rejectFollowRequest = asyncHandler(async (req: Request, res: Response) => {
    const result = await userService.respondToFollowRequest(
      req.user!.id,
      req.params.followerId,
      "reject"
    );
    return successResponse({ res, message: "Follow request rejected", data: result });
  });

  getUserProfile = asyncHandler(async (req: Request, res: Response) => {
    const profile = await userService.getUserProfile(req.user!.id, req.params.userId);
    return successResponse({ res, data: profile });
  });

  followUser = asyncHandler(async (req: Request, res: Response) => {
    const result = await userService.followUser(req.user!.id, req.params.userId);
    const message = result.status === "pending" ? "Follow request sent" : "User followed";
    return successResponse({ res, message, data: result });
  });

  unfollowUser = asyncHandler(async (req: Request, res: Response) => {
    await userService.unfollowUser(req.user!.id, req.params.userId);
    return successResponse({ res, message: "Unfollowed successfully" });
  });

  getFollowers = asyncHandler(async (req: Request, res: Response) => {
    const followers = await userService.getFollowers(
      req.user!.id,
      req.params.userId,
      req.query as unknown as PaginationQueryDto
    );
    return successResponse({ res, data: followers });
  });

  getFollowing = asyncHandler(async (req: Request, res: Response) => {
    const following = await userService.getFollowing(
      req.user!.id,
      req.params.userId,
      req.query as unknown as PaginationQueryDto
    );
    return successResponse({ res, data: following });
  });
}

export const userController = new UserController();