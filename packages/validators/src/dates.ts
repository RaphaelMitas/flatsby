export const omitCurrentYear = (date: Date) =>
  date.getFullYear() !== new Date().getFullYear() ? "numeric" : undefined;

export const omitYearForAYear = (date: Date) => {
  const nextYear = new Date(date);
  nextYear.setFullYear(date.getFullYear() + 1);
  return nextYear <= new Date() ? "numeric" : undefined;
};

export const formatDateShort = (
  date: Date,
  locale: Intl.LocalesArgument,
  yearOf = omitCurrentYear,
) =>
  date.toLocaleDateString(locale, {
    month: "short",
    day: "numeric",
    year: yearOf(date),
  });
