import type { Page } from "@playwright/test";

import { expect, test } from "../fixtures/auth";
import { createTestExpense } from "../helpers/expenses";
import { waitForHydration } from "../helpers/hydration";
import { onePixelPng } from "../helpers/images";
import { refetched } from "../helpers/refetched";

test.describe("Account Management", () => {
  test("access account deletion settings", async ({ authPage }) => {
    await authPage.goto("/user-settings");

    await expect(authPage.getByTestId("account-settings-title")).toBeVisible();
    await expect(
      authPage.getByTestId("delete-user-confirm-button"),
    ).toBeVisible();
    await expect(
      authPage.getByText("This action cannot be undone.", { exact: true }),
    ).toBeVisible();
    await expect(
      authPage.getByTestId("delete-user-danger-zone-title"),
    ).toBeVisible();
  });

  test("usage analytics switch persists", async ({ authPage }) => {
    await authPage.goto("/user-settings");

    const usage = authPage.getByTestId("usage-analytics-switch");
    await expect(usage).toBeChecked();

    const saved = authPage.waitForResponse(
      (response) =>
        /user\.getCurrentUser\b/.test(response.url()) &&
        response.request().method() === "GET",
    );
    await usage.click();
    await expect(usage).not.toBeChecked();
    await saved;

    await authPage.reload();
    await expect(
      authPage.getByTestId("usage-analytics-switch"),
    ).not.toBeChecked();
  });

  test("a picked palette recolors the app and survives leaving the page", async ({
    authPage,
  }) => {
    await authPage.goto("/user-settings");
    const background = () =>
      authPage.evaluate(() =>
        getComputedStyle(document.documentElement).getPropertyValue(
          "--background",
        ),
      );
    const defaultBackground = await background();

    const sand = authPage.getByTestId("palette-sand");
    await waitForHydration(sand);
    const saved = authPage.waitForResponse(
      (response) =>
        response.request().method() === "POST" &&
        response.url().endsWith("/user-settings"),
    );
    await sand.click();
    await expect.poll(background).not.toBe(defaultBackground);
    await saved;
    const sandBackground = await background();

    await authPage.getByRole("link", { name: "Calendar" }).click();
    await authPage.waitForURL(/\/calendar/);
    await expect.poll(background).toBe(sandBackground);
    await authPage.goBack();
    await expect(
      authPage.getByTestId("palette-sand").getByRole("radio"),
    ).toBeChecked();

    await authPage.reload();
    await expect.poll(background).toBe(sandBackground);
  });

  test("sets and removes a profile photo", async ({ authPage }) => {
    await authPage.goto("/user-settings");
    const photo = authPage.getByTestId("profile-photo");
    const input = authPage.getByTestId("profile-photo-input");
    await waitForHydration(input);

    const saved = refetched(authPage, "user.getCurrentUser");
    await input.setInputFiles(onePixelPng("me.png"));
    await expect(photo.getByRole("img")).toBeVisible();
    await saved;

    await authPage.reload();
    await expect(photo.getByRole("img")).toHaveAttribute(
      "src",
      /^data:image\/jpeg;base64,/,
    );

    const remove = authPage.getByTestId("profile-photo-remove");
    await waitForHydration(remove);
    const removed = refetched(authPage, "user.getCurrentUser");
    await remove.click();
    await expect(photo.getByRole("img")).toBeHidden();
    await expect(photo).toHaveText("E2");
    await expect(remove).toBeHidden();
    await removed;

    await authPage.reload();
    await expect(photo).toHaveText("E2");
    await expect(photo.getByRole("img")).toBeHidden();
  });

  test("two-step email confirmation", async ({ authPage, testUser }) => {
    await authPage.goto("/user-settings");

    const deleteUserButton = authPage.getByTestId("delete-user-confirm-button");
    await expect(deleteUserButton).toBeVisible();

    await deleteUserButton.click();

    const deleteInput = authPage.getByTestId("delete-user-email-input");
    await expect(deleteInput).toBeVisible();
    await expect(
      authPage.getByTestId("delete-user-cancel-button"),
    ).toBeVisible();

    await expect(deleteUserButton).toBeDisabled();

    await deleteInput.fill("wrong-email@test.com");
    await expect(deleteUserButton).toBeDisabled();

    await deleteInput.fill(testUser.email);
    await expect(deleteUserButton).toBeEnabled();
  });

  test("delete account signs out and redirects", async ({
    authPage,
    testUser,
  }) => {
    await deleteAccount(authPage, testUser.email);
  });

  test("saves a PayPal.me name and deletes it with the account", async ({
    authPage,
    testUser,
  }) => {
    await authPage.goto("/user-settings");

    const card = authPage.getByTestId("payment-details-card");
    const paypal = card.getByTestId("payment-paypal-input");
    await waitForHydration(paypal);
    await paypal.fill("example.com/testholder");
    await card.getByTestId("payment-save-button").click();
    await expect(card).toContainText("Enter your PayPal.me name");

    await paypal.fill("https://paypal.me/testholder");
    await card.getByTestId("payment-save-button").click();
    await expect(authPage.getByText("PayPal.me name saved.")).toBeVisible();
    await expect(paypal).toHaveValue("testholder");

    await authPage.reload();
    await expect(paypal).toHaveValue("testholder");

    await deleteAccount(authPage, testUser.email);
  });

  test("delete account whose only group has expenses", async ({
    authPage,
    testUser,
  }) => {
    await createTestExpense(authPage);
    await deleteAccount(authPage, testUser.email);
  });
});

async function deleteAccount(authPage: Page, email: string) {
  await authPage.goto("/user-settings");

  const deleteUserButton = authPage.getByTestId("delete-user-confirm-button");
  await deleteUserButton.click();

  const deleteInput = authPage.getByTestId("delete-user-email-input");
  await deleteInput.fill(email);

  await authPage.getByTestId("delete-user-confirm-button").click();

  await authPage.waitForURL(
    (url) => {
      const { pathname } = new URL(url);
      return pathname === "/" || pathname.startsWith("/auth/login");
    },
    { timeout: 30000 },
  );

  const { pathname } = new URL(authPage.url());
  expect(pathname === "/" || pathname.startsWith("/auth/login")).toBe(true);
  await expect(authPage).not.toHaveURL(/user-settings/);
}
