import type { AddShoppingThingsInput } from "@flatsby/validators/bought-before";
import type { CategoryRow } from "@flatsby/validators/group-categories";
import { Effect } from "effect";
import { z } from "zod/v4";

import { and, count, desc, eq, ilike, inArray, lte, sql } from "@flatsby/db";
import {
  groups,
  shoppingListItems,
  shoppingLists,
  users,
} from "@flatsby/db/schema";
import { translatorFor } from "@flatsby/i18n/translator";
import {
  addShoppingThingsSchema,
  isSameThing,
  staplesFirst,
} from "@flatsby/validators/bought-before";
import { localDateIn } from "@flatsby/validators/calendar";
import {
  AI_AUTO_SELECT,
  categoryCountsSchema,
  categoryKeySchema,
} from "@flatsby/validators/categories";
import { isCustomCategoryKey } from "@flatsby/validators/category-key";
import {
  categoryDescription,
  categoryLabel,
  categoryReach,
  foldCategoryValue,
  keepsStoredCategory,
  noCategoryReach,
  resolveCategories,
  storedCategoryValue,
} from "@flatsby/validators/group-categories";
import {
  claimShoppingListItemSchema,
  createShoppingListItemSchema,
  createShoppingListSchema,
  deleteShoppingListItemSchema,
  deleteShoppingListSchema,
  storedShoppingListItemSchema,
  suggestItemsOutputSchema,
  suggestItemsSchema,
  updateShoppingListItemSchema,
  updateShoppingListSchema,
} from "@flatsby/validators/shopping-list";
import {
  learnedOrder,
  shoppingListByCategoryInputSchema,
  shoppingListByCategorySchema,
  trustedTickTime,
} from "@flatsby/validators/shopping-order";

import type { CreditUser } from "../utils/credits";
import {
  categoryReachOf,
  categoryRows,
  readsAsOther,
} from "../effect/categories";
import { requireActiveMembers, requireMember } from "../effect/groups";
import { runResult } from "../effect/runtime";
import { Database } from "../effect/services/Database";
import {
  firstReturned,
  getListInGroupWithAccess,
  getListWithAccess,
  getShoppingListItemWithAccess,
  setLastUsed,
} from "../effect/shoppingLists";
import { Errors, getApiResultZod } from "../errors";
import { captureUserEvent } from "../lib/posthog";
import { localDay } from "../statsSql";
import { createTRPCRouter, protectedProcedure } from "../trpc";
import {
  escapeLike,
  memberUserColumns,
  ValidationUtils,
  withMemberUser,
} from "../utils";
import { classifyCategory } from "../utils/classifyCategory";

const storedThingKey = sql<string>`lower(trim(${shoppingListItems.name}))`;

const sentThingKey = (name: string) => sql<string>`lower(trim(${name}))`;

const purchasesOf = (
  item: typeof shoppingListItems.$inferSelect,
  until?: Date,
) =>
  and(
    eq(shoppingListItems.shoppingListId, item.shoppingListId),
    eq(shoppingListItems.completed, true),
    eq(storedThingKey, sentThingKey(item.name)),
    until && lte(shoppingListItems.completedAt, until),
  );

