import type { ClassifyOptions } from "./classify";
import { classify } from "./classify";

export const classifyCategory = (
  options: Omit<ClassifyOptions<string>, "fallback">,
) =>
  options.options.some(({ id }) => id !== "other")
    ? classify({ ...options, fallback: "other" })
    : Promise.resolve("other");
