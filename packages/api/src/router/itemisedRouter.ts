import type { SQLWrapper } from "@flatsby/db";
import type { CategoryId } from "@flatsby/validators/categories";
import type { ExpenseCategoryGroup } from "@flatsby/validators/expenses/categories";
import type { ItemisedSnapshot } from "@flatsby/validators/itemised";
import { Effect } from "effect";

import {
  and,
  asc,
  between,
  count,
  desc,
  eq,
  inArray,
  isNotNull,
  isNull,
  sql,
} from "@flatsby/db";
import {
  calendarItems,
  calendarOccurrences,
  expenses,
  expenseSplits,
  groupCategories,
  itemisedGuesses,
  itemisedYears,
  shoppingListItems,
  shoppingLists,
} from "@flatsby/db/schema";
import { localDateIn } from "@flatsby/validators/calendar";
import { isCategoryId } from "@flatsby/validators/categories";
import {
  getSubcategoryGroup,
  isExpenseCategoryGroup,
} from "@flatsby/validators/expenses/categories";
import { inLedgerCurrency } from "@flatsby/validators/expenses/conversion";
import {
  categoryReach,
  rowKindsOf,
} from "@flatsby/validators/group-categories";
import { sum } from "@flatsby/validators/home";
import {
  heatOf,
  itemisedGuessInputSchema,
  itemisedInputSchema,
  itemisedPeriod,
  itemisedSchema,
  itemisedUseSchema,
  itemisedYearOn,
} from "@flatsby/validators/itemised";
import { categoryTotals } from "@flatsby/validators/statistics";

import type { Days } from "../statsSql";
import type { Database as DbClient } from "../types";
import { categoryRowColumns } from "../effect/categories";
import { getGroupWithAccess, requireMember } from "../effect/groups";
import { runResult } from "../effect/runtime";
import { Database } from "../effect/services/Database";
import { fail, getApiResultZod } from "../errors";
import { captureUserEvent } from "../lib/posthog";
import {
  aroundDays,
  boughtIn,
  firstColumn,
  ledgerAmount,
  localDay,
  spentIn,
} from "../statsSql";
import { createTRPCRouter, protectedProcedure } from "../trpc";

const TOP_ITEMS = 5;
const TOP_CHORES = 4;
const FASTEST_MINIMUM = sql`interval '5 minutes'`;

const localTime = (column: SQLWrapper, tz: string) =>
  sql`(${column} at time zone 'UTC' at time zone ${tz})`;

const builtinCategoryTotals = (rows: { category: string; total: number }[]) =>
  categoryTotals(
    rows.map(({ category, total }) => ({
      category: isCategoryId(category) ? category : "other",
      total,
    })),
  ).filter((row): row is { category: CategoryId; total: number } =>
    isCategoryId(row.category),
  );

const builtinGroupOf = (
  subcategory: string,
  parents: ReadonlyMap<string, string>,
): ExpenseCategoryGroup => {
  const group = getSubcategoryGroup(subcategory, parents);
  return isExpenseCategoryGroup(group) ? group : "other";
};

const minutesOnList = sql`extract(epoch from ${shoppingListItems.completedAt} - ${shoppingListItems.createdAt}) / 60`;

