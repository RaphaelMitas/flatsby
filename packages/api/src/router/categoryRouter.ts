import { Effect } from "effect";
import { z } from "zod/v4";

import { and, eq, like } from "@flatsby/db";
import { groupCategories } from "@flatsby/db/schema";
import { isCustomCategoryKey } from "@flatsby/validators/category-key";
import { groupIdInputSchema } from "@flatsby/validators/group";
import {
  categoryRowSchema,
  MAX_CUSTOM_CATEGORY_ROWS,
  MAX_VISIBLE_CUSTOM_CATEGORIES,
  saveCategorySchema,
  savedCategoryLook,
} from "@flatsby/validators/group-categories";

import { categoryRowColumns, categoryRows } from "../effect/categories";
import { requireMember } from "../effect/groups";
import { runResult } from "../effect/runtime";
import { Database } from "../effect/services/Database";
import { Errors, getApiResultZod } from "../errors";
import { createTRPCRouter, protectedProcedure } from "../trpc";
import { GroupUtils } from "../utils";

export const categoryRouter = createTRPCRouter({
  list: protectedProcedure
    .input(groupIdInputSchema)
    .output(getApiResultZod(z.array(categoryRowSchema)))
    .query(({ ctx, input }) =>
      runResult(
        ctx,
        Effect.gen(function* () {
          yield* requireMember(input.groupId);
          return yield* categoryRows(input.groupId);
        }),
      ),
    ),

  save: protectedProcedure
    .input(
      saveCategorySchema.refine(
        (input) => Object.keys(savedCategoryLook(input)).length > 0,
      ),
    )
    .output(getApiResultZod(categoryRowSchema))
    .mutation(({ ctx, input }) =>
      runResult(
        ctx,
        Effect.gen(function* () {
          const { groupId, kind, key } = input;
          const look = savedCategoryLook(input);
          yield* requireMember(groupId);
          const database = yield* Database;
          const saved = yield* database.query("save category", (db) =>
            db.transaction(async (tx) => {
              await GroupUtils.lockGroup(tx, groupId);
              if (isCustomCategoryKey(key)) {
                const custom = await tx
                  .select({
                    key: groupCategories.key,
                    hidden: groupCategories.hidden,
                  })
                  .from(groupCategories)
                  .where(
                    and(
                      eq(groupCategories.groupId, groupId),
                      eq(groupCategories.kind, kind),
                      like(groupCategories.key, "custom-%"),
                    ),
                  );
                const others = custom.filter((row) => row.key !== key);
                const stored = custom.find((row) => row.key === key);
                if (!stored && !(look.name && look.icon && look.color))
                  return Errors.validation(
                    "categorySettings.validation.nameRequired",
                  );
                const hidden = look.hidden ?? stored?.hidden ?? false;
                const isFull =
                  others.length >= MAX_CUSTOM_CATEGORY_ROWS ||
                  (!hidden &&
                    others.filter((row) => !row.hidden).length >=
                      MAX_VISIBLE_CUSTOM_CATEGORIES);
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
                .returning(categoryRowColumns);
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
