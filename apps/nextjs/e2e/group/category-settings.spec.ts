import type { Page } from "@playwright/test";

import { expect, test } from "../fixtures/auth";
import { openExpenseForm } from "../helpers/expenses";
import { waitForHydration } from "../helpers/hydration";
import { refetched } from "../helpers/refetched";
import {
  addShoppingListItem,
  createShoppingList,
  getShoppingListItemLocator,
} from "../helpers/shopping-list";

async function openCategorySettings(page: Page, kind: "shopping" | "expense") {
  await page.goto("/group/settings");
  const settingsRow = page.getByTestId("category-settings-row");
  await waitForHydration(settingsRow);
  await settingsRow.click();
  await page.waitForURL("/group/settings/categories");
  const kindTab = page.getByTestId(`category-kind-${kind}`);
  await waitForHydration(kindTab);
  await kindTab.click();
  await expect(kindTab).toHaveAttribute("data-state", "active");
}

async function saveCategory(page: Page) {
  const saved = refetched(page, "category.list");
  await page.getByTestId("category-save").click();
  await saved;
}

async function addCategory(
  page: Page,
  look: { name: string; icon: string; color: string },
): Promise<string> {
  await page.getByTestId("category-add").click();
  await page.getByTestId("category-name-input").fill(look.name);
  await page.getByTestId(`category-icon-${look.icon}`).click();
  await page.getByTestId(`category-color-${look.color}`).click();
  await saveCategory(page);

  const row = page
    .getByTestId(/^category-row-custom-[0-9a-f]{8}$/)
    .filter({ hasText: look.name });
  await expect(row).toBeVisible();
  const testId = await row.getAttribute("data-testid");
  const key = testId?.replace("category-row-", "");
  if (!key) {
    throw new Error(`No row for category "${look.name}"`);
  }
  return key;
}

test.describe("Category Settings", () => {
  test("a custom shopping category files items and, once hidden, leaves the picker but not the items", async ({
    authPage,
  }) => {
    const categoryName = `Pets ${Date.now() % 100000}`;
    await openCategorySettings(authPage, "shopping");
    const key = await addCategory(authPage, {
      name: categoryName,
      icon: "cookie",
      color: "teal",
    });

    const listId = await createShoppingList(authPage);
    const itemName = `Dog food ${Date.now()}`;
    await addShoppingListItem(authPage, itemName, key, {
      waitForCommit: true,
    });
    const item = await getShoppingListItemLocator(authPage, itemName);
    await expect(item).toContainText(categoryName);

    await openCategorySettings(authPage, "shopping");
    const saves: string[] = [];
    authPage.on("request", (request) => {
      if (request.url().includes("category.save")) saves.push(request.url());
    });
    await authPage.getByTestId(`category-row-${key}`).click();
    await authPage.getByTestId("category-save").click();
    await expect(authPage.getByTestId("category-save")).toBeHidden();
    expect(saves).toEqual([]);

    await authPage.getByTestId(`category-row-${key}`).click();
    await authPage.getByTestId("category-hidden-switch").click();
    await saveCategory(authPage);
    await expect(
      authPage.getByRole("heading", { name: "Hidden" }),
    ).toBeVisible();

    await authPage.goto(`/shopping-list/${listId}`);
    await expect(authPage.getByText(itemName, { exact: true })).toBeVisible();
    const hiddenItem = await getShoppingListItemLocator(authPage, itemName);
    await expect(hiddenItem).toContainText(categoryName);

    const trigger = authPage.getByTestId("category-selector-trigger");
    await waitForHydration(trigger);
    await trigger.click();
    await expect(
      authPage.getByTestId("category-selector-option-other"),
    ).toBeVisible();
    await expect(
      authPage.getByTestId(`category-selector-option-${key}`),
    ).toHaveCount(0);
    await authPage.keyboard.press("Escape");
    await expect(
      authPage.getByTestId("category-selector-option-other"),
    ).toBeHidden();
  });

  test("a custom expense category can be picked for an expense", async ({
    authPage,
  }) => {
    const categoryName = `Bouldering ${Date.now() % 100000}`;
    await openCategorySettings(authPage, "expense");
    const key = await addCategory(authPage, {
      name: categoryName,
      icon: "cookie",
      color: "indigo",
    });

    await authPage.goto("/expenses");
    const description = `Climbing ${Date.now()}`;
    await openExpenseForm(authPage, {
      amount: "12.00",
      description,
      categoryId: key,
    });
    await expect(authPage.getByTestId("expense-form-category")).toContainText(
      categoryName,
    );
    await authPage.getByTestId("expense-form-submit").click();

    const card = authPage
      .getByTestId(/^expense-card-\d+$/)
      .filter({ hasText: description })
      .first();
    await expect(card).toContainText(categoryName);
  });

  test("renamed and custom subcategories show in the expense picker with their descriptions", async ({
    authPage,
  }) => {
    const suffix = Date.now() % 100000;
    const renamed = { name: `Espresso ${suffix}`, description: "Beans too" };
    const added = { name: `Bakery ${suffix}`, description: "Bread rolls" };
    await openCategorySettings(authPage, "expense");

    const group = authPage.getByTestId("category-row-food-drinks");
    await group.click();
    await expect(group).toHaveAttribute("aria-expanded", "true");

    const coffee = authPage.getByTestId("subcategory-row-coffee");
    await coffee.click();
    await authPage.getByTestId("category-name-input").fill(renamed.name);
    await authPage
      .getByTestId("category-description-input")
      .fill(renamed.description);
    await saveCategory(authPage);
    await expect(coffee).toContainText(renamed.name);

    await authPage.getByTestId("subcategory-add-food-drinks").click();
    await authPage.getByTestId("category-name-input").fill(added.name);
    await authPage
      .getByTestId("category-description-input")
      .fill(added.description);
    await saveCategory(authPage);
    const addedRow = authPage
      .getByTestId(/^subcategory-row-custom-[0-9a-f]{8}$/)
      .filter({ hasText: added.name });
    await expect(addedRow).toBeVisible();
    const addedKey = (await addedRow.getAttribute("data-testid"))?.replace(
      "subcategory-row-",
      "",
    );
    if (!addedKey) {
      throw new Error(`No row for subcategory "${added.name}"`);
    }

    await authPage.goto("/expenses");
    const addButton = authPage
      .getByTestId("expense-add-button")
      .filter({ visible: true });
    await waitForHydration(addButton);
    await addButton.click();
    await authPage.getByTestId("expense-form-category").click();

    const coffeeOption = authPage.getByTestId("expense-category-option-coffee");
    await expect(coffeeOption).toContainText(renamed.name);
    await expect(coffeeOption).toContainText(renamed.description);
    const addedOption = authPage.getByTestId(
      `expense-category-option-${addedKey}`,
    );
    await expect(addedOption).toContainText(added.name);
    await expect(addedOption).toContainText(added.description);
  });
});