async function snapshotOf(
  db: DbClient,
  groupId: number,
  currency: string,
  period: Days,
  tz: string,
): Promise<ItemisedSnapshot> {
  const completed = localTime(shoppingListItems.completedAt, tz);
  const created = localTime(shoppingListItems.createdAt, tz);
  const bought = and(
    boughtIn(groupId, period),
    between(
      localDay(shoppingListItems.completedAt, tz),
      period.from,
      period.to,
    ),
  );
  const added = and(
    eq(shoppingLists.groupId, groupId),
    aroundDays(shoppingListItems.createdAt, period),
    between(localDay(shoppingListItems.createdAt, tz), period.from, period.to),
  );
  const spent = and(
    spentIn(groupId, currency, period),
    between(localDay(expenses.expenseDate, tz), period.from, period.to),
  );
  const items = () =>
    db
      .select({
        name: shoppingListItems.name,
        at: sql<string>`to_char(${created}, 'YYYY-MM-DD HH24:MI')`,
        done: shoppingListItems.completed,
      })
      .from(shoppingListItems)
      .innerJoin(
        shoppingLists,
        eq(shoppingListItems.shoppingListId, shoppingLists.id),
      );
  const [
    categories,
    top,
    heat,
    onList,
    fastest,
    longestOpen,
    first,
    latest,
    spending,
    splitShares,
    converted,
    settlements,
    chores,
    expenseCategories,
  ] = await Promise.all([
    db
      .select({ category: shoppingListItems.categoryId, total: count() })
      .from(shoppingListItems)
      .innerJoin(
        shoppingLists,
        eq(shoppingListItems.shoppingListId, shoppingLists.id),
      )
      .where(bought)
      .groupBy(shoppingListItems.categoryId),
    db
      .select({
        key: sql`lower(trim(${shoppingListItems.name}))`,
        name: sql<string>`mode() within group (order by trim(${shoppingListItems.name}))`,
        total: count(),
      })
      .from(shoppingListItems)
      .innerJoin(
        shoppingLists,
        eq(shoppingListItems.shoppingListId, shoppingLists.id),
      )
      .where(bought)
      .groupBy(firstColumn)
      .orderBy(desc(count()), firstColumn)
      .limit(TOP_ITEMS),
    db
      .select({
        weekday: sql`extract(isodow from ${completed})`.mapWith(Number),
        hour: sql`extract(hour from ${completed})`.mapWith(Number),
        total: count(),
      })
      .from(shoppingListItems)
      .innerJoin(
        shoppingLists,
        eq(shoppingListItems.shoppingListId, shoppingLists.id),
      )
      .where(bought)
      .groupBy(firstColumn, sql`2`),
    db
      .select({
        medianMinutes: sql<
          number | null
        >`percentile_cont(0.5) within group (order by ${minutesOnList})`,
      })
      .from(shoppingListItems)
      .innerJoin(
        shoppingLists,
        eq(shoppingListItems.shoppingListId, shoppingLists.id),
      )
      .where(bought),
    db
      .select({
        name: shoppingListItems.name,
        added: sql<string>`to_char(${created}, 'HH24:MI')`,
        done: sql<string>`to_char(${completed}, 'HH24:MI')`,
      })
      .from(shoppingListItems)
      .innerJoin(
        shoppingLists,
        eq(shoppingListItems.shoppingListId, shoppingLists.id),
      )
      .where(
        and(
          bought,
          sql`${shoppingListItems.completedAt} - ${shoppingListItems.createdAt} >= ${FASTEST_MINIMUM}`,
        ),
      )
      .orderBy(
        sql`${shoppingListItems.completedAt} - ${shoppingListItems.createdAt}`,
      )
      .limit(1),
    db
      .select({
        name: shoppingListItems.name,
        since: localDay(shoppingListItems.createdAt, tz),
      })
      .from(shoppingListItems)
      .innerJoin(
        shoppingLists,
        eq(shoppingListItems.shoppingListId, shoppingLists.id),
      )
      .where(
        and(
          eq(shoppingLists.groupId, groupId),
          eq(shoppingListItems.completed, false),
        ),
      )
      .orderBy(asc(shoppingListItems.createdAt))
      .limit(1),
    items().where(added).orderBy(asc(shoppingListItems.createdAt)).limit(1),
    items().where(added).orderBy(desc(shoppingListItems.createdAt)).limit(1),
    db
      .select({
        subcategory: expenses.subcategory,
        total: sql`sum(${ledgerAmount})`.mapWith(Number),
        count: count(),
      })
      .from(expenses)
      .where(spent)
      .groupBy(expenses.subcategory),
    db
      .select({
        groupMemberId: expenseSplits.groupMemberId,
        total: sql`sum(${expenseSplits.amountInCents})`.mapWith(Number),
      })
      .from(expenseSplits)
      .innerJoin(expenses, eq(expenseSplits.expenseId, expenses.id))
      .where(and(spent, isNull(expenses.convertedAmountInCents)))
      .groupBy(expenseSplits.groupMemberId),
    db.query.expenses.findMany({
      where: and(spent, isNotNull(expenses.convertedAmountInCents)),
      columns: {
        amountInCents: true,
        currency: true,
        convertedAmountInCents: true,
        convertedCurrency: true,
      },
      with: {
        expenseSplits: {
          columns: { groupMemberId: true, amountInCents: true },
        },
      },
    }),
    db
      .select({ total: count() })
      .from(expenses)
      .where(
        and(
          eq(expenses.groupId, groupId),
          eq(expenses.splitMethod, "settlement"),
          aroundDays(expenses.expenseDate, period),
          between(localDay(expenses.expenseDate, tz), period.from, period.to),
        ),
      ),
    db
      .select({
        day: calendarOccurrences.date,
        title: calendarItems.title,
        total: count(),
      })
      .from(calendarOccurrences)
      .innerJoin(
        calendarItems,
        eq(calendarOccurrences.itemId, calendarItems.id),
      )
      .where(
        and(
          eq(calendarItems.groupId, groupId),
          eq(calendarItems.kind, "task"),
          isNotNull(calendarOccurrences.completedAt),
          between(calendarOccurrences.date, period.from, period.to),
        ),
      )
      .groupBy(calendarOccurrences.date, calendarItems.title),
    db
      .select(categoryRowColumns)
      .from(groupCategories)
      .where(
        and(
          eq(groupCategories.groupId, groupId),
          inArray(groupCategories.kind, rowKindsOf("expense")),
        ),
      ),
  ]);

  const shares: Record<string, number> = {};
  const addShare = (groupMemberId: number, amount: number) => {
    shares[groupMemberId] = (shares[groupMemberId] ?? 0) + amount;
  };
  for (const { groupMemberId, total } of splitShares)
    addShare(groupMemberId, total);
  for (const expense of converted)
    for (const split of inLedgerCurrency(expense).expenseSplits)
      addShare(split.groupMemberId, split.amountInCents);

  const { parents } = categoryReach(
    "expense",
    expenseCategories,
    "subcategories",
  );
  const spendingByGroup = new Map<ExpenseCategoryGroup, number>();
  for (const { subcategory, total } of spending) {
    const group = builtinGroupOf(subcategory, parents);
    spendingByGroup.set(group, (spendingByGroup.get(group) ?? 0) + total);
  }

  const choreDays: Record<string, number> = {};
  const choreTitles = new Map<string, number>();
  for (const { day, title, total } of chores) {
    choreDays[day] = (choreDays[day] ?? 0) + total;
    choreTitles.set(title, (choreTitles.get(title) ?? 0) + total);
  }

  const itemCategories = builtinCategoryTotals(categories);
  return {
    ...period,
    currency,
    items: {
      total: sum(itemCategories.map(({ total }) => total)),
      categories: itemCategories,
      top: top.map(({ name, total }) => ({ name, total })),
      heat: heatOf(heat),
      medianMinutes: onList[0]?.medianMinutes ?? null,
      longestOpen: longestOpen[0] ?? null,
      fastest: fastest[0] ?? null,
      first: first[0] ?? null,
      latest: latest[0] ?? null,
    },
    spending: {
      total: sum(spending.map(({ total }) => total)),
      count: sum(spending.map((row) => row.count)),
      settlements: settlements[0]?.total ?? 0,
      categories: [...spendingByGroup]
        .map(([category, total]) => ({ category, total }))
        .sort((a, b) => b.total - a.total),
      shares,
    },
    chores: {
      total: sum(chores.map(({ total }) => total)),
      days: choreDays,
      titles: [...choreTitles]
        .map(([title, total]) => ({ title, total }))
        .sort((a, b) => b.total - a.total)
        .slice(0, TOP_CHORES),
    },
  };
}

