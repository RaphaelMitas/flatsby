import type { Page } from "@playwright/test";

import { createAuthSession, expect, test } from "../fixtures/auth";
import { fillExpenseAmount, openExpenseDetail } from "../helpers/expenses";
import { waitForHydration } from "../helpers/hydration";
import { refetched } from "../helpers/refetched";

async function openSeededDebts(page: Page, baseURL: string | undefined) {
  await createAuthSession(page, baseURL, { seed: "debts" });
  await page.goto("/expenses/debts");
  await expect(page.getByTestId("debt-summary-title")).toBeVisible();
}

function expenseDebtCard(page: Page) {
  return page.getByTestId("expense-debt-card").filter({ visible: true });
}

function directDebtRow(page: Page, name: string) {
  return page.getByTestId("direct-debt-row").filter({ hasText: name });
}

test.describe("Debt & Settlements", () => {
  test("shows the all settled up state in a fresh group", async ({
    authPage,
  }) => {
    await authPage.goto("/expenses");
    const card = expenseDebtCard(authPage);
    await expect(card).toHaveText("You're all square");
    await waitForHydration(card);
    await card.click();

    await expect(authPage.getByTestId("debt-summary-title")).toHaveText(
      "Debts",
    );
    await expect(authPage.getByTestId("debt-summary-empty")).toBeVisible();
    await expect(authPage.getByText("All settled up")).toBeVisible();
  });

  test("the expense list shows your net and opens the debts", async ({
    page,
    baseURL,
  }) => {
    await createAuthSession(page, baseURL, { seed: "debts" });
    await page.goto("/expenses");

    const card = expenseDebtCard(page);
    await expect(card).toContainText("+€30.50");
    await waitForHydration(card);
    await card.click();
    await expect(page.getByTestId("debt-summary-title")).toBeVisible();
  });

  test("shows your net and direct debts per person and currency", async ({
    page,
    baseURL,
  }) => {
    await openSeededDebts(page, baseURL);

    await expect(page.getByTestId("debt-hero")).toContainText("+€30.50");
    await expect(page.getByTestId("direct-debt-row")).toHaveCount(3);

    const max = directDebtRow(page, "Max");
    await expect(max).toContainText("€42.50");
    await expect(max).toContainText("$15.00");
    await expect(max.getByTestId("direct-debt-settle")).toHaveCount(2);
  });

  test("keeping currencies separate dismisses the conversion banner", async ({
    page,
    baseURL,
  }) => {
    await openSeededDebts(page, baseURL);

    const banner = page.getByTestId("currency-banner");
    await expect(banner).toContainText("Debts are now in");
    const keepSeparate = banner.getByTestId("currency-banner-keep-separate");
    await waitForHydration(keepSeparate);
    const saved = refetched(page, "group.getGroup");
    await keepSeparate.click();
    await expect(banner).toBeHidden();
    await saved;

    await page.reload();
    await expect(page.getByTestId("debt-summary-title")).toBeVisible();
    await expect(banner).toBeHidden();
  });

  test("settling a direct debt in full removes the row", async ({
    page,
    baseURL,
  }) => {
    await openSeededDebts(page, baseURL);

    const sophie = directDebtRow(page, "Sophie");
    const settle = sophie.getByTestId("direct-debt-settle");
    await waitForHydration(settle);
    await settle.click();

    const form = page.getByTestId("settlement-form");
    await expect(form.getByTestId("settlement-outstanding")).toContainText(
      "Sophie owes you directly",
    );
    await expect(form.getByTestId("settlement-amount-input")).toHaveValue(
      "18.00",
    );
    await form.getByTestId("settlement-record-button").click();

    await expect(form).not.toBeVisible();
    await expect(sophie).toHaveCount(0);
    await page.reload();
    await expect(directDebtRow(page, "Max")).toBeVisible();
    await expect(sophie).toHaveCount(0);
  });

  test("editing a settlement keeps it a settlement", async ({
    page,
    baseURL,
  }) => {
    await openSeededDebts(page, baseURL);
    const settle = directDebtRow(page, "Sophie").getByTestId(
      "direct-debt-settle",
    );
    await waitForHydration(settle);
    await settle.click();
    await page.getByTestId("settlement-record-button").click();
    await expect(page.getByTestId("settlement-form")).not.toBeVisible();

    await openExpenseDetail(page, "Sophie →");
    await page.getByTestId("expense-edit-button").click();
    await expect(page.getByTestId("expense-form-sentence")).toHaveText(
      "Sophie paid you €18.00 back today.",
    );
    await fillExpenseAmount(page, "10");
    await page.getByTestId("expense-form-submit").click();
    await expect(page.getByText("Expense updated successfully")).toBeVisible();

    await openExpenseDetail(page, "Sophie →");
    await page.goto("/expenses/debts");
    await expect(directDebtRow(page, "Sophie")).toContainText("€8.00");
  });

  test("paying Lena links to her PayPal with the amount", async ({
    page,
    baseURL,
  }) => {
    await openSeededDebts(page, baseURL);

    const settle = page.getByRole("button", {
      name: "Settle up EUR with Lena",
    });
    await waitForHydration(settle);
    await settle.click();

    const form = page.getByTestId("settlement-form");
    await expect(
      form.getByTestId("settle-pay-card").getByTestId("settle-paypal-button"),
    ).toHaveAttribute("href", "https://paypal.me/lenaschneider/30.00EUR");
    await expect(form.getByTestId("settlement-record-button")).toHaveText(
      "Mark as paid",
    );
  });

  test("Sophie paying you asks you to add your PayPal", async ({
    page,
    baseURL,
  }) => {
    await openSeededDebts(page, baseURL);

    const settle = page.getByRole("button", {
      name: "Settle up EUR with Sophie",
    });
    await waitForHydration(settle);
    await settle.click();

    await expect(
      page.getByTestId("settlement-form").getByTestId("settle-pay-no-details"),
    ).toContainText("You haven't added a PayPal.me link.");
  });

  test("recording Max paying Lena offers her link, not a PayPal button", async ({
    page,
    baseURL,
  }) => {
    await openSeededDebts(page, baseURL);

    const record = page.getByTestId("debt-others-record").first();
    await waitForHydration(record);
    await record.click();

    const card = page
      .getByTestId("settlement-form")
      .getByTestId("settle-pay-card");
    await expect(card).toContainText("Lena's PayPal");
    await expect(card.getByRole("button", { name: "Copy" })).toBeVisible();
    await expect(card.getByTestId("settle-paypal-button")).toHaveCount(0);
  });

  test("shows the debts between others, actual and simplified", async ({
    page,
    baseURL,
  }) => {
    await openSeededDebts(page, baseURL);

    const others = page.getByTestId("debt-others-row");
    await expect(others).toHaveCount(3);
    await expect(others.nth(0)).toContainText(/Max.*Lena.*€25\.00/);
    await expect(others.nth(1)).toContainText(/Sophie.*Max.*€12\.00/);
    await expect(others.nth(2)).toContainText(/Sophie.*Lena.*€8\.00/);

    const simplified = page.getByTestId("debt-mode-simplified");
    await waitForHydration(simplified);
    await simplified.click();

    await expect(others).toHaveCount(2);
    await expect(others.nth(0)).toContainText(/Max.*Lena.*€55\.50/);
    await expect(others.nth(1)).toContainText(/Sophie.*Lena.*€7\.50/);

    const mine = page.getByTestId("direct-debt-row");
    await expect(mine).toHaveCount(2);
    await expect(mine.nth(0)).toContainText(/Sophie.*pays you.*€30\.50/);
    await expect(mine.nth(1)).toContainText(/Max.*you pay.*\$15\.00/);
  });
});
