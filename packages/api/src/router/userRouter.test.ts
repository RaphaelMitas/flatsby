import { beforeEach, describe, expect, it, vi } from "vitest";

import { avatarKeySchema } from "@flatsby/validators/avatar";

import { testContext, testUser } from "./testContext";
import { userRouter } from "./userRouter";

const { fakeDb, savedAvatar } = vi.hoisted(() => {
  const savedAvatar = vi.fn((_row: { key: string }) => undefined);
  const fakeTx = {
    insert: () => ({
      values: (row: { key: string }) => ({
        onConflictDoUpdate: () => {
          savedAvatar(row);
          return Promise.resolve();
        },
      }),
    }),
    update: () => ({ set: () => ({ where: () => Promise.resolve() }) }),
  };
  return {
    savedAvatar,
    fakeDb: {
      transaction: vi.fn((run: (tx: typeof fakeTx) => Promise<unknown>) =>
        run(fakeTx),
      ),
    },
  };
});

vi.mock("@flatsby/db/client", () => ({ db: fakeDb }));
vi.mock("../utils/credits", () => ({ getCreditUsage: vi.fn() }));

const caller = userRouter.createCaller(testContext(testUser));
const base64Of = (...bytes: number[]) =>
  Buffer.from([...bytes, 0x00, 0x10]).toString("base64");

beforeEach(() => {
  vi.clearAllMocks();
});

describe("updateAvatar", () => {
  it("rejects a file that is not a JPEG without touching the database", async () => {
    const png = base64Of(0x89, 0x50, 0x4e, 0x47);

    await expect(caller.updateAvatar({ imageBase64: png })).resolves.toEqual({
      success: false,
      error: expect.objectContaining({ type: "ValidationError" }),
    });
    expect(fakeDb.transaction).not.toHaveBeenCalled();
  });

  it("stores a key the avatar route accepts and points the image at it", async () => {
    const result = await caller.updateAvatar({
      imageBase64: base64Of(0xff, 0xd8, 0xff),
    });

    const key = savedAvatar.mock.calls[0]?.[0].key ?? "";
    expect(avatarKeySchema.safeParse(key).success).toBe(true);
    expect(result).toEqual({
      success: true,
      data: { image: `https://flatsby.test/api/avatar/${key}` },
    });
  });
});
