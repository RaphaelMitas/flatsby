import { describe, expect, it } from "vitest";

import { isUploadedAvatar } from "./avatar";

describe("isUploadedAvatar", () => {
  const key = "0123456789abcdef0123456789abcdef";

  it("accepts a photo uploaded for that user", () => {
    expect(
      isUploadedAvatar(
        "user-1",
        `https://store.public.blob.vercel-storage.com/avatars/user-1/${key}.jpg`,
      ),
    ).toBe(true);
  });

  it.each([
    "https://lh3.googleusercontent.com/a/photo=s96-c",
    `https://store.public.blob.vercel-storage.com/avatars/user-2/${key}.jpg`,
    `https://evil.example.com/avatars/user-1/${key}.jpg`,
    `http://store.public.blob.vercel-storage.com/avatars/user-1/${key}.jpg`,
    `https://store.public.blob.vercel-storage.com/avatars/user-1/%2e%2e/user-2/${key}.jpg`,
    `https://store.public.blob.vercel-storage.com/avatars/user-1/..%2fuser-2%2f${key}.jpg`,
  ])("rejects %s", (image) => {
    expect(isUploadedAvatar("user-1", image)).toBe(false);
  });
});
