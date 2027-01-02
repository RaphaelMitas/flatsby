import type { Locator, Page } from "@playwright/test";

import { createAuthSession, expect, test } from "../fixtures/auth";
import { hold } from "../helpers/hold";
import { waitForHydration } from "../helpers/hydration";
import { refetched } from "../helpers/refetched";
import {
  addShoppingListItem,
  createShoppingList,
  getShoppingListItemLocator,
} from "../helpers/shopping-list";

const field = (page: Page) =>
  page.getByTestId("shopping-list-item-input").filter({ visible: true });
const openRows = (page: Page) => page.getByTestId(/^shopping-list-item-\d+$/);
const boughtRow = (page: Page, name: string) =>
  page
    .getByTestId(/^bought-before-\d+$/)
    .filter({ hasText: name, visible: true });

test.describe("Bought Before", () => {
  test("a thing goes back on the list without moving, and a second tap takes it off", async ({
    page,
    baseURL,
  }) => {
    await createAuthSession(page, baseURL, { seed: "store", shops: "" });
    await page.goto("/shopping-list");
    await waitForHydration(field(page));
    const milk = boughtRow(page, "Milk");
    await milk.scrollIntoViewIfNeeded();
    const before = await milk.boundingBox();

    await milk.getByRole("button", { name: "Milk" }).first().click();
    await expect(milk).toContainText("On the list");
    const dairy = page.getByTestId("shopping-list-category-dairy");
    await expect(dairy.getByText("Milk", { exact: true })).toHaveCount(1);
    expect(await milk.boundingBox()).toEqual(before);

    await milk.getByRole("button", { name: "Milk" }).first().click();
    await expect(milk).not.toContainText("On the list");
    await expect(dairy.getByText("Milk", { exact: true })).toHaveCount(0);
  });

  test("on a short list, three quick taps where the rows stood add three things", async ({
    page,
    baseURL,
  }) => {
    await createAuthSession(page, baseURL, { seed: "store", shops: "" });
    await page.setViewportSize({ width: 390, height: 2400 });
    await page.goto("/shopping-list");
    await waitForHydration(field(page));
    const names = ["Milk", "Coffee", "Rye bread"];
    const spots = await Promise.all(
      names.map((name) => boughtRow(page, name).boundingBox()),
    );
    for (const spot of spots) {
      await page.mouse.click((spot?.x ?? 0) + 60, (spot?.y ?? 0) + 18);
      await page.waitForTimeout(120);
    }
    for (const name of names)
      await expect(boughtRow(page, name)).toContainText("On the list");
    expect(
      await Promise.all(
        names.map((name) => boughtRow(page, name).boundingBox()),
      ),
    ).toEqual(spots);
  });

  test("the arrow keys walk from the empty field through what was bought before", async ({
    page,
    baseURL,
  }) => {
    await createAuthSession(page, baseURL, { seed: "store", shops: "" });
    await page.goto("/shopping-list");
    await waitForHydration(field(page));
    await field(page).click();
    const [first, second] = await page
      .getByTestId(/^bought-before-\d+$/)
      .all()
      .then((rows) => rows.map((row) => row.getByRole("button").first()));

    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(second ?? field(page)).toHaveAttribute("aria-pressed", "true");
    await page.keyboard.press("ArrowUp");
    await expect(first ?? field(page)).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await expect(field(page)).toBeFocused();
  });

  test("the first row is what Enter takes, and the mark moves with the arrow keys", async ({
    page,
    baseURL,
  }) => {
    await createAuthSession(page, baseURL, { seed: "store", shops: "" });
    await page.goto("/shopping-list");
    await waitForHydration(field(page));
    await field(page).fill("tom");
    const added = page.getByTestId("shopping-list-add-item-button");
    await expect(added).toHaveText("tom");
    const addRow = page.locator("[data-row]").filter({ has: added });
    const tomatoes = boughtRow(page, "Tomatoes");
    const mark = (row: Locator) => row.locator(".lucide-corner-down-left");
    expect((await addRow.boundingBox())?.y).toBeLessThan(
      (await tomatoes.boundingBox())?.y ?? 0,
    );
    await expect(mark(addRow)).toBeVisible();
    await expect(mark(tomatoes)).toBeHidden();

    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await expect(mark(tomatoes)).toBeVisible();
    await expect(mark(addRow)).toBeHidden();
    await page.keyboard.press("Escape");
    await expect(field(page)).toBeFocused();
    await expect(field(page)).toHaveValue("tom");
    await expect(mark(addRow)).toBeVisible();

    await field(page).press("Enter");
    await expect(getShoppingListItemLocator(page, /^tom$/)).toHaveCount(1);
  });

  test("the empty field opens at the top of a scrolled list, and leaving it goes back", async ({
    page,
    baseURL,
  }) => {
    await createAuthSession(page, baseURL, { seed: "store", shops: "" });
    await page.setViewportSize({ width: 390, height: 600 });
    await page.goto("/shopping-list");
    await waitForHydration(field(page));
    const last = page.getByRole("checkbox", { name: "Paper Towels" });
    await last.scrollIntoViewIfNeeded();
    const before = await last.boundingBox();

    await field(page).click();
    await expect(
      page
        .getByText("Bought before, most often first")
        .filter({ visible: true }),
    ).toBeInViewport();
    await page
      .getByTestId(/^bought-before-\d+$/)
      .filter({ visible: true })
      .last()
      .scrollIntoViewIfNeeded();
    await field(page).fill("o");
    await expect(
      page.getByTestId("shopping-list-add-item-button"),
    ).toBeInViewport();
    await field(page).press("Escape");
    await expect(last).toBeInViewport();
    expect(await last.boundingBox()).toEqual(before);
  });

  test("a thing that could not be put back is sent again with Enter", async ({
    page,
    baseURL,
  }) => {
    await createAuthSession(page, baseURL, { seed: "store", shops: "" });
    await page.goto("/shopping-list");
    await waitForHydration(field(page));
    const cutOff = await hold(page, /addShoppingThings/, (route) =>
      route.abort(),
    );
    for (const name of ["Milk", "Coffee"])
      await boughtRow(page, name).getByRole("button").first().click();
    cutOff();
    await expect(field(page)).toHaveValue(/Milk/);
    await expect(field(page)).toHaveValue(/Coffee/);
    await page.unroute(/addShoppingThings/);
    await expect(page.getByTestId("shopping-list-add-item-button")).toHaveText(
      "Add 2 items",
    );
    await field(page).press("Enter");
    for (const name of ["Milk", "Coffee"])
      await expect(page.getByRole("checkbox", { name })).toBeEnabled();
  });

  test("a failed plus from a search brings back the thing, not the search", async ({
    page,
    baseURL,
  }) => {
    await createAuthSession(page, baseURL, { seed: "store", shops: "" });
    await page.goto("/shopping-list");
    await waitForHydration(field(page));
    await page.route(/addShoppingThings/, (route) => route.abort());
    await field(page).fill("cof");
    await boughtRow(page, "Coffee").getByRole("button").first().click();
    await expect(field(page)).toHaveValue("Coffee");
    await page.unroute(/addShoppingThings/);
    await field(page).press("Enter");
    await expect(page.getByRole("checkbox", { name: "Coffee" })).toBeEnabled();
    await expect(field(page)).toHaveValue("");
    await expect(getShoppingListItemLocator(page, /^cof$/)).toHaveCount(0);
  });

  test("the list comes back when the last thing bought before is deleted from the empty field", async ({
    authPage,
  }) => {
    await createShoppingList(authPage);
    for (const name of ["Bread", "Milk"])
      await addShoppingListItem(authPage, name, "dairy");
    const row = getShoppingListItemLocator(authPage, "Milk");
    const id = Number(
      (await row.getAttribute("data-testid"))?.split("-").at(-1),
    );
    const yesterday = new Date(Date.now() - 30 * 60 * 60 * 1000);
    const ticked = await authPage.request.post(
      "/api/trpc/shoppingList.updateShoppingListItem",
      {
        data: {
          json: {
            id,
            name: "Milk",
            categoryId: "dairy",
            completed: true,
            tickedAt: yesterday,
          },
          meta: { values: { tickedAt: ["Date"] } },
        },
      },
    );
    expect(ticked.ok()).toBe(true);
    await authPage.reload({ waitUntil: "networkidle" });

    await field(authPage).click();
    const bread = authPage.getByRole("checkbox", { name: "Bread" });
    await expect(bread).toHaveCount(0);
    for (const key of ["ArrowDown", "Tab", "Enter"])
      await authPage.keyboard.press(key);
    await authPage
      .getByTestId(/^shopping-list-item-details-delete-\d+$/)
      .press("Enter");
    await expect(boughtRow(authPage, "Milk")).toHaveCount(0);
    await expect(bread).toBeVisible();
  });

  test("the field finds what was bought before, and Enter puts it back once", async ({
    page,
    baseURL,
  }) => {
    await createAuthSession(page, baseURL, { seed: "store", shops: "" });
    await page.goto("/shopping-list");
    await waitForHydration(field(page));

    await field(page).fill("milk");
    await expect(page.getByTestId(/^bought-before-\d+$/).first()).toContainText(
      "Milk",
    );
    await field(page).press("Enter");
    await expect(field(page)).toHaveValue("");
    await field(page).fill("MILK");
    await field(page).press("Enter");
    await expect(getShoppingListItemLocator(page, /^Milk$/)).toHaveCount(1);
    await expect(
      page.getByTestId("shopping-list-category-dairy"),
    ).toContainText("Milk");
  });

  test("typing what a flatmate has just bought shows that it was bought", async ({
    authPage,
    context,
  }) => {
    const listId = await createShoppingList(authPage);
    await addShoppingListItem(authPage, "Eggs", "dairy");
    const shop = await context.newPage();
    await shop.goto(`/shopping-list/${listId}`);
    const eggs = shop.getByRole("checkbox", { name: "Eggs" });
    await waitForHydration(eggs);
    const saved = refetched(shop, "getShoppingListByCategory");
    await eggs.click();
    await saved;

    await field(authPage).fill("Eggs");
    await field(authPage).press("Enter");
    await expect(
      authPage.getByRole("checkbox", { name: "Eggs" }),
    ).toBeChecked();
  });

  for (const first of ["ticked", "deleted"])
    test(`a thing ${first} a moment ago is added again, even if that is still on its way`, async ({
      authPage,
    }) => {
      await createShoppingList(authPage);
      await addShoppingListItem(authPage, "Milk", "dairy");
      const sync = await hold(
        authPage,
        /updateShoppingListItem|deleteShoppingListItem/,
      );
      const onItsWay = authPage.waitForRequest(
        /updateShoppingListItem|deleteShoppingListItem/,
      );
      if (first === "ticked")
        await authPage.getByRole("checkbox", { name: "Milk" }).click();
      else {
        await authPage.getByRole("button", { name: "Milk" }).click();
        await authPage
          .getByTestId(/^shopping-list-item-details-delete-\d+$/)
          .click();
        await expect(authPage.getByRole("dialog")).toHaveCount(0);
      }
      await onItsWay;
      const added = authPage.waitForResponse(/addShoppingThings/);
      await field(authPage).fill("Milk");
      await field(authPage).press("Enter");
      await added;
      const open = authPage.getByRole("checkbox", {
        name: "Milk",
        checked: false,
      });
      await expect(open).toBeEnabled();
      const settled = refetched(authPage, "getShoppingListByCategory");
      sync();
      await settled;
      await authPage.reload();
      await expect(open).toHaveCount(1);
      await expect(
        authPage.getByRole("checkbox", { name: "Milk", checked: true }),
      ).toHaveCount(first === "ticked" ? 1 : 0);
    });

  test("taking a thing back leaves the purchase whose tick is still on its way", async ({
    page,
    baseURL,
  }) => {
    await createAuthSession(page, baseURL, { seed: "store", shops: "" });
    await page.goto("/shopping-list");
    await waitForHydration(field(page));
    const coffee = boughtRow(page, "Coffee");
    const toggle = coffee.getByRole("button", { name: "Coffee" }).first();
    await toggle.click();
    const open = page.getByRole("checkbox", { name: "Coffee", checked: false });
    await expect(open).toBeEnabled();
    const sync = await hold(page, /updateShoppingListItem/);
    await open.click();
    await toggle.click();
    await expect(open).toBeEnabled();
    await toggle.click();
    await expect(open).toHaveCount(0);
    const settled = refetched(page, "getShoppingListByCategory");
    sync();
    await settled;
    await page.reload();
    await expect(
      page.getByRole("checkbox", { name: "Coffee", checked: true }),
    ).toHaveCount(1);
    await expect(open).toHaveCount(0);
  });

  test("the empty field shows what was bought before, until you add or leave", async ({
    page,
    baseURL,
  }) => {
    await createAuthSession(page, baseURL, { seed: "store", shops: "" });
    await page.goto("/shopping-list");
    await waitForHydration(field(page));
    const sections = page.getByTestId(/^shopping-list-category-/);

    await field(page).click();
    await expect(sections).toHaveCount(0);
    await boughtRow(page, "Milk").getByRole("button").first().click();
    await expect(boughtRow(page, "Milk")).toContainText("On the list");
    await field(page).press("Escape");
    await expect(
      page.getByTestId("shopping-list-category-dairy"),
    ).toContainText("Milk");
  });

  test("something bought today is offered once more, and the purchase stays", async ({
    authPage,
  }) => {
    await createShoppingList(authPage);
    await addShoppingListItem(authPage, "Milk", "dairy");
    const saved = refetched(authPage, "getShoppingListByCategory");
    await authPage.getByRole("checkbox", { name: "Milk" }).click();
    await saved;

    await field(authPage).fill("milk");
    await expect(
      authPage.getByTestId("shopping-list-add-item-button"),
    ).toHaveText("Milk, once more");
    await field(authPage).press("Enter");
    await expect(
      authPage.getByRole("checkbox", { name: "Milk", checked: true }),
    ).toHaveCount(1);
    await expect(
      authPage.getByRole("checkbox", { name: "Milk", checked: false }),
    ).toHaveCount(1);
  });

  test("deleting a thing bought many times says how many purchases go with it", async ({
    page,
    baseURL,
  }) => {
    await createAuthSession(page, baseURL, { seed: "store", shops: "" });
    await page.goto("/shopping-list");
    await waitForHydration(field(page));
    const coffee = boughtRow(page, "Coffee");
    await coffee.getByRole("button", { name: "Details for Coffee" }).click();
    await page.getByTestId(/^shopping-list-item-details-delete-\d+$/).click();
    const question = page.getByRole("alertdialog");
    await expect(question).toContainText("14 purchases of Coffee");
    await question.getByRole("button", { name: "Cancel" }).click();
    await expect(question).toHaveCount(0);

    await page.getByTestId(/^shopping-list-item-details-delete-\d+$/).click();
    await question.getByRole("button", { name: "Delete" }).click();
    await expect(coffee).toHaveCount(0);
  });

  test("deleting what you bought before leaves today's purchase alone", async ({
    page,
    baseURL,
  }) => {
    await createAuthSession(page, baseURL, { seed: "store", shops: "" });
    await page.goto("/shopping-list");
    await waitForHydration(field(page));
    const coffee = boughtRow(page, "Coffee");
    await coffee.getByRole("button", { name: "Coffee" }).first().click();
    const today = page.getByRole("checkbox", { name: "Coffee" });
    await expect(today).toBeEnabled();
    await today.click();
    await coffee.getByRole("button", { name: "Details for Coffee" }).click();
    await page.getByTestId(/^shopping-list-item-details-delete-\d+$/).click();
    const question = page.getByRole("alertdialog");
    await expect(question).toContainText("14 purchases of Coffee");
    const settled = refetched(page, "getShoppingListByCategory");
    await question.getByRole("button", { name: "Delete" }).click();
    await settled;
    await page.reload();
    await expect(today).toBeChecked();
    await expect(coffee).toHaveCount(0);
  });

  test("what does not fit in one go waits in the field without an error", async ({
    authPage,
  }) => {
    await createShoppingList(authPage);
    const lines = Array.from({ length: 52 }, (_, index) => `Thing ${index}`);
    await field(authPage).fill(lines.join("\n"));
    await expect(
      authPage.getByTestId("shopping-list-add-item-button"),
    ).toHaveText("Add 50 items");
    await expect(field(authPage)).toHaveAttribute("aria-invalid", "false");
    await field(authPage).press("Enter");
    await expect(field(authPage)).toHaveValue("Thing 50\nThing 51");
  });

  test("names that could not be added all come back to the field", async ({
    authPage,
  }) => {
    await createShoppingList(authPage);
    const cutOff = await hold(authPage, /addShoppingThings/, (route) =>
      route.abort(),
    );
    for (const name of ["Cinnamon", "Candles"]) {
      await field(authPage).fill(name);
      await field(authPage).press("Enter");
    }
    cutOff();
    await expect(field(authPage)).toHaveValue(/Cinnamon/);
    await expect(field(authPage)).toHaveValue(/Candles/);
  });

  test("a line that is too long stays in the field, the rest goes through", async ({
    authPage,
  }) => {
    await createShoppingList(authPage);
    const long = "x".repeat(65);
    await field(authPage).fill(`Beer\n${long}\nSalt`);
    await field(authPage).press("Enter");
    await expect(field(authPage)).toHaveValue(long);
    await field(authPage).fill("");
    await expect(openRows(authPage)).toHaveText(["Beer", "Salt"]);
  });

  test("pasted lines become one item each, without what is already there", async ({
    authPage,
  }) => {
    await createShoppingList(authPage);
    await addShoppingListItem(authPage, "Milk", "dairy");

    await field(authPage).fill("- Beer\n- milk\n\n- Salt, coarse");
    await expect(
      authPage.getByTestId("shopping-list-add-item-button"),
    ).toHaveText("Add 2 items");
    await field(authPage).press("Enter");
    await expect(openRows(authPage)).toHaveText([
      "Milk",
      "Beer",
      "Salt, coarse",
    ]);
  });
});
