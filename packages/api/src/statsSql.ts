import type { SQLWrapper } from "@flatsby/db";

import { and, eq, gte, lt, ne, sql } from "@flatsby/db";
import { expenses, shoppingListItems, shoppingLists } from "@flatsby/db/schema";
import { addDays } from "@flatsby/validators/calendar";

export interface Days {
  from: string;
  to: string;
}

export const ledgerAmount = sql<number>`coalesce(${expenses.convertedAmountInCents}, ${expenses.amountInCents})`;
export const ledgerCurrency = sql<string>`coalesce(${expenses.convertedCurrency}, ${expenses.currency})`;

export const localDay = (column: SQLWrapper, timeZone: string) =>
  sql<string>`to_char(${column} at time zone 'UTC' at time zone ${timeZone}, 'YYYY-MM-DD')`;
export const firstColumn = sql`1`;

export const aroundDays = (column: SQLWrapper, { from, to }: Days) =>
  and(
    gte(column, new Date(addDays(from, -1))),
    lt(column, new Date(addDays(to, 2))),
  );

export const spentIn = (groupId: number, currency: string, days: Days) =>
  and(
    eq(expenses.groupId, groupId),
    aroundDays(expenses.expenseDate, days),
    eq(ledgerCurrency, currency),
    ne(expenses.splitMethod, "settlement"),
  );

export const boughtIn = (groupId: number, days: Days) =>
  and(
    eq(shoppingLists.groupId, groupId),
    eq(shoppingListItems.completed, true),
    aroundDays(shoppingListItems.completedAt, days),
  );
