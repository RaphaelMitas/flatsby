import { createAuthSession, expect, test } from "../fixtures/auth";
import { waitForHydration } from "../helpers/hydration";

test("the list stands in the order you usually shop, and today's ticks don't move it", async ({
  page,
  baseURL,
}) => {
  await createAuthSession(page, baseURL, { seed: "store", shops: "" });
  await page.goto("/shopping-list");
  await page.waitForURL(/\/shopping-list\/\d+/);
  const headings = page
    .getByTestId(/^shopping-list-category-/)
    .getByRole("heading");
  const usualOrder = [
    "Produce",
    "Bakery",
    "Dairy",
    "Pantry",
    "Frozen Foods",
    "Beverages",
    "Household",
  ];
  await expect(headings).toHaveText(usualOrder);

  const towels = page.getByRole("checkbox", { name: "Paper Towels" });
  await waitForHydration(towels);
  for (const name of ["Paper Towels", "Peas", "Mustard", "Potatoes"])
    await page.getByRole("checkbox", { name }).click();
  await expect(headings).toHaveText(usualOrder);
});
