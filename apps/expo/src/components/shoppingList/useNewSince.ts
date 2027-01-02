import { useEffect, useEffectEvent } from "react";
import { AppState } from "react-native";
import { useIsFocused } from "expo-router";
import { z } from "zod/v4";

import {
  lastLookSchema,
  newItemsSince,
} from "@flatsby/validators/shopping-order";

import { storedChoice } from "~/utils/stored-choice";

const savedLooksSchema = z
  .string()
  .transform((saved): unknown => JSON.parse(saved))
  .pipe(z.record(z.string(), lastLookSchema));

const savedLooks = storedChoice(
  "shopping-list-looks",
  (saved) => saved ?? "{}",
);

export function useNewSince(shoppingListId: number, openedAt: Date) {
  const saved = savedLooks.useValue();
  const looks = saved === null ? undefined : savedLooksSchema.parse(saved);
  const newSince = newItemsSince(looks?.[shoppingListId], openedAt);
  const isFocused = useIsFocused();

  const leave = useEffectEvent(() => {
    if (!looks) return;
    savedLooks.save(
      JSON.stringify({
        ...looks,
        [shoppingListId]: { leftAt: new Date(), newSince },
      }),
    );
  });

  useEffect(() => {
    if (!isFocused) return;
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "background") leave();
    });
    return () => {
      subscription.remove();
      leave();
    };
  }, [isFocused]);

  return newSince;
}
