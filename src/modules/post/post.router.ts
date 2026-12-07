import { Router } from "express";
import { postController } from "./post.controller";
import { authenticate } from "../../middlewares/auth.middleware";
import { validate } from "../../middlewares/validate.middleware";
import { cloudUpload } from "../../middlewares/multer.middleware";
import {
  createPostSchema,
  updatePostSchema,
  paginationQuerySchema,
  postIdParamSchema,
  likePostQuerySchema,
} from "./post.validation";
import commentRouter from "../comment/comment.router";

const router = Router();

router.use("/:postId/comments", commentRouter);

router.use(authenticate);

router.post(
  "/",
  cloudUpload().array("attachments", 5),
  validate({ body: createPostSchema }),
  postController.createPost
);

router.get("/", validate({ query: paginationQuerySchema }), postController.getAllPosts);

router.get("/feed", validate({ query: paginationQuerySchema }), postController.getFeed);

router.get("/:postId", validate({ params: postIdParamSchema }), postController.getPostById);

router.patch(
  "/:postId",
  cloudUpload().array("attachments", 5),
  validate({ params: postIdParamSchema, body: updatePostSchema }),
  postController.updatePost
);

router.delete("/:postId", validate({ params: postIdParamSchema }), postController.deletePost);

router.patch(
  "/:postId/like",
  validate({ params: postIdParamSchema, query: likePostQuerySchema }),
  postController.likeUnlikePost
);

export default router;
