import { beforeEach, describe, expect, it, vi } from "vitest";

import { isUploadedAvatar } from "../utils/avatar";
import { testContext, testUser } from "./testContext";
import { userRouter } from "./userRouter";

const { fakeDb } = vi.hoisted(() => ({
  fakeDb: { transaction: vi.fn() },
}));

vi.mock("@flatsby/db/client", () => ({ db: fakeDb }));
vi.mock("../utils/credits", () => ({ getCreditUsage: vi.fn() }));

const uploaded =
  "https://store.public.blob.vercel-storage.com/avatars/user-1/0123456789abcdef0123456789abcdef.jpg";
const store = {
  put: vi.fn(() => Promise.resolve(uploaded)),
  remove: vi.fn(() => Promise.resolve()),
};
const caller = userRouter.createCaller({
  ...testContext(testUser),
  avatarStore: store,
});
const base64Of = (...bytes: number[]) =>
  Buffer.from([...bytes, 0x00, 0x10]).toString("base64");

beforeEach(() => {
  vi.clearAllMocks();
});

describe("updateAvatar", () => {
  it("rejects a non-JPEG without touching the database or the store", async () => {
    const png = base64Of(0x89, 0x50, 0x4e, 0x47);

    await expect(caller.updateAvatar({ imageBase64: png })).resolves.toEqual({
      success: false,
      error: expect.objectContaining({ type: "ValidationError" }),
    });
    expect(fakeDb.transaction).not.toHaveBeenCalled();
    expect(store.put).not.toHaveBeenCalled();
  });

  it("removes the uploaded photo when the database write fails", async () => {
    fakeDb.transaction.mockRejectedValueOnce(new Error("connection lost"));

    const result = await caller.updateAvatar({
      imageBase64: base64Of(0xff, 0xd8, 0xff),
    });

    expect(result.success).toBe(false);
    expect(store.remove).toHaveBeenCalledWith(uploaded);
  });
});

describe("isUploadedAvatar", () => {
  const key = "0123456789abcdef0123456789abcdef";

  it("accepts a photo uploaded for that user", () => {
    expect(isUploadedAvatar("user-1", uploaded)).toBe(true);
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
