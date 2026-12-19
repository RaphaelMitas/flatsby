import { beforeEach, describe, expect, it, vi } from "vitest";

import { queryChain } from "./queryChain";
import { testContext, testUser } from "./testContext";
import { userRouter } from "./userRouter";

const { fakeDb } = vi.hoisted(() => ({
  fakeDb: {
    transaction: vi.fn(),
    select: vi.fn(),
    insert: vi.fn(),
    delete: vi.fn(),
  },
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

const jpeg = base64Of(0xff, 0xd8, 0xff);

beforeEach(() => {
  vi.clearAllMocks();
  fakeDb.delete.mockImplementation(() => queryChain([]));
  fakeDb.select.mockImplementation(() => queryChain([{ total: 0, own: 0 }]));
  fakeDb.insert.mockImplementation(() => queryChain([{ count: 1 }]));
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

    const result = await caller.updateAvatar({ imageBase64: jpeg });

    expect(result.success).toBe(false);
    expect(store.remove).toHaveBeenCalledWith(uploaded);
  });

  it("never uploads once the user has used today's uploads", async () => {
    fakeDb.insert.mockImplementation(() => queryChain([]));

    const result = await caller.updateAvatar({ imageBase64: jpeg });

    expect(result).toEqual({
      success: false,
      error: expect.objectContaining({
        type: "ForbiddenError",
        details: { messageKey: "errors.tooManyPhotoUploads" },
      }),
    });
    expect(store.put).not.toHaveBeenCalled();
  });

  it("never claims or uploads once the shared 30-day budget is used up", async () => {
    fakeDb.select.mockImplementation(() =>
      queryChain([{ total: 1_500, own: 0 }]),
    );

    const result = await caller.updateAvatar({ imageBase64: jpeg });

    expect(result).toEqual({
      success: false,
      error: expect.objectContaining({
        details: { messageKey: "errors.photoUploadsPaused" },
      }),
    });
    expect(fakeDb.insert).not.toHaveBeenCalled();
    expect(store.put).not.toHaveBeenCalled();
  });

  it("never claims or uploads once the user's own 30-day budget is used up", async () => {
    fakeDb.select.mockImplementation(() =>
      queryChain([{ total: 30, own: 30 }]),
    );

    const result = await caller.updateAvatar({ imageBase64: jpeg });

    expect(result).toEqual({
      success: false,
      error: expect.objectContaining({
        details: { messageKey: "errors.photoUploadsPaused" },
      }),
    });
    expect(fakeDb.insert).not.toHaveBeenCalled();
    expect(store.put).not.toHaveBeenCalled();
  });
});
