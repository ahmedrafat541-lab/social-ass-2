
import { Router } from "express";
import { notificationController } from "./notification.controller";
import { authenticate } from "../../middlewares/auth.middleware";
import { validate } from "../../middlewares/validate.middleware";
import {
  notificationIdParamSchema,
  paginationQuerySchema,
} from "./notification.validation";

const router = Router();

router.use(authenticate);

router.get(
  "/",
  validate({ query: paginationQuerySchema }),
  notificationController.getMyNotifications
);

router.patch("/read-all", notificationController.markAllAsRead);

router.patch(
  "/:notificationId/read",
  validate({ params: notificationIdParamSchema }),
  notificationController.markAsRead
);

router.delete(
  "/:notificationId",
  validate({ params: notificationIdParamSchema }),
  notificationController.deleteNotification
);

export default router;