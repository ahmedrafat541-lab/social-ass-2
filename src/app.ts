import express, { Application } from "express";
import cors from "cors";
import helmet from "helmet";
import authRouter from "./modules/auth/auth.router";
import userRouter from "./modules/user/user.router";
import { notFoundHandler, globalErrorHandler } from "./middlewares/error.middleware";

export const createApp = (): Application => {
  const app = express();

  app.use(helmet());
  app.use(cors());
  app.use(express.json({ limit: "10kb" }));
  app.use(express.urlencoded({ extended: true }));

  app.get("/health", (req, res) => {
    res.status(200).json({ status: "ok" });
  });

  // routes
  app.use("/api/v1/auth", authRouter);
  app.use("/api/v1/users", userRouter);

  // error handlers
  app.use(notFoundHandler);
  app.use(globalErrorHandler);

  return app;
};