export const shoppingList = createTRPCRouter({
  getShoppingListName: protectedProcedure
    .input(
      z.object({
        groupId: z.number(),
        shoppingListId: z.number(),
      }),
    )
    .query(({ ctx, input }) =>
      runResult(
        ctx,
        Effect.gen(function* () {
          const { list } = yield* getListInGroupWithAccess(
            input.groupId,
            input.shoppingListId,
          );
          return list.name;
        }),
      ),
    ),

  getShoppingLists: protectedProcedure
    .input(
      z.object({
        groupId: z.number(),
      }),
    )
    .query(({ ctx, input }) =>
      runResult(
        ctx,
        Effect.gen(function* () {
          yield* requireMember(input.groupId);
          const database = yield* Database;
          const group = yield* database.findOneOrFail("group", (db) =>
            db.query.groups.findFirst({
              where: eq(groups.id, input.groupId),
              columns: {
                id: true,
              },
              with: {
                shoppingLists: {
                  columns: {
                    id: true,
                    name: true,
                    icon: true,
                    description: true,
                  },
                  orderBy: (list, { asc }) => asc(list.id),
                  with: {
                    shoppingListItems: {
                      columns: {
                        completed: true,
                      },
                      where: eq(shoppingListItems.completed, false),
                    },
                  },
                },
              },
            }),
          );
          return group.shoppingLists.map((list) => ({
            id: list.id,
            name: list.name,
            description: list.description,
            icon: list.icon,
            uncheckedItemLength: list.shoppingListItems.length,
          }));
        }),
      ),
    ),

  createShoppingList: protectedProcedure
    .input(createShoppingListSchema)
    .mutation(({ ctx, input }) =>
      runResult(
        ctx,
        Effect.gen(function* () {
          const name = yield* ValidationUtils.notEmpty(
            input.name,
            "shoppingListName",
          );
          yield* requireMember(input.groupId);
          const database = yield* Database;
          const created = yield* database.query("create shopping list", (db) =>
            db
              .insert(shoppingLists)
              .values({
                groupId: input.groupId,
                name,
                icon: input.icon,
                description: input.description,
              })
              .returning({ id: shoppingLists.id }),
          );
          const { id } = yield* firstReturned(created);
          return { shoppingListId: id };
        }),
      ),
    ),

  getShoppingList: protectedProcedure
    .input(
      z.object({
        groupId: z.number(),
        shoppingListId: z.number(),
      }),
    )
    .output(
      getApiResultZod(
        z.object({
          shoppingList: z.object({
            id: z.number(),
            groupId: z.number(),
            name: z.string().min(1, "Shopping list name cannot be empty"),
            icon: z.string().nullable(),
            description: z.string().nullable(),
            createdAt: z.date(),
            group: z.object({
              id: z.number(),
              groupMembers: z.array(
                z.object({
                  id: z.number(),
                  user: z.object({
                    email: z.string().email().nullable(),
                    name: z.string().min(1, "User name cannot be empty"),
                    image: z.string().nullable(),
                  }),
                }),
              ),
            }),
          }),
          currentMember: z.object({
            id: z.number(),
            groupId: z.number(),
            userId: z.string().nullable(),
            role: z.string(),
            joinedOn: z.date(),
            user: z.object({
              email: z.string().email().nullable(),
              name: z.string().min(1, "User name cannot be empty"),
              image: z.string().nullable(),
            }),
          }),
        }),
      ),
    )
    .query(({ ctx, input }) =>
      runResult(
        ctx,
        Effect.gen(function* () {
          const member = yield* requireMember(input.groupId);
          const database = yield* Database;
          const shoppingList = yield* database.findOneOrFail(
            "shoppingList",
            (db) =>
              db.query.shoppingLists.findFirst({
                where: and(
                  eq(shoppingLists.id, input.shoppingListId),
                  eq(shoppingLists.groupId, input.groupId),
                ),
                with: {
                  group: {
                    columns: {
                      id: true,
                    },
                    with: {
                      groupMembers: {
                        where: (members, { eq }) => eq(members.isActive, true),
                        columns: { id: true, placeholderName: true },
                        with: { user: { columns: memberUserColumns } },
                      },
                    },
                  },
                },
              }),
          );
          const groupMembers =
            shoppingList.group.groupMembers.map(withMemberUser);
          const self = groupMembers.find(
            (groupMember) => groupMember.id === member.id,
          );
          if (!self) return yield* Errors.notFound("groupMembership");
          return {
            shoppingList: {
              ...shoppingList,
              group: { ...shoppingList.group, groupMembers },
            },
            currentMember: { ...member, user: self.user },
          };
        }),
      ),
    ),

  deleteShoppingList: protectedProcedure
    .input(deleteShoppingListSchema)
    .output(getApiResultZod(z.object({ success: z.boolean() })))
    .mutation(({ ctx, input }) =>
      runResult(
        ctx,
        Effect.gen(function* () {
          yield* getListInGroupWithAccess(input.groupId, input.shoppingListId);
          const database = yield* Database;
          return yield* database.query(
            "transaction: delete shopping list and all items",
            (db) =>
              db.transaction(async (trx) => {
                await trx
                  .update(users)
                  .set({ lastShoppingListUsed: null })
                  .where(eq(users.lastShoppingListUsed, input.shoppingListId));
                await trx
                  .delete(shoppingListItems)
                  .where(
                    eq(shoppingListItems.shoppingListId, input.shoppingListId),
                  );
                await trx
                  .delete(shoppingLists)
                  .where(eq(shoppingLists.id, input.shoppingListId));
                return { success: true };
              }),
          );
        }),
      ),
    ),

  changeShoppingListName: protectedProcedure
    .input(updateShoppingListSchema)
    .mutation(({ ctx, input }) =>
      runResult(
        ctx,
        Effect.gen(function* () {
          const name = yield* ValidationUtils.notEmpty(
            input.name,
            "shoppingListName",
          );
          yield* getListWithAccess(input.shoppingListId);
          const database = yield* Database;
          const updated = yield* database.query(
            "update shopping list name",
            (db) =>
              db
                .update(shoppingLists)
                .set({ name })
                .where(eq(shoppingLists.id, input.shoppingListId))
                .returning({ id: shoppingLists.id }),
          );
          const { id } = yield* firstReturned(updated);
          return { shoppingListId: id };
        }),
      ),
    ),

  getShoppingListItems: protectedProcedure
    .input(
      z.object({
        groupId: z.number(),
        shoppingListId: z.number(),
        categoryId: categoryKeySchema.optional(),
        limit: z.number().min(1).max(100).default(20),
        cursor: z.number().min(0).default(0),
      }),
    )
    .output(
      getApiResultZod(
        z.object({
          items: z.array(storedShoppingListItemSchema),
          nextCursor: z.number().optional(),
        }),
      ),
    )
    .query(({ ctx, input }) =>
      runResult(
        ctx,
        Effect.gen(function* () {
          yield* getListInGroupWithAccess(input.groupId, input.shoppingListId);
          const reach = yield* categoryReachOf(
            ctx.headers,
            input.groupId,
            "shopping",
          );
          const database = yield* Database;
          const items = yield* database.query(
            "fetch shopping list items",
            (db) =>
              db.query.shoppingListItems.findMany({
                where: and(
                  eq(shoppingListItems.shoppingListId, input.shoppingListId),
                  input.categoryId === "other"
                    ? readsAsOther("shopping", reach)
                    : input.categoryId
                      ? eq(shoppingListItems.categoryId, input.categoryId)
                      : undefined,
                ),
                columns: {
                  id: true,
                  name: true,
                  completed: true,
                  createdAt: true,
                  categoryId: true,
                  completedAt: true,
                  completedByGroupMemberId: true,
                  createdByGroupMemberId: true,
                  claimedByGroupMemberId: true,
                },
                orderBy: (item, { desc }) => [
                  desc(item.completedAt),
                  desc(item.createdAt),
                ],
                limit: input.limit + 1,
                offset: input.cursor,
              }),
          );

          let nextCursor: number | undefined;
          if (items.length > input.limit) {
            items.pop();
            nextCursor = input.cursor + input.limit;
          }

          return {
            items: items.map((item) => ({
              ...item,
              categoryId: foldCategoryValue("shopping", item.categoryId, reach),
            })),
            nextCursor,
          };
        }),
      ),
    ),

  getShoppingListByCategory: protectedProcedure
    .input(shoppingListByCategoryInputSchema)
    .output(getApiResultZod(shoppingListByCategorySchema))
    .query(({ ctx, input }) =>
      runResult(
        ctx,
        Effect.gen(function* () {
          const { member } = yield* getListInGroupWithAccess(
            input.groupId,
            input.shoppingListId,
          );
          const categories = yield* categoryRows(input.groupId, "shopping");
          const reach = categoryReach("shopping", categories, "subcategories");
          const today = localDateIn(input.timeZone);
          const database = yield* Database;
          const rows = yield* database.query(
            "fetch shopping list by category",
            (db) =>
              db
                .select({
                  item: shoppingListItems,
                  day: localDay(shoppingListItems.completedAt, input.timeZone),
                })
                .from(shoppingListItems)
                .where(
                  eq(shoppingListItems.shoppingListId, input.shoppingListId),
                )
                .orderBy(desc(shoppingListItems.completedAt)),
          );
          const items = rows.map(({ item, day }) => ({
            ...item,
            day,
            categoryId: foldCategoryValue("shopping", item.categoryId, reach),
          }));
          const wasEarlier = (item: { completed: boolean; day: string }) =>
            item.completed && item.day < today;
          const earlier = items.filter(wasEarlier);

          return {
            items: items.filter((item) => !wasEarlier(item)),
            bought: staplesFirst(earlier),
            ...learnedOrder(
              resolveCategories("shopping", categories).map(({ key }) => key),
              earlier,
              member.id,
            ),
          };
        }),
      ),
    ),

  getCategoryCounts: protectedProcedure
    .input(
      z.object({
        groupId: z.number(),
        shoppingListId: z.number(),
      }),
    )
    .output(getApiResultZod(categoryCountsSchema))
    .query(({ ctx, input }) =>
      runResult(
        ctx,
        Effect.gen(function* () {
          yield* getListInGroupWithAccess(input.groupId, input.shoppingListId);
          const reach = yield* categoryReachOf(
            ctx.headers,
            input.groupId,
            "shopping",
          );
          const database = yield* Database;
          const rows = yield* database.query("get category counts", (db) =>
            db
              .select({
                categoryId: shoppingListItems.categoryId,
                count: count(shoppingListItems.id),
              })
              .from(shoppingListItems)
              .where(
                and(
                  eq(shoppingListItems.shoppingListId, input.shoppingListId),
                  eq(shoppingListItems.completed, false),
                ),
              )
              .groupBy(shoppingListItems.categoryId),
          );

          const counts: Record<string, number> = {};
          let total = 0;
          for (const row of rows) {
            const key = foldCategoryValue("shopping", row.categoryId, reach);
            counts[key] = (counts[key] ?? 0) + row.count;
            total += row.count;
          }
          return { counts, total };
        }),
      ),
    ),

  createShoppingListItem: protectedProcedure
    .input(createShoppingListItemSchema)
    .mutation(({ ctx, input }) =>
      runResult(
        ctx,
        Effect.gen(function* () {
          const name = yield* ValidationUtils.notEmpty(
            input.name,
            "shoppingListItemName",
          );
          const { member } = yield* getListInGroupWithAccess(
            input.groupId,
            input.shoppingListId,
          );
          const categoryId = yield* categoryFor(
            ctx.session.user,
            input.groupId,
            input.categoryId,
            name,
          );
          const database = yield* Database;
          const created = yield* database.query(
            "create shopping list item",
            (db) =>
              db
                .insert(shoppingListItems)
                .values({
                  shoppingListId: input.shoppingListId,
                  name,
                  categoryId,
                  completed: false,
                  createdByGroupMemberId: member.id,
                  createdAt: new Date(),
                })
                .returning({ id: shoppingListItems.id }),
          );
          const { id } = yield* firstReturned(created);
          return id;
        }),
      ),
    ),

  addShoppingThings: protectedProcedure
    .input(addShoppingThingsSchema)
    .output(getApiResultZod(z.array(storedShoppingListItemSchema)))
    .mutation(({ ctx, input }) =>
      runResult(ctx, addToList(ctx.session.user, input)),
    ),

  updateShoppingListItem: protectedProcedure
    .input(updateShoppingListItemSchema)
    .mutation(({ ctx, input }) =>
      runResult(
        ctx,
        Effect.gen(function* () {
          const name = yield* ValidationUtils.notEmpty(
            input.name,
            "shoppingListItemName",
          );
          const { item, member } = yield* getShoppingListItemWithAccess(
            input.id,
          );
          const groupId = item.shoppingList.group.id;
          const isTick =
            input.categoryId === AI_AUTO_SELECT &&
            name === item.name &&
            input.completed === !item.completed;
          const keepsCategory =
            isTick ||
            keepsStoredCategory(
              "shopping",
              input.categoryId,
              item.categoryId,
              isCustomCategoryKey(item.categoryId)
                ? yield* categoryReachOf(ctx.headers, groupId, "shopping")
                : noCategoryReach,
            );
          const categoryId = keepsCategory
            ? item.categoryId
            : yield* categoryFor(
                ctx.session.user,
                groupId,
                input.categoryId,
                name,
              );

          const updateData: Partial<typeof shoppingListItems.$inferInsert> = {
            name,
            categoryId,
            completed: input.completed,
          };
          if (input.completed === !item.completed) {
            updateData.completedByGroupMemberId = input.completed
              ? member.id
              : null;
            updateData.completedAt = input.completed
              ? trustedTickTime(input.tickedAt, new Date())
              : null;
          }
          if (input.completed) updateData.claimedByGroupMemberId = null;

          const database = yield* Database;
          const updated = yield* database.query(
            "update shopping list item",
            (db) =>
              db
                .update(shoppingListItems)
                .set(updateData)
                .where(
                  input.everyPurchase && input.completed === undefined
                    ? purchasesOf(item)
                    : eq(shoppingListItems.id, item.id),
                )
                .returning({ id: shoppingListItems.id }),
          );
          if (!input.everyPurchase) yield* firstReturned(updated);
          if (input.completed && item.claimedByGroupMemberId !== null)
            captureUserEvent({
              user: ctx.session.user,
              event: "shopping_item_claim_closed",
              headers: ctx.headers,
              additionalProperties: {
                groupId: item.shoppingList.group.id,
                byClaimer: item.claimedByGroupMemberId === member.id,
              },
            });
          return item.id;
        }),
      ),
    ),

  claimShoppingListItem: protectedProcedure
    .input(claimShoppingListItemSchema)
    .mutation(({ ctx, input }) =>
      runResult(
        ctx,
        Effect.gen(function* () {
          const { item, member } = yield* getShoppingListItemWithAccess(
            input.id,
          );
          if (input.groupMemberId !== null)
            yield* requireActiveMembers(item.shoppingList.group.id, [
              input.groupMemberId,
            ]);
          const database = yield* Database;
          const updated = yield* database.query(
            "claim shopping list item",
            (db) =>
              db
                .update(shoppingListItems)
                .set({ claimedByGroupMemberId: input.groupMemberId })
                .where(
                  and(
                    eq(shoppingListItems.id, input.id),
                    eq(shoppingListItems.completed, false),
                    sql`${shoppingListItems.claimedByGroupMemberId} is distinct from ${input.groupMemberId}`,
                  ),
                )
                .returning({ id: shoppingListItems.id }),
          );
          if (updated.length > 0)
            captureUserEvent({
              user: ctx.session.user,
              event: "shopping_item_claim_changed",
              headers: ctx.headers,
              additionalProperties: {
                groupId: item.shoppingList.group.id,
                action: claimAction(input.groupMemberId, member.id),
              },
            });
          return input.id;
        }),
      ),
    ),

  deleteShoppingListItem: protectedProcedure
    .input(deleteShoppingListItemSchema)
    .mutation(({ ctx, input }) =>
      runResult(
        ctx,
        Effect.gen(function* () {
          const { item } = yield* getShoppingListItemWithAccess(input.id);
          const database = yield* Database;
          const deleted = yield* database.query(
            "delete shopping list item",
            (db) =>
              db
                .delete(shoppingListItems)
                .where(
                  input.purchasesUntil
                    ? purchasesOf(item, input.purchasesUntil)
                    : eq(shoppingListItems.id, item.id),
                )
                .returning({ id: shoppingListItems.id }),
          );
          if (!input.purchasesUntil) yield* firstReturned(deleted);
          return item.id;
        }),
      ),
    ),

  updateLastUsed: protectedProcedure
    .input(
      z.object({
        groupId: z.number().nullable(),
        shoppingListId: z.number().nullable(),
      }),
    )
    .mutation(({ ctx, input }) =>
      runResult(ctx, setLastUsed(input.groupId, input.shoppingListId)),
    ),

  suggestItems: protectedProcedure
    .input(suggestItemsSchema)
    .output(getApiResultZod(z.array(suggestItemsOutputSchema)))
    .query(({ ctx, input }) => {
      const escaped = escapeLike(input.query);
      return runResult(
        ctx,
        Effect.gen(function* () {
          yield* requireMember(input.groupId);
          const reach = yield* categoryReachOf(
            ctx.headers,
            input.groupId,
            "shopping",
          );
          const database = yield* Database;
          const suggestions = yield* database.query("suggest items", (db) =>
            db
              .select({
                name: sql<string>`min(${shoppingListItems.name})`,
                frequency: count(shoppingListItems.id),
                categoryId: sql<string>`mode() WITHIN GROUP (ORDER BY ${shoppingListItems.categoryId})`,
              })
              .from(shoppingListItems)
              .innerJoin(
                shoppingLists,
                eq(shoppingListItems.shoppingListId, shoppingLists.id),
              )
              .where(
                and(
                  eq(shoppingLists.groupId, input.groupId),
                  ilike(shoppingListItems.name, `%${escaped}%`),
                ),
              )
              .groupBy(sql`lower(${shoppingListItems.name})`)
              .orderBy(desc(count(shoppingListItems.id)))
              .limit(8),
          );
          return suggestions.map((suggestion) => ({
            ...suggestion,
            categoryId: foldCategoryValue(
              "shopping",
              suggestion.categoryId,
              reach,
            ),
          }));
        }),
      );
    }),
});

