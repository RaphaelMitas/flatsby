import { randomBytes } from "node:crypto";
import { del, put } from "@vercel/blob";

const JPEG_MAGIC = [0xff, 0xd8, 0xff];
const ONE_YEAR_IN_SECONDS = 365 * 24 * 60 * 60;
const UPLOAD_TIMEOUT_MS = 15_000;
const REMOVE_TIMEOUT_MS = 5_000;
const BLOB_HOST_SUFFIX = ".public.blob.vercel-storage.com";
const AVATAR_FILE = /^[0-9a-f]{32}\.jpg$/;

const abortAfter = (milliseconds: number) => {
  const controller = new AbortController();
  setTimeout(() => controller.abort(), milliseconds).unref();
  return controller.signal;
};

export interface AvatarStore {
  put: (userId: string, jpeg: Buffer) => Promise<string>;
  remove: (url: string) => Promise<void>;
}

export const isJpeg = (bytes: Buffer) =>
  JPEG_MAGIC.every((byte, index) => bytes[index] === byte);

export const blobAvatarStore: AvatarStore = {
  put: async (userId, jpeg) => {
    const key = randomBytes(16).toString("hex");
    const blob = await put(`avatars/${userId}/${key}.jpg`, jpeg, {
      access: "public",
      contentType: "image/jpeg",
      cacheControlMaxAge: ONE_YEAR_IN_SECONDS,
      addRandomSuffix: false,
      allowOverwrite: false,
      abortSignal: abortAfter(UPLOAD_TIMEOUT_MS),
    });
    return blob.url;
  },
  remove: (url) => del(url, { abortSignal: abortAfter(REMOVE_TIMEOUT_MS) }),
};

export const e2eAvatarStore: AvatarStore = {
  put: (_userId, jpeg) =>
    Promise.resolve(`data:image/jpeg;base64,${jpeg.toString("base64")}`),
  remove: () => Promise.resolve(),
};

export const isUploadedAvatar = (
  userId: string,
  image: string | null | undefined,
): image is string => {
  if (!image || !URL.canParse(image)) return false;
  const { protocol, hostname, pathname } = new URL(image);
  const folder = `/avatars/${userId}/`;
  return (
    protocol === "https:" &&
    hostname.endsWith(BLOB_HOST_SUFFIX) &&
    pathname.startsWith(folder) &&
    AVATAR_FILE.test(pathname.slice(folder.length))
  );
};
