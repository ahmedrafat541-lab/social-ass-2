import { createApp } from "./app";
import { connectDB } from "./config/db";
import { env } from "./config/env";
import "./config/redis";

const bootstrap = async () => {
  await connectDB();
  const app = createApp();

  app.listen(env.PORT, () => {
    console.log(`Server is running on port ${env.PORT}...`);
  });
};

bootstrap();