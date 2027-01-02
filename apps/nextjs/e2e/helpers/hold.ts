import type { Page, Route } from "@playwright/test";

export async function hold(
  page: Page,
  procedure: RegExp,
  answer = (route: Route) => route.continue(),
  times?: number,
) {
  let release = () => {};
  const released = new Promise<void>((resolve) => (release = resolve));
  await page.route(
    procedure,
    async (route) => {
      await released;
      await answer(route);
    },
    { times },
  );
  return release;
}