const en = translatorFor("en");

const itemCategoryOptions = (rows: readonly CategoryRow[]) =>
  resolveCategories("shopping", rows)
    .filter((category) => !category.hidden)
    .map((category) => ({
      id: category.key,
      description: [
        categoryLabel(category, en),
        categoryDescription(category, en),
      ]
        .filter(Boolean)
        .join(": "),
    }));

const classifyItem = (
  user: CreditUser,
  rows: readonly CategoryRow[],
  itemName: string,
) =>
  Effect.promise(() =>
    classifyCategory({
      user,
      feature: "categorize-item",
      instructions:
        "Which grocery category does this shopping list item belong to?", // i18n-ignore: model prompt
      options: itemCategoryOptions(rows),
      input: itemName,
    }),
  );

const categoryFor = Effect.fn("ShoppingLists.categoryFor")(function* (
  user: CreditUser,
  groupId: number,
  categoryId: string,
  itemName: string,
) {
  if (categoryId !== AI_AUTO_SELECT)
    return storedCategoryValue("shopping", categoryId);
  const rows = yield* categoryRows(groupId, "shopping");
  return yield* classifyItem(user, rows, itemName);
});

const itemCategories = Effect.fn("ShoppingLists.itemCategories")(function* (
  user: CreditUser,
  { groupId, names, categoryId }: AddShoppingThingsInput,
) {
  if (categoryId !== AI_AUTO_SELECT)
    return names.map(() => storedCategoryValue("shopping", categoryId));
  const categories = yield* categoryRows(groupId, "shopping");
  const offered = resolveCategories("shopping", categories).filter(
    ({ key, hidden }) => key !== "other" && !hidden,
  );
  const database = yield* Database;
  const known = yield* database.query("find known categories", (db) =>
    db
      .select({
        name: shoppingListItems.name,
        categoryId: shoppingListItems.categoryId,
      })
      .from(shoppingListItems)
      .innerJoin(
        shoppingLists,
        eq(shoppingListItems.shoppingListId, shoppingLists.id),
      )
      .where(
        and(
          eq(shoppingLists.groupId, groupId),
          inArray(
            shoppingListItems.categoryId,
            offered.map(({ key }) => key),
          ),
          inArray(storedThingKey, names.map(sentThingKey)),
        ),
      )
      .orderBy(desc(shoppingListItems.createdAt)),
  );
  return yield* Effect.forEach(
    names,
    (name) => {
      const before = known.find((item) => isSameThing(item.name, name));
      return before
        ? Effect.succeed(before.categoryId)
        : classifyItem(user, categories, name);
    },
    { concurrency: 10 },
  );
});

const addToList = Effect.fn("ShoppingLists.addToList")(function* (
  user: CreditUser,
  input: AddShoppingThingsInput,
) {
  const { groupId, shoppingListId, names } = input;
  const { member } = yield* getListInGroupWithAccess(groupId, shoppingListId);
  const now = Date.now();
  const categories = yield* itemCategories(user, input);
  const database = yield* Database;
  return yield* database.query("add shopping list items", (db) =>
    db
      .insert(shoppingListItems)
      .values(
        names.map((name, index) => ({
          shoppingListId,
          name,
          categoryId: categories[index] ?? "other",
          completed: false,
          createdByGroupMemberId: member.id,
          createdAt: new Date(now + index),
        })),
      )
      .returning(),
  );
});

const claimAction = (groupMemberId: number | null, currentMemberId: number) => {
  if (groupMemberId === null) return "release";
  return groupMemberId === currentMemberId ? "claim" : "assign";
};
