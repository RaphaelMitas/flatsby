import type { Page } from "@playwright/test";

import { createAuthSession, expect, test } from "../fixtures/auth";
import { directDebtRow } from "../helpers/expenses";
import { waitForHydration } from "../helpers/hydration";
import { refetched } from "../helpers/refetched";

test.beforeEach(async ({ page, baseURL }) => {
  await createAuthSession(page, baseURL, { seed: "debts" });
  await page.goto("/expenses/debts");
});

const sophie = (page: Page) => directDebtRow(page, "Sophie");
const form = (page: Page) => page.getByTestId("settlement-form");
const record = (page: Page) => page.getByTestId("settlement-record-button");

async function openSettlement(page: Page, open: string, amount = open) {
  const settle = sophie(page).getByTestId("direct-debt-settle");
  await waitForHydration(settle);
  await settle.click();
  const input = page.getByTestId("settlement-amount-input");
  await expect(input).toHaveValue(open);
  await input.fill(amount);
}

async function expectRefused(page: Page, amount: string) {
  await expect(
    page.locator("[data-sonner-toast]").filter({ hasText: "Already recorded" }),
  ).toContainText(`You just recorded €${amount}.`);
  await expect(form(page)).toBeHidden();
}

async function holdPayments(page: Page) {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/expense.createExpense**", async (route) => {
    await held;
    await route.continue();
  });
  return release;
}

test("the same part payment from two places is booked once", async ({
  page,
  context,
}) => {
  const elsewhere = await context.newPage();
  await elsewhere.goto("/expenses/debts");
  await openSettlement(elsewhere, "18", "10");
  await openSettlement(page, "18", "10");
  await record(page).click();
  await expect(form(page)).toBeHidden();

  const box = await record(elsewhere).boundingBox();
  if (!box) throw new Error("The record button is not visible");
  const at = [box.x + box.width / 2, box.y + box.height / 2] as const;
  await elsewhere.mouse.click(...at);
  await elsewhere.waitForTimeout(200);
  await elsewhere.mouse.click(...at);
  await expectRefused(elsewhere, "10.00");
  await expect(sophie(elsewhere)).toContainText("€8.00");
});

test("a double click records once and says nothing about a failure", async ({
  page,
}) => {
  await openSettlement(page, "18", "10");
  let requests = 0;
  page.on("request", (request) => {
    if (request.url().includes("expense.createExpense")) requests++;
  });
  await record(page).dblclick();
  await expect(form(page)).toBeHidden();
  await expect(sophie(page)).toContainText("€8.00");
  await expect(page.locator("[data-sonner-toast]")).toHaveText(
    "Marked as paid",
  );
  expect(requests).toBe(1);
});

test("requests at the same moment are booked once", async ({ page }) => {
  await openSettlement(page, "18", "3");
  const requests: { url: string; body: string }[] = [];
  await page.route("**/expense.createExpense**", async (route) => {
    const request = route.request();
    requests.push({ url: request.url(), body: request.postData() ?? "" });
    await route.abort();
  });
  await record(page).click();
  await expect.poll(() => requests.length).toBe(1);

  const [request] = requests;
  const bodies = await Promise.all(
    Array.from({ length: 6 }, async () => {
      const response = await page.request.post(request?.url ?? "", {
        data: request?.body,
        headers: { "content-type": "application/json" },
      });
      return response.text();
    }),
  );
  expect(bodies.filter((body) => body.includes('"success":true'))).toHaveLength(
    1,
  );
});

test("a second try after a lost answer is refused", async ({ page }) => {
  await openSettlement(page, "18", "10");
  await page.route("**/expense.createExpense**", async (route) => {
    await route.fetch();
    await route.abort();
  });
  await record(page).click();
  await expect(form(page).getByRole("alert")).toBeVisible();
  await page.unroute("**/expense.createExpense**");
  await record(page).click();
  await expectRefused(page, "10.00");
  await expect(sophie(page)).toContainText("€8.00");
});

test("the rest can be paid right after a part payment", async ({ page }) => {
  await openSettlement(page, "18", "10");
  await page.route("**/expense.getDebtSummary**", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 3000));
    await route.continue();
  });
  await record(page).click();
  await expect(form(page)).toBeHidden();
  await openSettlement(page, "8");
  await record(page).click();
  await expect(form(page)).toBeHidden();
  await expect(sophie(page)).toHaveCount(0);
  await expect(page.getByText("Already recorded")).toHaveCount(0);
});

test("a payment that was already counted when you picked the two is no reason to refuse", async ({
  page,
  context,
}) => {
  await page.clock.install();
  await page.goto("/expenses/debts");
  const another = page.getByTestId("record-payment-button");
  await waitForHydration(another);
  await another.click();
  await expect(form(page)).toBeVisible();

  const elsewhere = await context.newPage();
  await elsewhere.goto("/expenses/debts");
  await openSettlement(elsewhere, "18", "10");
  await record(elsewhere).click();
  await expect(form(elsewhere)).toBeHidden();

  await page.clock.fastForward(31_000);
  const counted = refetched(page, "expense.getDebtSummary");
  await page.evaluate(() =>
    document.dispatchEvent(new Event("visibilitychange", { bubbles: true })),
  );
  await counted;
  await expect(sophie(page)).toContainText("€8.00");
  await page.getByTestId("settlement-from-select").click();
  await page.getByRole("option", { name: "Sophie" }).click();
  await page.getByTestId("settlement-to-select").click();
  await page.getByRole("option", { name: "You" }).click();
  await expect(page.getByTestId("settlement-outstanding")).toContainText(
    "€8.00",
  );
  await page.getByTestId("settlement-amount-input").fill("8");
  await record(page).click();
  await expect(form(page)).toBeHidden();
  await expect(sophie(page)).toHaveCount(0);
});

test("nothing can be settled while a payment is still saving", async ({
  page,
}) => {
  await page.goto("/expenses");
  const card = page.getByTestId("expense-debt-card").filter({ visible: true });
  await waitForHydration(card);
  await card.click();
  await openSettlement(page, "18", "10");
  const release = await holdPayments(page);
  await record(page).click();
  await expect(record(page)).toBeDisabled();
  await page.goBack();
  await expect(page).toHaveURL(/\/expenses$/);
  await page.goForward();

  await expect(sophie(page)).toContainText("€8.00");
  const settle = sophie(page).getByTestId("direct-debt-settle");
  await expect(settle).toBeDisabled();
  await expect(page.getByTestId("record-payment-button")).toBeDisabled();
  release();
  await expect(settle).toBeEnabled();
});
