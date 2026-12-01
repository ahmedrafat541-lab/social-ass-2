import fs from "fs";
import path from "path";
import { initializeApp, cert, getApps } from "firebase-admin/app";
import { getMessaging } from "firebase-admin/messaging";

class NotificationService {
  private initialized = false;

  constructor() {
    const serviceAccountPath = path.join(
      process.cwd(),
      "src/config/firebase-service-account.json"
    );

    if (fs.existsSync(serviceAccountPath)) {
      if (!getApps().length) {
        const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, "utf8"));
        initializeApp({
          credential: cert(serviceAccount),
        });
      }
      this.initialized = true;
    }
  }

  async sendNotification({
    token,
    title,
    body,
    data,
  }: {
    token: string;
    title: string;
    body: string;
    data?: Record<string, string>;
  }) {
    if (!this.initialized) return;

    return getMessaging().send({
      token,
      notification: {
        title,
        body,
      },
      data,
    });
  }
}

export default new NotificationService();
