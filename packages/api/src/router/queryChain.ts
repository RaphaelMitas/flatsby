import type { SQL } from "@flatsby/db";
import { PgDialect } from "drizzle-orm/pg-core";

const methods = [
  "from",
  "where",
  "innerJoin",
  "leftJoin",
  "groupBy",
  "orderBy",
  "limit",
  "for",
  "values",
  "set",
  "returning",
  "onConflictDoUpdate",
  "onConflictDoNothing",
] as const;
type Method = (typeof methods)[number];

export type QueryChain = Promise<unknown> &
  Record<Method, (...args: unknown[]) => QueryChain> & {
    args: Partial<Record<Method, unknown[]>>;
  };

export const queryChain = (result: unknown): QueryChain => {
  const args: Partial<Record<Method, unknown[]>> = {};
  const step =
    (method: Method) =>
    (...values: unknown[]) => {
      args[method] = values;
      return chain;
    };
  const chain: QueryChain = Object.assign(Promise.resolve(result), {
    args,
    from: step("from"),
    where: step("where"),
    innerJoin: step("innerJoin"),
    leftJoin: step("leftJoin"),
    groupBy: step("groupBy"),
    orderBy: step("orderBy"),
    limit: step("limit"),
    for: step("for"),
    values: step("values"),
    set: step("set"),
    returning: step("returning"),
    onConflictDoUpdate: step("onConflictDoUpdate"),
    onConflictDoNothing: step("onConflictDoNothing"),
  });
  return chain;
};

const dialect = new PgDialect();

export const sqlParams = (condition: SQL | undefined) =>
  condition ? dialect.sqlToQuery(condition).params : [];
