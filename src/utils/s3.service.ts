import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  ListObjectsV2Command,
  DeleteObjectCommand,
  DeleteObjectsCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { env } from "../config/env";

class S3Service {
  private readonly client: S3Client;

  constructor() {
    this.client = new S3Client({
      region: env.AWS_REGION,
      credentials: {
        accessKeyId: env.AWS_ACCESS_KEY_ID,
        secretAccessKey: env.AWS_SECRET_ACCESS_KEY,
      },
    });
  }

  async uploadFile({
    file,
    path = "general",
  }: {
    file: Express.Multer.File;
    path?: string;
  }): Promise<string> {
    const key = `${env.APPLICATION_NAME}/${path}/${Date.now()}_${file.originalname}`;
    const command = new PutObjectCommand({
      Bucket: env.S3_BUCKET_NAME,
      Key: key,
      Body: file.buffer,
      ContentType: file.mimetype,
    });
    await this.client.send(command);
    return key;
  }

  async uploadFiles({
    files,
    path = "general",
  }: {
    files: Express.Multer.File[];
    path?: string;
  }): Promise<string[]> {
    return Promise.all(files.map((file) => this.uploadFile({ file, path })));
  }

  async createSignedUrl({
    fileName,
    contentType,
    path = "general",
    expiresIn = 300,
  }: {
    fileName: string;
    contentType: string;
    path?: string;
    expiresIn?: number;
  }): Promise<{ url: string; key: string }> {
    const key = `${env.APPLICATION_NAME}/${path}/${Date.now()}_${fileName}`;
    const command = new PutObjectCommand({
      Bucket: env.S3_BUCKET_NAME,
      Key: key,
      ContentType: contentType,
    });
    const url = await getSignedUrl(this.client, command, { expiresIn });
    return { url, key };
  }

  async getFile(key: string) {
    const command = new GetObjectCommand({
      Bucket: env.S3_BUCKET_NAME,
      Key: key,
    });
    return this.client.send(command);
  }

  async getFiles(folderName: string) {
    const command = new ListObjectsV2Command({
      Bucket: env.S3_BUCKET_NAME,
      Prefix: `${env.APPLICATION_NAME}/${folderName}`,
    });
    return this.client.send(command);
  }

  async deleteFile(key: string) {
    const command = new DeleteObjectCommand({
      Bucket: env.S3_BUCKET_NAME,
      Key: key,
    });
    return this.client.send(command);
  }

  async deleteFiles(keys: string[]) {
    if (!keys.length) return;
    const command = new DeleteObjectsCommand({
      Bucket: env.S3_BUCKET_NAME,
      Delete: {
        Objects: keys.map((Key) => ({ Key })),
      },
    });
    return this.client.send(command);
  }

  async deleteFolder(folderName: string) {
    const result = await this.getFiles(folderName);
    const keys = result.Contents?.map((item) => item.Key).filter(Boolean) as string[];
    if (keys && keys.length > 0) {
      await this.deleteFiles(keys);
    }
  }
}

export default new S3Service();
