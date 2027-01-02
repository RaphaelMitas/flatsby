import type { Page } from "@playwright/test";
import { expect } from "@playwright/test";

import { selectShoppingListCategory } from "./categories";
import { waitForHydration } from "./hydration";
import { refetched } from "./refetched";

export async function createShoppingList(
  page: Page,
  name = `E2E List ${Date.now()}`,
): Promise<number> {
  await page.goto("/shopping-list");
  const firstListInput = page.getByTestId("first-list-input");
  const switcher = page.getByTestId("shopping-list-switcher");
  await expect(firstListInput.or(switcher)).toBeVisible();
  const before = page.url();

  if (!(await firstListInput.isVisible())) {
    await waitForHydration(switcher);
    await switcher.click();
    await page.getByTestId("shopping-list-switcher-new").click();
    await page.waitForURL("/shopping-list/new");
  }
  await waitForHydration(firstListInput);
  await firstListInput.fill(name);
  await page.getByTestId("first-list-create").click();
  await page.waitForURL(
    (url) => url.href !== before && /\/shopping-list\/\d+$/.test(url.pathname),
  );
  await page
    .getByTestId("shopping-list-item-input")
    .waitFor({ state: "visible" });

  const match = /\/shopping-list\/(\d+)/.exec(page.url());
  if (!match) {
    throw new Error("Could not extract shopping list ID from URL");
  }
  const id = match[1] ?? "";
  return parseInt(id, 10);
}

export async function addShoppingListItem(
  page: Page,
  name: string,
  categoryId = "other",
) {
  await page.getByTestId("shopping-list-item-input").fill(name);
  await selectShoppingListCategory(page, categoryId);
  const settled = refetched(page, "getShoppingListByCategory");
  await page.getByTestId("shopping-list-add-item-button").click();
  await settled;
  await expect(getShoppingListItemLocator(page, name)).toBeVisible();
}

export const getShoppingListItemLocator = (
  page: Page,
  itemName: string | RegExp,
) => page.getByTestId(/^shopping-list-item-\d+$/).filter({ hasText: itemName });