export const itemisedRouter = createTRPCRouter({
  get: protectedProcedure
    .input(itemisedInputSchema)
    .output(getApiResultZod(itemisedSchema.nullable()))
    .query(({ ctx, input }) =>
      runResult(
        ctx,
        Effect.gen(function* () {
          const group = yield* getGroupWithAccess(input.groupId);
          const today = localDateIn(input.timeZone);
          const year = itemisedYearOn(today);
          if (year === null) return null;
          const database = yield* Database;
          const thisYear = and(
            eq(itemisedYears.groupId, group.id),
            eq(itemisedYears.year, year),
          );
          return yield* database.query("fetch itemised year", async (db) => {
            const [stored] = await db
              .select({ data: itemisedYears.data })
              .from(itemisedYears)
              .where(thisYear);
            let snapshot = stored?.data;
            if (!snapshot) {
              const fresh = await snapshotOf(
                db,
                group.id,
                group.currency,
                itemisedPeriod(year, today),
                input.timeZone,
              );
              const [inserted] = await db
                .insert(itemisedYears)
                .values({ groupId: group.id, year, data: fresh })
                .onConflictDoNothing()
                .returning({ data: itemisedYears.data });
              snapshot =
                inserted?.data ??
                (
                  await db
                    .select({ data: itemisedYears.data })
                    .from(itemisedYears)
                    .where(thisYear)
                )[0]?.data ??
                fresh;
            }
            const guesses = await db
              .select({
                question: itemisedGuesses.question,
                groupMemberId: itemisedGuesses.groupMemberId,
                value: itemisedGuesses.value,
              })
              .from(itemisedGuesses)
              .where(
                and(
                  eq(itemisedGuesses.groupId, group.id),
                  eq(itemisedGuesses.year, year),
                ),
              )
              .orderBy(asc(itemisedGuesses.createdAt));
            const me = group.thisGroupMember.id;
            const answered = new Set(
              guesses
                .filter((guess) => guess.groupMemberId === me)
                .map((guess) => guess.question),
            );
            const { shares, ...spending } = snapshot.spending;
            return {
              ...snapshot,
              year,
              spending: { ...spending, yourShare: shares[me] ?? 0 },
              guesses: guesses.map((guess) => ({
                ...guess,
                value: answered.has(guess.question) ? guess.value : null,
              })),
            };
          });
        }),
      ),
    ),

  guess: protectedProcedure
    .input(itemisedGuessInputSchema)
    .mutation(({ ctx, input }) =>
      runResult(
        ctx,
        Effect.gen(function* () {
          const member = yield* requireMember(input.groupId);
          const database = yield* Database;
          const saved = yield* database.query(
            "save itemised guess",
            async (db) => {
              const [year] = await db
                .select({ year: itemisedYears.year })
                .from(itemisedYears)
                .where(
                  and(
                    eq(itemisedYears.groupId, input.groupId),
                    eq(itemisedYears.year, input.year),
                  ),
                );
              if (!year) return false;
              await db
                .insert(itemisedGuesses)
                .values({ ...input, groupMemberId: member.id })
                .onConflictDoNothing();
              return true;
            },
          );
          if (!saved) return yield* fail.validation("errors.itemisedNotReady");
        }),
      ),
    ),

  reportUse: protectedProcedure
    .input(itemisedUseSchema)
    .mutation(({ ctx, input: { action, groupId } }) => {
      captureUserEvent({
        user: ctx.session.user,
        event: "itemised_used",
        headers: ctx.headers,
        additionalProperties: { action, groupId },
      });
    }),
});
