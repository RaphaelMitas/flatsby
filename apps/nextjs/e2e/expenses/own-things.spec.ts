import { expect, test } from "../fixtures/auth";
import {
  closeSplitView,
  fillExpenseAmount,
  openExpenseDetail,
  openExpenseEdit,
  openExpenseForm,
  openSplitView,
} from "../helpers/expenses";
import { addPlaceholder } from "../helpers/group";

test("own things come off first and are still there on reopening", async ({
  authPage,
}) => {
  await addPlaceholder(authPage, "Anna");
  await authPage.goto("/expenses");
  await openExpenseForm(authPage, {
    amount: "20+5.49",
    description: "Mixed receipt",
    categoryId: "groceries",
  });
  await expect(authPage.getByTestId("expense-form-amount")).toHaveValue(
    "25.49",
  );

  await authPage.getByTestId("expense-form-split").click();
  await authPage.getByTestId("expense-form-own-things").click();
  await expect(authPage.getByPlaceholder("Only you")).toBeFocused();
  const rows = authPage.getByTestId("split-details-card");
  const annaOwn = rows.getByLabel("Only Anna");
  await annaOwn.fill("3.49");
  await authPage.getByTestId("split-status").click();
  await rows.getByRole("button", { name: "Add another amount" }).last().click();
  await authPage.keyboard.type("2");
  await expect(rows).toContainText("€15.49");
  await expect(rows).toContainText("€10.00");

  await authPage.getByTestId("split-method-percentage").click();
  await authPage.getByTestId("split-method-equal").click();
  await rows.getByRole("checkbox", { name: /Anna/ }).click();
  await expect(rows).toContainText("€20.00");
  await closeSplitView(authPage);
  await expect(authPage.getByTestId("expense-form-sentence")).toHaveText(
    "You paid today, for you, €5.49 of it only for Anna.",
  );
  await openSplitView(authPage);
  await rows.getByRole("checkbox", { name: /Anna/ }).click();
  await expect(annaOwn).toHaveValue("5.49");
  await closeSplitView(authPage);
  await authPage.getByTestId("expense-form-submit").click();
  await expect(
    authPage.getByText("Expense created successfully"),
  ).toBeVisible();

  await openExpenseDetail(authPage, "Mixed receipt");
  await expect(authPage.getByTestId("expense-split-details")).toContainText(
    "incl. €5.49 own things",
  );

  await openExpenseEdit(authPage);
  await fillExpenseAmount(authPage, "35.49");
  await openSplitView(authPage);
  await expect(authPage.getByTestId("split-method-equal")).toHaveAttribute(
    "data-state",
    "active",
  );
  await expect(annaOwn).toHaveValue("5.49");
  await expect(rows).toContainText("€20.49");
  await expect(rows).toContainText("€15.00");

  const title = authPage.getByTestId("expense-form-title");
  const sentence = authPage.getByTestId("expense-form-sentence");
  await closeSplitView(authPage);
  await authPage.getByTestId("expense-form-submit").click();
  await expect(title).toBeHidden();
  await openExpenseDetail(authPage, "Mixed receipt");
  await openExpenseEdit(authPage);
  await openSplitView(authPage);
  await authPage.getByTestId("split-method-custom").click();
  await closeSplitView(authPage);
  await expect(sentence).toContainText("split unevenly");
  await authPage.getByTestId("expense-form-submit").click();
  await expect(title).toBeHidden();
  await openExpenseDetail(authPage, "Mixed receipt");
  await openExpenseEdit(authPage);
  await expect(sentence).toContainText("split unevenly");
});
