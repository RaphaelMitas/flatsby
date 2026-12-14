import { Effect } from "effect";
import { z } from "zod/v4";

import { eq } from "@flatsby/db";
import { groupCategories } from "@flatsby/db/schema";
import { isCustomCategoryKey } from "@flatsby/validators/category-key";
import { groupIdInputSchema } from "@flatsby/validators/group";
import {
  categoryRowSchema,
  categoryTakesColor,
  hasCategoryChange,
  MAX_CUSTOM_CATEGORY_ROWS,
  saveCategorySchema,
  savedCategoryLook,
  SUBCATEGORY_KIND,
  visibleCustomLimit,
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
    .input(saveCategorySchema.refine(hasCategoryChange))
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
                const rows = await tx
                  .select({
                    kind: groupCategories.kind,
                    key: groupCategories.key,
                    parent: groupCategories.parent,
                    hidden: groupCategories.hidden,
                  })
                  .from(groupCategories)
                  .where(eq(groupCategories.groupId, groupId));
                const sameKind = rows.filter((row) => row.kind === kind);
                const others = sameKind.filter(
                  (row) => isCustomCategoryKey(row.key) && row.key !== key,
                );
                const stored = sameKind.find((row) => row.key === key);
                const isComplete =
                  look.name &&
                  look.icon &&
                  (look.color || !categoryTakesColor(kind));
                if (!stored && !isComplete)
                  return Errors.validation(
                    "categorySettings.validation.nameRequired",
                  );
                const group = stored ? stored.parent : (input.parent ?? null);
                const hasGroup =
                  group !== null &&
                  (!isCustomCategoryKey(group) ||
                    rows.some(
                      (row) => row.kind === "expense" && row.key === group,
                    ));
                const isTakenByAnotherKind =
                  !stored && rows.some((row) => row.key === key);
                if (
                  isTakenByAnotherKind ||
                  (kind === SUBCATEGORY_KIND && !hasGroup)
                )
                  return Errors.validation(
                    "categorySettings.errors.saveFailed",
                  );
                const hidden = look.hidden ?? stored?.hidden ?? false;
                const max = visibleCustomLimit(kind);
                const isFull =
                  others.length >= MAX_CUSTOM_CATEGORY_ROWS ||
                  (!hidden &&
                    others.filter((row) => !row.hidden && row.parent === group)
                      .length >= max);
                if (isFull)
                  return Errors.validation(
                    "categorySettings.errors.limitReached",
                    { max },
                  );
              }
              const [row] = await tx
                .insert(groupCategories)
                .values({ groupId, kind, key, parent: input.parent, ...look })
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
