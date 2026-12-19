import { randomBytes } from "node:crypto";

const JPEG_MAGIC = [0xff, 0xd8, 0xff];

export const isJpeg = (bytes: Buffer) =>
  JPEG_MAGIC.every((byte, index) => bytes[index] === byte);

export const newAvatarKey = () => randomBytes(16).toString("hex");

export const avatarUrl = (publicOrigin: string, key: string) =>
  new URL(`/api/avatar/${key}`, publicOrigin).href;
