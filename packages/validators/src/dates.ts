export const omitCurrentYear = (date: Date) =>
  date.getFullYear() !== new Date().getFullYear() ? "numeric" : undefined;

export const formatDateShort = (date: Date, locale: Intl.LocalesArgument) =>
  date.toLocaleDateString(locale, {
    month: "short",
    day: "numeric",
    year: omitCurrentYear(date),
  });
