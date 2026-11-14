import { Request, Response } from "express";
import { asyncHandler } from "../../utils/async-handler";
import { sendSuccess } from "../../utils/response";
import { userService } from "./user.service";

export class UserController {
  getMe = asyncHandler(async (req: Request, res: Response) => {
    const profile = await userService.getMyProfile(req.user!.id);
    return sendSuccess(res, profile);
  });

  updateMe = asyncHandler(async (req: Request, res: Response) => {
    const updated = await userService.updateProfile(req.user!.id, req.body);
    return sendSuccess(res, updated, "Profile updated");
  });

  updatePrivacy = asyncHandler(async (req: Request, res: Response) => {
    const updated = await userService.updatePrivacy(req.user!.id, req.body);
    return sendSuccess(res, updated, "Privacy updated");
  });

  changePassword = asyncHandler(async (req: Request, res: Response) => {
    await userService.changePassword(req.user!.id, req.body);
    return sendSuccess(res, null, "Password updated successfully");
  });

  searchUsers = asyncHandler(async (req: Request, res: Response) => {
    const users = await userService.searchUsers(req.user!.id, req.query as any);
    return sendSuccess(res, users);
  });

  getSuggestions = asyncHandler(async (req: Request, res: Response) => {
    const suggestions = await userService.getSuggestions(req.user!.id, req.query as any);
    return sendSuccess(res, suggestions);
  });

  getFollowRequests = asyncHandler(async (req: Request, res: Response) => {
    const requests = await userService.getFollowRequests(req.user!.id, req.query as any);
    return sendSuccess(res, requests);
  });

  acceptFollowRequest = asyncHandler(async (req: Request, res: Response) => {
    const result = await userService.respondToFollowRequest(
      req.user!.id,
      req.params.followerId,
      "accept"
    );
    return sendSuccess(res, result, "Follow request accepted");
  });

  rejectFollowRequest = asyncHandler(async (req: Request, res: Response) => {
    const result = await userService.respondToFollowRequest(
      req.user!.id,
      req.params.followerId,
      "reject"
    );
    return sendSuccess(res, result, "Follow request rejected");
  });

  getUserProfile = asyncHandler(async (req: Request, res: Response) => {
    const profile = await userService.getUserProfile(req.user!.id, req.params.userId);
    return sendSuccess(res, profile);
  });

  followUser = asyncHandler(async (req: Request, res: Response) => {
    const result = await userService.followUser(req.user!.id, req.params.userId);
    const message = result.status === "pending" ? "Follow request sent" : "User followed";
    return sendSuccess(res, result, message);
  });

  unfollowUser = asyncHandler(async (req: Request, res: Response) => {
    await userService.unfollowUser(req.user!.id, req.params.userId);
    return sendSuccess(res, null, "Unfollowed successfully");
  });

  getFollowers = asyncHandler(async (req: Request, res: Response) => {
    const followers = await userService.getFollowers(req.user!.id, req.params.userId, req.query as any);
    return sendSuccess(res, followers);
  });

  getFollowing = asyncHandler(async (req: Request, res: Response) => {
    const following = await userService.getFollowing(req.user!.id, req.params.userId, req.query as any);
    return sendSuccess(res, following);
  });
}

export const userController = new UserController();