import { Router } from "express";
import { commentController } from "./comment.controller";
import { authenticate } from "../../middlewares/auth.middleware";
import { validate } from "../../middlewares/validate.middleware";
import { cloudUpload } from "../../middlewares/multer.middleware";
import {
  postIdParamSchema,
  commentIdParamSchema,
  paginationQuerySchema,
  createCommentSchema,
  updateCommentSchema,
} from "./comment.validation";

const router = Router({ mergeParams: true });

router.use(authenticate);

router.post(
  "/",
  cloudUpload().array("attachments", 3),
  validate({ params: postIdParamSchema, body: createCommentSchema }),
  commentController.createComment
);

router.get(
  "/",
  validate({ params: postIdParamSchema, query: paginationQuerySchema }),
  commentController.getPostComments
);

router.get(
  "/:commentId",
  validate({ params: commentIdParamSchema }),
  commentController.getCommentById
);

router.patch(
  "/:commentId",
  validate({ params: commentIdParamSchema, body: updateCommentSchema }),
  commentController.updateComment
);

router.delete(
  "/:commentId",
  validate({ params: commentIdParamSchema }),
  commentController.deleteComment
);

export default router;
