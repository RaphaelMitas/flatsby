import { createAuthSession, expect, test } from "../fixtures/auth";
import { openExpenseForm } from "../helpers/expenses";
import { waitForHydration } from "../helpers/hydration";
import {
  addShoppingListItem,
  createShoppingList,
} from "../helpers/shopping-list";

test("home says what is on, what is missing and how the month is going", async ({
  page,
  baseURL,
}) => {
  await createAuthSession(page, baseURL, {
    seed: "store",
    email: "alex-home@flatsby.test",
  });
  await page.goto("/home");

  const today = page.getByTestId("home-today");
  await expect(today).toHaveText(/^Your turn today:\s+Take out bins\. /);
  await waitForHydration(today);
  await today.click();
  await page
    .getByTestId("calendar-agenda-today")
    .getByTestId(/^calendar-entry-\d+$/)
    .filter({ hasText: "Take out bins" })
    .getByTestId("calendar-entry-toggle")
    .click();
  await page.locator('a[href="/home"]:visible').first().click();
  await expect(today).not.toContainText("Take out bins");

  const month = page.getByTestId("home-month");
  const spent = /€[\d,.]+\d/.exec(await month.innerText())?.[0] ?? "";
  await month.click();
  await expect(page.getByTestId("statistics-share")).toHaveText(spent);
  await page.goBack();

  const missing = page.getByTestId("home-missing");
  await expect(missing).toHaveText(/^You need .*Apples\.\s$/);
  await waitForHydration(missing);
  await missing.click();
  await page.waitForURL(/\/shopping-list\/\d+$/);

  await page
    .getByTestId(/^shopping-list-item-\d+$/)
    .filter({ hasText: "Oat Milk" })
    .getByRole("checkbox")
    .click();
  await page.locator('a[href="/home"]:visible').first().click();
  await expect(missing).toHaveText(
    /^You need\s+Paper Towels,\s+Sourdough Bread and\s+Apples\.\s$/,
  );
});

test("a home that bought everything isn't taken for a new one", async ({
  authPage,
}) => {
  await createShoppingList(authPage);
  await addShoppingListItem(authPage, "Milk", "dairy", { waitForCommit: true });
  await authPage
    .getByTestId(/^shopping-list-item-\d+$/)
    .getByRole("checkbox")
    .click();
  await authPage.goto("/home");
  await expect(authPage.getByTestId("home-missing")).toHaveText(
    /^Nothing is missing\./,
  );
});

test("the month counts an expense that was still saving when home opened", async ({
  authPage,
}) => {
  const holdAnswer = (procedure: RegExp, ms: number) =>
    authPage.route(procedure, async (route) => {
      const response = await route.fetch();
      await new Promise((done) => setTimeout(done, ms));
      await route.fulfill({ response });
    });
  await authPage.goto("/expenses");
  await openExpenseForm(authPage, {
    amount: "25.00",
    description: "Dinner",
    categoryId: "restaurant",
  });
  await authPage.route(/expense\.createExpense/, async (route) => {
    await new Promise((done) => setTimeout(done, 1000));
    await route.continue();
  });
  await holdAnswer(/stats\.getHomePace/, 1500);
  await authPage.getByTestId("expense-form-submit").click();
  await authPage.locator('a[href="/home"]:visible').first().click();

  await expect(authPage.getByTestId("home-month")).toContainText("€25.00");
});
