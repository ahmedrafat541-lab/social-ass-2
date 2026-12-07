import express, { Application } from "express";
import cors from "cors";
import helmet from "helmet";
import { Readable } from "stream";
import authRouter from "./modules/auth/auth.router";
import userRouter from "./modules/user/user.router";
import postRouter from "./modules/post/post.router";
import notificationRouter from "./modules/notification/notification.router";
import { notFoundHandler, globalErrorHandler } from "./middlewares/error.middleware";
import s3Service from "./utils/s3.service";

export const createApp = (): Application => {
  const app = express();

  app.use(helmet());
  app.use(cors());
  app.use(express.json({ limit: "10kb" }));
  app.use(express.urlencoded({ extended: true }));

  app.get("/health", (req, res) => {
    res.status(200).json({ status: "ok" });
  });

  app.get("/uploads/*", async (req, res, next) => {
    try {
      const key = (req.params as Record<string, string>)[0];
      if (!key) {
        res.status(400).json({ message: "File key is required" });
        return;
      }

      const file = await s3Service.getFile(key);
      if (!file.Body) {
        res.status(404).json({ message: "File not found" });
        return;
      }

      if (file.ContentType) {
        res.setHeader("Content-Type", file.ContentType);
      }

      (file.Body as Readable).pipe(res);
    } catch (error) {
      next(error);
    }
  });

  // routes
  app.use("/api/v1/auth", authRouter);
  app.use("/api/v1/users", userRouter);
  app.use("/api/v1/posts", postRouter);
  app.use("/api/v1/notifications", notificationRouter);

  // error handlers
  app.use(notFoundHandler);
  app.use(globalErrorHandler);

  return app;
};