import type { Page } from "@playwright/test";

import { createAuthSession, expect, test } from "../fixtures/auth";
import { selectShoppingListCategory } from "../helpers/categories";
import { addPlaceholder } from "../helpers/group";
import { hold } from "../helpers/hold";
import { waitForHydration } from "../helpers/hydration";
import { refetched } from "../helpers/refetched";
import {
  addShoppingListItem,
  createShoppingList,
} from "../helpers/shopping-list";

const delayFirst = (page: Page, procedure: RegExp) =>
  page.route(
    procedure,
    async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      await route.continue();
    },
    { times: 1 },
  );

test.describe("Shopping List Items", () => {
  test("Add Item: adding an item with a name and manual category adds it to the active items list", async ({
    authPage,
  }) => {
    await createShoppingList(authPage);

    const itemName = `Test Item ${Date.now()}`;

    await authPage.getByTestId("shopping-list-item-input").fill(itemName);
    await selectShoppingListCategory(authPage, "produce");
    await authPage.getByTestId("shopping-list-add-item-button").click();

    await expect(authPage.getByText(itemName)).toBeVisible();
    await expect(authPage.getByText("Produce").first()).toBeVisible();
  });

  test("Complete Item: a ticked item stays in its place, also after a reload, and one more tap undoes it", async ({
    authPage,
  }) => {
    await createShoppingList(authPage);
    await addShoppingListItem(authPage, "Apples", "produce");
    await addShoppingListItem(authPage, "Pears", "produce");

    const rows = authPage.getByTestId(/^shopping-list-item-\d+$/);
    const apples = authPage.getByRole("checkbox", { name: "Apples" });
    const saved = refetched(authPage, "getShoppingListByCategory");
    await apples.click();
    await expect(apples).toBeChecked();
    await saved;
    await authPage.reload();
    await expect(rows).toHaveText(["Apples", "Pears"]);
    await expect(apples).toBeChecked();

    await waitForHydration(apples);
    await apples.click();
    await expect(apples).not.toBeChecked();
    await expect(rows).toHaveText(["Apples", "Pears"]);
  });

  test("Order: a tick right after a rename stays, however slow the rename is", async ({
    authPage,
  }) => {
    await createShoppingList(authPage);
    await addShoppingListItem(authPage, "Oat Milk", "dairy");
    await delayFirst(authPage, /updateShoppingListItem/);

    await authPage.getByRole("button", { name: "Oat Milk" }).click();
    await authPage.getByTestId(/^shopping-list-item-details-edit-\d+$/).click();
    const editForm = authPage.getByTestId("shopping-list-item-edit-form");
    await editForm.getByTestId("shopping-list-item-input").fill("Soy Milk");
    await editForm.getByTestId("shopping-list-item-edit-save").click();
    await expect(authPage.getByRole("dialog")).toHaveCount(0);
    const settled = refetched(authPage, "getShoppingListByCategory");
    const milk = authPage.getByRole("checkbox", { name: "Soy Milk" });
    await milk.click();
    await settled;
    await authPage.reload();
    await expect(milk).toBeChecked();
  });

  test("Order: what you gave back stays given back, however slow the claim is", async ({
    authPage,
  }) => {
    await createShoppingList(authPage);
    await addShoppingListItem(authPage, "Oat Milk", "dairy");
    await delayFirst(authPage, /claimShoppingListItem/);
    const claimed = authPage.getByTestId(/^shopping-list-item-claimed-\d+$/);
    const milk = authPage.getByRole("button", { name: "Oat Milk" });

    await milk.click();
    await authPage
      .getByTestId(/^shopping-list-item-details-claim-\d+$/)
      .click();
    await expect(claimed).toBeVisible();
    await expect(authPage.getByRole("dialog")).toHaveCount(0);
    const settled = refetched(authPage, "getShoppingListByCategory");
    await milk.click();
    await authPage.getByRole("button", { name: "Not me after all" }).click();
    await settled;
    await authPage.reload();
    await expect(milk).toBeVisible();
    await expect(claimed).toHaveCount(0);
  });

  test("Order: ticks on different items leave at once, so closing the page loses none", async ({
    authPage,
    context,
  }) => {
    const listId = await createShoppingList(authPage);
    const names = ["Apples", "Pears", "Plums", "Grapes"];
    for (const name of names)
      await addShoppingListItem(authPage, name, "produce");
    let saved = 0;
    await authPage.route(/updateShoppingListItem/, async (route) => {
      await route.fetch();
      saved += route.request().url().split("updateShoppingListItem").length - 1;
    });
    for (const name of names)
      await authPage.getByRole("checkbox", { name }).click();
    await expect.poll(() => saved).toBe(4);
    await authPage.close();

    const reopened = await context.newPage();
    await reopened.goto(`/shopping-list/${listId}`);
    for (const name of names)
      await expect(reopened.getByRole("checkbox", { name })).toBeChecked();
  });

  test("Order: a list answer from before a tick does not undo it", async ({
    authPage,
  }) => {
    await createShoppingList(authPage);
    for (const name of ["Apples", "Pears", "Plums"])
      await addShoppingListItem(authPage, name, "produce");
    await authPage.reload({ waitUntil: "networkidle" });
    let deliver = () => {};
    const delivered = new Promise<void>((resolve) => (deliver = resolve));
    let isRead = false;
    await authPage.route(
      /getShoppingListByCategory/,
      async (route) => {
        const response = await route.fetch();
        isRead = true;
        await delivered;
        await route.fulfill({ response }).catch(() => undefined);
      },
      { times: 1 },
    );
    const tick = (name: string) =>
      authPage.getByRole("checkbox", { name }).click();

    await tick("Apples");
    await expect.poll(() => isRead).toBe(true);
    await authPage.route(/updateShoppingListItem/, async (route) => {
      if (!route.request().postData()?.includes("Plums"))
        await route.continue();
    });
    await tick("Plums");
    const saved = authPage.waitForResponse(/updateShoppingListItem/);
    await tick("Pears");
    await saved;
    await authPage.waitForTimeout(300);
    deliver();
    await authPage.waitForTimeout(500);
    for (const name of ["Apples", "Pears", "Plums"])
      await expect(authPage.getByRole("checkbox", { name })).toBeChecked();
  });

  test("No answer: a tick cut off by the network is sent again once it is back", async ({
    authPage,
    context,
  }) => {
    await createShoppingList(authPage);
    for (const name of ["Apples", "Pears"])
      await addShoppingListItem(authPage, name, "produce");
    const apples = authPage.getByRole("checkbox", { name: "Apples" });
    const pears = authPage.getByRole("checkbox", { name: "Pears" });
    const cutOff = await hold(
      authPage,
      /updateShoppingListItem/,
      (route) => route.abort(),
      1,
    );

    await apples.click();
    await expect(apples).toBeChecked();
    await context.setOffline(true);
    const failed = authPage.waitForEvent("requestfailed");
    cutOff();
    await failed;
    await pears.click();
    await expect(pears).toBeChecked();
    await expect(apples).toBeChecked();

    const settled = refetched(authPage, "getShoppingListByCategory");
    await context.setOffline(false);
    await settled;
    await authPage.reload();
    await expect(apples).toBeChecked();
    await expect(pears).toBeChecked();
  });

  test("No answer: a delete that went through without an answer is done", async ({
    authPage,
  }) => {
    await createShoppingList(authPage);
    await addShoppingListItem(authPage, "Apples", "produce");
    let sent = 0;
    await authPage.route(/deleteShoppingListItem/, async (route) => {
      sent += 1;
      if (sent > 1) return route.continue();
      await route.fetch();
      await route.abort();
    });
    await authPage.getByRole("button", { name: "Apples" }).click();
    const settled = refetched(authPage, "getShoppingListByCategory");
    await authPage
      .getByTestId(/^shopping-list-item-details-delete-\d+$/)
      .click();
    await settled;
    expect(sent).toBe(2);
    await expect(
      authPage.getByRole("checkbox", { name: "Apples" }),
    ).toHaveCount(0);
    await expect(authPage.getByText("Couldn't save")).toHaveCount(0);
  });

  test("Refused: only the refused tick goes back, and the message names it", async ({
    authPage,
  }) => {
    await createShoppingList(authPage);
    for (const name of ["Apples", "Pears"])
      await addShoppingListItem(authPage, name, "produce");
    const apples = authPage.getByRole("checkbox", { name: "Apples" });
    const pears = authPage.getByRole("checkbox", { name: "Pears" });
    let release = () => {};
    const released = new Promise<void>((resolve) => (release = resolve));
    await authPage.route(/updateShoppingListItem/, async (route) => {
      if (route.request().postData()?.includes("Pears")) {
        await released;
        return route.continue();
      }
      await route.continue({
        postData: route
          .request()
          .postData()
          ?.replace(/"id":\d+/, '"id":2147483647'),
      });
    });

    await pears.click();
    await expect(pears).toBeChecked();
    await apples.click();
    await expect(authPage.getByText("Couldn't save Apples")).toBeVisible();
    await expect(apples).not.toBeChecked();
    await expect(pears).toBeChecked();
    release();
  });

  test("Editing: a new name keeps a flatmate's tick from the meantime", async ({
    authPage,
    context,
  }) => {
    const listId = await createShoppingList(authPage);
    await addShoppingListItem(authPage, "Apples", "produce");
    await authPage.reload({ waitUntil: "networkidle" });
    await authPage.getByRole("button", { name: "Apples" }).click();
    await authPage.getByTestId(/^shopping-list-item-details-edit-\d+$/).click();

    const flatmate = await context.newPage();
    await flatmate.goto(`/shopping-list/${listId}`);
    const apples = flatmate.getByRole("checkbox", { name: "Apples" });
    await waitForHydration(apples);
    const ticked = refetched(flatmate, "getShoppingListByCategory");
    await apples.click();
    await ticked;

    const editForm = authPage.getByTestId("shopping-list-item-edit-form");
    await editForm.getByTestId("shopping-list-item-input").fill("Red apples");
    await editForm.getByTestId("shopping-list-item-edit-save").click();
    await expect(
      authPage.getByRole("checkbox", { name: "Red apples" }),
    ).toBeChecked();
  });

  test("Checkout: what is still open stands below the list and leads to its row", async ({
    authPage,
  }) => {
    await authPage.setViewportSize({ width: 390, height: 500 });
    await createShoppingList(authPage);
    const names = [
      "Onions",
      ...Array.from({ length: 11 }, (_, i) => `Pan ${i + 10}`),
    ];
    await authPage
      .getByTestId("shopping-list-item-input")
      .fill(names.join("\n"));
    await authPage.getByTestId("shopping-list-item-input").press("Enter");
    const line = authPage.getByTestId("shopping-list-still-open");
    const box = (name: string) => authPage.getByRole("checkbox", { name });
    await expect(box("Onions")).toBeEnabled();
    const before = await line.boundingBox();
    for (const name of names.slice(1, 9)) await box(name).click();
    await expect(line).toBeEmpty();
    for (const name of names.slice(9)) await box(name).click();
    await expect(line).toHaveText("Still open:Onions");
    expect((await line.boundingBox())?.height).toBe(before?.height);

    await line.scrollIntoViewIfNeeded();
    await expect(box("Onions")).not.toBeInViewport();
    await line.getByRole("button", { name: "Onions" }).click();
    await expect(box("Onions")).toBeInViewport();
  });

  test.describe("away from home", () => {
    test.use({ timezoneId: "America/New_York" });

    test("the list stays on screen while it loads for another time zone", async ({
      page,
      baseURL,
    }) => {
      await createAuthSession(page, baseURL, { seed: "store", shops: "" });
      await hold(page, /getShoppingListByCategory/);
      const asked = page.waitForRequest(/getShoppingListByCategory/);
      await page.goto("/shopping-list");
      await asked;
      await page.waitForTimeout(500);
      await expect(page.getByRole("checkbox", { name: "Peas" })).toBeVisible({
        timeout: 1000,
      });
    });
  });

  test("Searching: a tick keeps its place and the focus, so a second one takes it back", async ({
    authPage,
  }) => {
    await createShoppingList(authPage);
    await addShoppingListItem(authPage, "Oat Milk", "dairy");
    await authPage.getByTestId("shopping-list-item-input").fill("oat milk");
    const milk = authPage.getByRole("checkbox", { name: "Oat Milk" });
    const again = authPage.getByTestId("shopping-list-add-item-button");
    const before = await milk.boundingBox();

    await authPage.keyboard.press("ArrowDown");
    await authPage.keyboard.press("Enter");
    await expect(milk).toBeChecked();
    await expect(again).toHaveText("Oat Milk, once more");
    await expect(milk).toBeFocused();
    expect(await milk.boundingBox()).toEqual(before);

    await authPage.mouse.click((before?.x ?? 0) + 10, (before?.y ?? 0) + 10);
    await expect(milk).not.toBeChecked();
    await expect(again).toHaveCount(0);
    expect(await milk.boundingBox()).toEqual(before);
  });

  test("Landing: the list shows a new item once, not after every search", async ({
    authPage,
  }) => {
    await authPage.setViewportSize({ width: 390, height: 500 });
    await createShoppingList(authPage);
    const field = authPage.getByTestId("shopping-list-item-input");
    await field.fill(
      Array.from({ length: 15 }, (_, index) => `Thing ${index}`).join("\n"),
    );
    await field.press("Enter");
    await expect(
      authPage.getByRole("checkbox", { name: "Thing 14" }),
    ).toBeInViewport();
    const first = authPage.getByRole("checkbox", { name: "Thing 0" });
    await first.scrollIntoViewIfNeeded();
    await expect(first).toBeInViewport();
    await field.fill("Thing 3");
    await field.press("Escape");
    await expect(first).toBeVisible();
    await expect(authPage.locator(".motion-safe\\:animate-landed")).toHaveCount(
      0,
    );
    await expect(first).toBeInViewport();
  });

  test("Order: a new item that is slow to save holds up no tap", async ({
    authPage,
  }) => {
    await createShoppingList(authPage);
    await addShoppingListItem(authPage, "Apples", "produce");
    const sync = await hold(authPage, /addShoppingThings/);
    await authPage.getByTestId("shopping-list-item-input").fill("Cinnamon");
    await authPage.getByTestId("shopping-list-item-input").press("Enter");
    const apples = authPage.getByRole("checkbox", { name: "Apples" });
    await apples.click();
    await expect(apples).toBeChecked();
    sync();
    await expect(
      authPage.getByRole("checkbox", { name: "Cinnamon" }),
    ).toBeEnabled();
    await expect(apples).toBeChecked();
  });

  test("Edit and Delete Item: both are behind the item's name", async ({
    authPage,
  }) => {
    await createShoppingList(authPage);
    await addShoppingListItem(authPage, "Aples", "produce");
    const rows = authPage.getByTestId(/^shopping-list-item-\d+$/);

    await rows.getByRole("button", { name: "Aples" }).click();
    await authPage.getByTestId(/^shopping-list-item-details-edit-\d+$/).click();
    const editForm = authPage.getByTestId("shopping-list-item-edit-form");
    const name = editForm.getByTestId("shopping-list-item-input");
    await expect(name).toBeFocused();
    await name.fill("Apples");
    await editForm.getByTestId("shopping-list-item-edit-save").click();
    await expect(rows).toHaveText(["Apples"]);
    await expect(authPage.getByRole("dialog")).toHaveCount(0);

    await rows.getByRole("button", { name: "Apples" }).click();
    await authPage
      .getByTestId(/^shopping-list-item-details-delete-\d+$/)
      .click();
    await expect(rows).toHaveCount(0);
  });

  test("Claim Item: you can take an item, hand it to a flatmate, and set it back to nobody", async ({
    authPage,
  }) => {
    await addPlaceholder(authPage, "Tom");
    await createShoppingList(authPage);

    const itemName = `Claim Me ${Date.now()}`;
    await addShoppingListItem(authPage, itemName, "other");

    const listItem = authPage
      .getByTestId(/^shopping-list-item-\d+$/)
      .filter({ hasText: itemName });
    const claimedChip = listItem.getByTestId(
      /^shopping-list-item-claimed-\d+$/,
    );
    const openClaimerPicker = async () => {
      await expect(authPage.getByRole("dialog")).toHaveCount(0);
      await listItem.getByText(itemName, { exact: true }).click();
      await authPage
        .getByTestId(/^shopping-list-item-details-claimer-\d+$/)
        .click();
    };

    await listItem.getByText(itemName, { exact: true }).click();
    await authPage
      .getByTestId(/^shopping-list-item-details-claim-\d+$/)
      .click();
    await expect(claimedChip).toHaveAttribute(
      "aria-label",
      "You're getting it",
    );

    await openClaimerPicker();
    await authPage
      .getByTestId(/^shopping-list-item-claimer-\d+$/)
      .filter({ hasText: "Tom" })
      .click();
    await expect(claimedChip).toHaveAttribute(
      "aria-label",
      "Tom is getting it",
    );

    await openClaimerPicker();
    await authPage.getByTestId("shopping-list-item-claimer-nobody").click();
    await expect(claimedChip).toHaveCount(0);
  });
});
