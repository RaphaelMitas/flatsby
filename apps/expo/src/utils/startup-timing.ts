import { AppState } from "react-native";
import { z } from "zod/v4";

import { getPostHog } from "./analytics/posthog";

const { executeJavaScriptBundleEntryPointStart: bundleStart } = z
  .object({ executeJavaScriptBundleEntryPointStart: z.number().nullish() })
  .catch({})
  .parse("rnStartupTiming" in performance ? performance.rnStartupTiming : {});

const launch = bundleStart ?? performance.now();
const sinceLaunch = () => Math.round(performance.now() - launch);

const report: Record<string, number> = {};
let finished = false;
let fetchedSinceHome = false;

const backgrounding = AppState.addEventListener("change", (state) => {
  if (state !== "active") cancelStartup();
});

export function cancelStartup() {
  finished = true;
  backgrounding.remove();
}

export function recordStartup(name: string, value = sinceLaunch()) {
  report[name] ??= value;
}

export function startupFetching(busy: boolean, struggling: () => boolean) {
  if (finished) return;
  if (struggling()) return cancelStartup();
  if (report.homeMs === undefined) return;
  if (busy) fetchedSinceHome = true;
  else if (fetchedSinceHome) recordStartup("freshMs");
}

export function timeStartupPersist(serialize: () => string) {
  if (finished) return serialize();
  recordStartup("firstPersistMs");
  const start = performance.now();
  const serialized = serialize();
  report.persistTotalMs = Math.round(
    (report.persistTotalMs ?? 0) + performance.now() - start,
  );
  report.persistCount = (report.persistCount ?? 0) + 1;
  report.persistChars = serialized.length;
  if (report.freshMs !== undefined) {
    cancelStartup();
    recordStartup("sentMs");
    if (__DEV__) console.log("[startup]", report);
    getPostHog().capture("app_startup", {
      ...report,
      $process_person_profile: false,
    });
  }
  return serialized;
}
