import type { Page } from "@playwright/test";

import { expect, test } from "../fixtures/auth";
import {
  closeSplitView,
  createTestExpense,
  fillExpenseAmount,
  openExpenseDetail,
  openExpenseEdit,
  openExpenseForm,
  openSplitView,
} from "../helpers/expenses";
import { addPlaceholder } from "../helpers/group";
import { waitForHydration } from "../helpers/hydration";

test("the sentence says what is saved, and a name brings its split back", async ({
  authPage,
}) => {
  await addPlaceholder(authPage, "Anna");
  await authPage.goto("/expenses");
  const addButton = authPage
    .getByTestId("expense-add-button")
    .filter({ visible: true });
  await waitForHydration(addButton);
  await addButton.click();
  await expect(authPage.getByTestId("expense-form-amount")).toBeFocused();
  await authPage.getByTestId("expense-form-split").click();
  await authPage.getByTestId("expense-form-amount-first").click();
  await expect(authPage.getByTestId("expense-form-amount")).toBeFocused();
  await authPage.keyboard.type("74");
  await authPage.keyboard.press("Enter");
  await authPage.keyboard.type("Power");

  const sentence = authPage.getByTestId("expense-form-sentence");
  const owed = authPage.getByTestId("expense-form-owed");
  await expect(sentence).toHaveText("You paid today, for both of you.");
  await expect(owed).toHaveText("Of that, Anna owes you €37.00.");

  await authPage.getByTestId("expense-form-split").click();
  await authPage.getByRole("checkbox").first().click();
  await expect(sentence).toHaveText("You paid today, only for Anna.");
  await authPage.getByRole("checkbox").first().click();

  await authPage.getByTestId("expense-form-paid-by").click();
  await authPage
    .getByTestId("expense-form-choices")
    .getByRole("button", { name: "Anna" })
    .click();
  await expect(owed).toHaveText("Of that, you owe Anna €37.00.");
  await expect(authPage.getByTestId("expense-form-paid-by")).toBeFocused();

  const ownPart = authPage.getByTestId(/^split-member-(amount|shares)-\d+$/);
  await openSplitView(authPage);
  await expect(authPage.getByTestId("split-method-percentage")).toHaveAttribute(
    "data-state",
    "active",
  );
  await expect(ownPart.first()).toBeFocused();
  await authPage.getByTestId("split-back").click();
  await expect(sentence).toHaveText("Anna paid today, for both of you.");
  await expect(authPage.getByTestId("expense-form-submit")).toBeEnabled();

  await openSplitView(authPage);
  await authPage.getByTestId("split-method-shares").click();
  await authPage
    .getByTestId(/^split-member-shares-increment-/)
    .first()
    .click();
  await closeSplitView(authPage);
  await expect(sentence).toContainText("split 2 to 1");
  await openSplitView(authPage);
  await authPage.getByTestId("split-method-equal").click();
  await closeSplitView(authPage);
  await openSplitView(authPage);
  await expect(authPage.getByTestId("split-method-shares")).toHaveAttribute(
    "data-state",
    "active",
  );
  await expect(ownPart.first()).toBeFocused();
  await authPage
    .getByTestId(/^split-member-shares-increment-/)
    .first()
    .click();
  await closeSplitView(authPage);
  await authPage.getByTestId("expense-form-description").press("Enter");
  await expect(
    authPage.getByText("Expense created successfully"),
  ).toBeVisible();

  await authPage.goto("/expenses");
  await waitForHydration(addButton);
  await addButton.click();
  await expect(authPage.getByTestId("expense-form-amount")).toBeFocused();
  await authPage.keyboard.type("30");
  await authPage
    .getByTestId("expense-form-names")
    .getByRole("button", { name: "Power 2 to 1" })
    .click();
  await expect(sentence).toHaveText(
    "You paid today, for both of you, split 2 to 1.",
  );
  await expect(owed).toHaveText("Of that, Anna owes you €10.00.");
  await expect(authPage.getByTestId("expense-form-amount")).toHaveValue(
    "30.00",
  );

  const name = authPage.getByTestId("expense-form-description");
  await name.fill("Power January");
  await expect(sentence).toContainText("split 2 to 1");
  await name.fill("");
  await name.fill("Powerbank");
  await expect(sentence).toHaveText("You paid today, for both of you.");

  await authPage.reload();
  await waitForHydration(name.filter({ visible: true }));
  await fillExpenseAmount(authPage, "30");
  await name.fill("power February 2027");
  await expect(sentence).toHaveText("You paid today, for both of you.");
  await authPage.getByRole("button", { name: "Split 2 to 1 again" }).click();
  await expect(sentence).toContainText("split 2 to 1");
  await expect(name).toHaveValue("power February 2027");

  await openSplitView(authPage);
  await authPage.getByTestId("split-method-equal").click();
  await closeSplitView(authPage);
  await expect(sentence).toHaveText("You paid today, for both of you.");
  await expect(authPage.getByTestId("expense-form-names")).toBeHidden();
});

