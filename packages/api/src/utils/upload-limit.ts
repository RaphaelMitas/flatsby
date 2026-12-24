import { Effect } from "effect";

import { eq, gte, lt, sql } from "@flatsby/db";
import { uploadCounts } from "@flatsby/db/schema";

import { Database } from "../effect/services/Database";
import { fail } from "../errors";

const DAILY_UPLOADS_PER_USER = 10;
const UPLOADS_PER_USER_PER_30_DAYS = 30;
const UPLOADS_PER_30_DAYS = 1_500;

const today = sql<string>`(now() at time zone 'utc')::date`;
const windowStart = sql<string>`${today} - 29`;

export const claimUpload = Effect.fn("Uploads.claim")(function* (
  userId: string,
) {
  const database = yield* Database;
  yield* database.query("prune old upload counts", (db) =>
    db.delete(uploadCounts).where(lt(uploadCounts.day, windowStart)),
  );
  const [recent] = yield* database.query("count recent uploads", (db) =>
    db
      .select({
        total: sql`coalesce(sum(${uploadCounts.count}), 0)`.mapWith(Number),
        own: sql`coalesce(sum(${uploadCounts.count}) filter (where ${eq(uploadCounts.userId, userId)}), 0)`.mapWith(
          Number,
        ),
      })
      .from(uploadCounts)
      .where(gte(uploadCounts.day, windowStart)),
  );
  if (
    (recent?.total ?? 0) >= UPLOADS_PER_30_DAYS ||
    (recent?.own ?? 0) >= UPLOADS_PER_USER_PER_30_DAYS
  ) {
    return yield* fail.forbidden("errors.photoUploadsPaused");
  }
  const claimed = yield* database.query("claim upload", (db) =>
    db
      .insert(uploadCounts)
      .values({ userId, day: today, count: 1 })
      .onConflictDoUpdate({
        target: [uploadCounts.userId, uploadCounts.day],
        set: { count: sql`${uploadCounts.count} + 1` },
        setWhere: lt(uploadCounts.count, DAILY_UPLOADS_PER_USER),
      })
      .returning({ count: uploadCounts.count }),
  );
  if (claimed.length === 0) {
    return yield* fail.forbidden("errors.tooManyPhotoUploads");
  }
});
