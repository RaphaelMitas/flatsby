import { Effect } from "effect";
import { z } from "zod/v4";

import { and, asc, count, eq, like, ne, sql } from "@flatsby/db";
import { groupCategories } from "@flatsby/db/schema";
import { isCustomCategoryKey } from "@flatsby/validators/category-key";
import { groupIdInputSchema } from "@flatsby/validators/group";
import {
  categoryRowSchema,
  MAX_CUSTOM_CATEGORY_ROWS,
  MAX_VISIBLE_CUSTOM_CATEGORIES,
  saveCategorySchema,
} from "@flatsby/validators/group-categories";

import { requireMember } from "../effect/groups";
import { runResult } from "../effect/runtime";
import { Database } from "../effect/services/Database";
import { Errors, getApiResultZod } from "../errors";
import { createTRPCRouter, protectedProcedure } from "../trpc";
import { GroupUtils } from "../utils";

const rowColumns = {
  kind: groupCategories.kind,
  key: groupCategories.key,
  name: groupCategories.name,
  icon: groupCategories.icon,
  color: groupCategories.color,
  hidden: groupCategories.hidden,
};

export const categoryRouter = createTRPCRouter({
  list: protectedProcedure
    .input(groupIdInputSchema)
    .output(getApiResultZod(z.array(categoryRowSchema)))
    .query(({ ctx, input }) =>
      runResult(
        ctx,
        Effect.gen(function* () {
          yield* requireMember(input.groupId);
          const database = yield* Database;
          return yield* database.query("list categories", (db) =>
            db
              .select(rowColumns)
              .from(groupCategories)
              .where(eq(groupCategories.groupId, input.groupId))
              .orderBy(
                asc(groupCategories.createdAt),
                asc(groupCategories.key),
              ),
          );
        }),
      ),
    ),

  save: protectedProcedure
    .input(saveCategorySchema)
    .output(getApiResultZod(categoryRowSchema))
    .mutation(({ ctx, input: { groupId, kind, key, ...look } }) =>
      runResult(
        ctx,
        Effect.gen(function* () {
          yield* requireMember(groupId);
          const database = yield* Database;
          const saved = yield* database.query("save category", (db) =>
            db.transaction(async (tx) => {
              await GroupUtils.lockGroup(tx, groupId);
              if (isCustomCategoryKey(key)) {
                const [others] = await tx
                  .select({
                    rows: count(),
                    visible: count(
                      sql`case when not ${groupCategories.hidden} then 1 end`,
                    ),
                  })
                  .from(groupCategories)
                  .where(
                    and(
                      eq(groupCategories.groupId, groupId),
                      eq(groupCategories.kind, kind),
                      like(groupCategories.key, "custom-%"),
                      ne(groupCategories.key, key),
                    ),
                  );
                const isFull =
                  (others?.rows ?? 0) >= MAX_CUSTOM_CATEGORY_ROWS ||
                  (!look.hidden &&
                    (others?.visible ?? 0) >= MAX_VISIBLE_CUSTOM_CATEGORIES);
                if (isFull)
                  return Errors.validation(
                    "categorySettings.errors.limitReached",
                    { max: MAX_VISIBLE_CUSTOM_CATEGORIES },
                  );
              }
              const [row] = await tx
                .insert(groupCategories)
                .values({ groupId, kind, key, ...look })
                .onConflictDoUpdate({
                  target: [
                    groupCategories.groupId,
                    groupCategories.kind,
                    groupCategories.key,
                  ],
                  set: look,
                })
                .returning(rowColumns);
              if (!row) throw new Error("Failed to save category");
              return row;
            }),
          );
          if ("_tag" in saved) return yield* saved;
          return saved;
        }),
      ),
    ),
});
