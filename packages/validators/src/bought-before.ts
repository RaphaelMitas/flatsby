import { z } from "zod/v4";

import type { ShoppingListItem } from "./shopping-list";
import { uniqueNames } from "./group";
import {
  createShoppingListItemSchema,
  shoppingListItemNameSchema,
  storedShoppingListItemSchema,
} from "./shopping-list";

const MAX_THINGS_AT_ONCE = 50;
const LIST_MARKER =
  /^(?:(?:[-*•–‣▪◦]|\d+[.)])(?:\s+|$))?(?:\[[ x]?\]\s*|[☐☑✓✔]\s*)?/i;
const ONLY_PUNCTUATION = /^[\p{P}\s]*$/u;

export const boughtThingSchema = storedShoppingListItemSchema.extend({
  timesBought: z.number(),
});
export type BoughtThing = z.infer<typeof boughtThingSchema>;

export const addShoppingThingsSchema = createShoppingListItemSchema
  .omit({ name: true })
  .extend({
    names: z
      .array(z.string().trim().pipe(shoppingListItemNameSchema))
      .min(1)
      .max(MAX_THINGS_AT_ONCE),
  });
export type AddShoppingThingsInput = z.infer<typeof addShoppingThingsSchema>;

export const thingKey = (name: string) => name.trim().toLowerCase();

export const isSameThing = (a: string, b: string) =>
  thingKey(a) === thingKey(b);

export const thingsIn = (text: string) =>
  uniqueNames(
    text
      .split(/\r?\n/)
      .map((line) => line.trim().replace(LIST_MARKER, ""))
      .filter((line) => !ONLY_PUNCTUATION.test(line)),
  );

export const thatFit = (names: readonly string[]) =>
  names
    .filter((name) => shoppingListItemNameSchema.safeParse(name).success)
    .slice(0, MAX_THINGS_AT_ONCE);

export const staplesFirst = (purchases: readonly ShoppingListItem[]) => {
  const things = new Map<string, BoughtThing>();
  for (const purchase of purchases) {
    const latest = things.get(thingKey(purchase.name)) ?? {
      ...purchase,
      timesBought: 0,
    };
    latest.timesBought += 1;
    things.set(thingKey(purchase.name), latest);
  }
  return [...things.values()].sort((a, b) => b.timesBought - a.timesBought);
};

const fit = (key: string, typed: string) => {
  if (key === typed) return 3;
  if (key.startsWith(typed)) return 2;
  return key.includes(` ${typed}`) ? 1 : 0;
};

export const boughtBefore = (
  bought: readonly BoughtThing[],
  items: readonly ShoppingListItem[],
  putBack: ReadonlySet<string>,
) => {
  const things = new Map(bought.map((thing) => [thingKey(thing.name), thing]));
  for (const { name } of items)
    if (!putBack.has(thingKey(name))) things.delete(thingKey(name));
  return [...things.values()];
};

export const matchingThings = (
  bought: readonly BoughtThing[],
  items: readonly ShoppingListItem[],
  putBack: ReadonlySet<string>,
  typed: string,
): (ShoppingListItem | BoughtThing)[] => {
  const wanted = thingKey(typed);
  return [
    ...items.filter(({ name }) => !putBack.has(thingKey(name))),
    ...boughtBefore(bought, items, putBack),
  ]
    .filter(({ name }) => thingKey(name).includes(wanted))
    .sort(
      (a, b) => fit(thingKey(b.name), wanted) - fit(thingKey(a.name), wanted),
    );
};
