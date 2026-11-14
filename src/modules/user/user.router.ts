import { Router } from "express";
import { userController } from "./user.controller";
import { authenticate } from "../../middlewares/auth.middleware";
import { validate } from "../../middlewares/validate.middleware";
import {
  updateProfileSchema,
  updatePrivacySchema,
  changePasswordSchema,
  searchUsersQuerySchema,
  paginationQuerySchema,
  userIdParamSchema,
  followerIdParamSchema,
} from "./user.validation";

const router = Router();

router.use(authenticate);

router.get("/me", userController.getMe);

router.patch("/me", validate({ body: updateProfileSchema }), userController.updateMe);

router.patch("/me/privacy", validate({ body: updatePrivacySchema }), userController.updatePrivacy);

router.patch("/me/password", validate({ body: changePasswordSchema }), userController.changePassword);

router.get("/search", validate({ query: searchUsersQuerySchema }), userController.searchUsers);

router.get("/suggestions", validate({ query: paginationQuerySchema }), userController.getSuggestions);

router.get(
  "/me/follow-requests",
  validate({ query: paginationQuerySchema }),
  userController.getFollowRequests
);

router.post(
  "/me/follow-requests/:followerId/accept",
  validate({ params: followerIdParamSchema }),
  userController.acceptFollowRequest
);

router.post(
  "/me/follow-requests/:followerId/reject",
  validate({ params: followerIdParamSchema }),
  userController.rejectFollowRequest
);

router.get("/:userId", validate({ params: userIdParamSchema }), userController.getUserProfile);

router.post("/:userId/follow", validate({ params: userIdParamSchema }), userController.followUser);

router.delete("/:userId/follow", validate({ params: userIdParamSchema }), userController.unfollowUser);

router.get(
  "/:userId/followers",
  validate({ params: userIdParamSchema, query: paginationQuerySchema }),
  userController.getFollowers
);

router.get(
  "/:userId/following",
  validate({ params: userIdParamSchema, query: paginationQuerySchema }),
  userController.getFollowing
);

export default router;