test("two people edit the same expense and nobody's change is lost", async ({
  authPage,
}) => {
  await addPlaceholder(authPage, "Anna");
  const { description: unrelated } = await createTestExpense(authPage);
  await authPage.goto("/expenses");
  await openExpenseForm(authPage, {
    amount: "20",
    description: "Mixed receipt",
    categoryId: "groceries",
  });
  await authPage.getByTestId("expense-form-submit").click();
  await expect(
    authPage.getByText("Expense created successfully"),
  ).toBeVisible();
  await openExpenseDetail(authPage, "Mixed receipt");
  await openExpenseEdit(authPage);
  const name = authPage.getByTestId("expense-form-description");

  const other = await authPage.context().newPage();
  const openInOther = async () => {
    await other.goto(authPage.url());
    await waitForHydration(
      other.getByTestId("expense-form-split").filter({ visible: true }),
    );
  };
  const saved = (page: Page) =>
    expect(page.getByText("Expense updated successfully")).toBeVisible();

  await openInOther();
  await openSplitView(other);
  await other.getByTestId("split-method-equal").click();
  await other.getByLabel("Only Anna").fill("4");
  await closeSplitView(other);
  await other.getByTestId("expense-form-submit").click();
  await saved(other);

  await authPage.getByTestId("expense-form-description").fill("Edeka");
  await fillExpenseAmount(authPage, "24");
  await authPage.getByTestId("expense-form-submit").click();
  const reload = authPage.getByTestId("expense-form-reload");
  await expect(reload).toBeVisible();
  await expect(authPage.getByText("Failed to update expense")).toHaveCount(0);
  await authPage.route(/expense\.getExpense/, (route) => route.abort());
  await reload.click();
  await expect(reload).toBeDisabled();
  await expect(authPage.getByText("Failed to load expense data")).toBeVisible();
  await expect(authPage.getByTestId("expense-form-amount")).toHaveValue(
    "24.00",
  );
  await authPage.unroute(/expense\.getExpense/);
  await reload.click();
  await expect(authPage.getByTestId("expense-form-sentence")).toContainText(
    "€4.00 of it only for Anna",
  );
  await expect(authPage.getByTestId("expense-form-amount")).toHaveValue(
    "20.00",
  );
  await expect(name).toHaveValue("Edeka");

  await openExpenseDetail(authPage, unrelated);
  await openExpenseEdit(authPage);
  await expect(name).toHaveValue(unrelated);
  await openExpenseDetail(authPage, "Mixed receipt");
  await openExpenseEdit(authPage);
  await expect(name).toHaveValue("Mixed receipt");
  await name.fill("Edeka");

  await openInOther();
  await fillExpenseAmount(other, "30");
  await other.getByTestId("expense-form-submit").click();
  await saved(other);

  await authPage.getByTestId("expense-form-submit").click();
  await saved(authPage);
  const card = authPage
    .getByTestId(/^expense-card-\d+$/)
    .filter({ hasText: "Edeka" });
  await expect(card).toContainText("€30.00");

  await openExpenseDetail(authPage, "Edeka");
  await openExpenseEdit(authPage);
  await openInOther();
  await fillExpenseAmount(other, "40");
  await other.getByTestId("expense-form-submit").click();
  await saved(other);
  await fillExpenseAmount(authPage, "24");
  await authPage.getByTestId("expense-form-submit").click();
  await expect(reload).toBeVisible();
  await expect(card).toContainText("€40.00");
  await openExpenseDetail(authPage, unrelated);
  await openExpenseDetail(authPage, "Edeka");
  await expect(authPage.getByTestId("expense-split-details")).toContainText(
    "€18.00",
  );
});

test("an expense shared with someone who moved out can still be corrected", async ({
  authPage,
}) => {
  await addPlaceholder(authPage, "Anna");
  await authPage.goto("/expenses");
  await openExpenseForm(authPage, {
    amount: "10",
    description: "Old receipt",
    categoryId: "groceries",
  });
  await openSplitView(authPage);
  await authPage.getByTestId("split-method-custom").click();
  await authPage
    .getByTestId(/^split-member-amount-/)
    .first()
    .fill("6");
  await authPage.getByTestId("split-rest").click();
  await closeSplitView(authPage);
  await authPage.getByTestId("expense-form-submit").click();
  await expect(
    authPage.getByText("Expense created successfully"),
  ).toBeVisible();

  await authPage.goto("/group/settings");
  const anna = authPage.getByTestId("placeholder-row-Anna");
  await waitForHydration(anna.getByRole("button"));
  await anna.getByRole("button").click();
  await authPage.getByRole("button", { name: "Remove" }).click();
  await expect(anna).toHaveCount(0);

  await openExpenseDetail(authPage, "Old receipt");
  await openExpenseEdit(authPage);
  await expect(authPage.getByTestId("expense-form-owed")).toHaveText(
    "Of that, Anna owes you €4.00.",
  );
  await fillExpenseAmount(authPage, "12");
  await openSplitView(authPage);
  await authPage.getByTestId("split-rest").click();
  await closeSplitView(authPage);
  await authPage.getByTestId("expense-form-submit").click();
  await expect(
    authPage.getByText("Expense updated successfully"),
  ).toBeVisible();
});

test("saving an expense somebody deleted says so and keeps the form", async ({
  authPage,
}) => {
  const { description } = await createTestExpense(authPage);
  await openExpenseDetail(authPage, description);
  await openExpenseEdit(authPage);
  const name = authPage.getByTestId("expense-form-description");
  await name.fill("Typed by me");

  const other = await authPage.context().newPage();
  await other.goto("/expenses");
  await openExpenseDetail(other, description);
  await other.getByTestId("expense-delete-button").click();
  await other.getByTestId("expense-delete-confirm-button").click();
  await expect(other.getByText("Expense deleted successfully")).toBeVisible();

  await authPage.getByTestId("expense-form-submit").click();
  await expect(authPage.getByText("Failed to update expense")).toBeVisible();
  await expect(name).toHaveValue("Typed by me");
});
