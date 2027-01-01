import type { Translate } from "@flatsby/i18n/message-key";

import type { ConvertibleExpense } from "./conversion";
import type { EditableSplitMethod, splitState } from "./split-editing";
import type { ExpenseSplit } from "./types";
import { addDays, localDate } from "../calendar";
import { formatDateShort } from "../dates";
import { meFirst } from "../group";
import { firstName } from "../itemised";
import { centsToDecimal, inLedgerCurrency } from "./conversion";
import { isEvenSplit, sharesRest } from "./distribution";
import { formatCurrencyFromCents, joinNames } from "./formatting";

interface Person {
  id: number;
  user: { name: string };
}

interface Home {
  meId: number;
  home: Person[];
  others?: Person[];
}

interface Wording {
  t: Translate;
  locale: Intl.LocalesArgument;
}

interface SaidSplit {
  method: EditableSplitMethod;
  participants: ExpenseSplit[];
}

export function shortNames({ home, others = [] }: Home) {
  const people = [...home, ...others];
  return (id: number) => {
    const name = people.find((person) => person.id === id)?.user.name ?? "";
    const short = firstName(name);
    const isShared = people.some(
      ({ id: other, user }) => other !== id && firstName(user.name) === short,
    );
    return isShared ? name : short;
  };
}

function dayText(date: Date, { t, locale }: Wording): string {
  const day = localDate(date);
  const today = localDate();
  if (day === today) return t("expenses.sentence.today");
  if (day === addDays(today, -1)) return t("expenses.sentence.yesterday");
  return t("expenses.sentence.onDate", { date: formatDateShort(date, locale) });
}

function whoText(ids: number[], people: Home, t: Translate): string {
  const { meId, home } = people;
  const nameOf = shortNames(people);
  const names = (list: number[], me: string) =>
    joinNames(
      list.map((id) => (id === meId ? me : nameOf(id))),
      t,
    );
  const missing = home.map(({ id }) => id).filter((id) => !ids.includes(id));
  const isAllFromHome = ids.length + missing.length === home.length;

  if (ids.length === 0) return t("expenses.sentence.nobody");
  if (isAllFromHome && missing.length === 0 && ids.length > 1) {
    if (ids.length === 2) return t("expenses.sentence.both");
    if (ids.length === 3) return t("expenses.sentence.allThree");
    return t("expenses.sentence.everyone");
  }
  if (
    isAllFromHome &&
    missing.length <= 2 &&
    ids.length - missing.length >= 2
  ) {
    return t("expenses.sentence.everyoneExcept", {
      names: names(missing, t("expenses.sentence.youAfterExcept")),
    });
  }
  if (ids.length <= 3) return names(ids, t("expenses.sentence.you"));
  return t("expenses.sentence.people", { count: ids.length });
}

function unevenText(
  { method, participants }: SaidSplit,
  { t, locale }: Wording,
): string | undefined {
  if (method === "equal" || isEvenSplit(method, participants)) return undefined;
  if (method === "custom" || participants.length > 3) {
    return t("expenses.sentence.unevenly");
  }
  return participants
    .map((split) =>
      method === "percentage"
        ? centsToDecimal(split.percentage ?? 0)
        : (split.shares ?? 0),
    )
    .map((portion) => portion.toLocaleString(locale))
    .reduce((first, second) => t("expenses.sentence.ratio", { first, second }));
}

const inMyOrder = (splits: ExpenseSplit[], meId: number) =>
  meFirst(
    splits.map((split) => ({ ...split, id: split.groupMemberId })),
    meId,
  );

export function usualSplitText(
  split: SaidSplit,
  { people, ...wording }: Wording & { people: Home },
): string {
  const participants = inMyOrder(split.participants, people.meId);
  const how = unevenText({ ...split, participants }, wording) ?? "";
  if (participants.length === people.home.length) return how;
  const nameOf = shortNames(people);
  return wording.t("expenses.sentence.splitWith", {
    how,
    names: joinNames(
      participants.slice(1).map((s) => nameOf(s.groupMemberId)),
      wording.t,
    ),
  });
}

export function expenseSentence({
  people,
  payerId,
  date,
  method,
  split,
  currency,
  t,
  locale,
}: Wording & {
  people: Home;
  payerId: number;
  date: Date;
  method: EditableSplitMethod;
  split: Pick<
    ReturnType<typeof splitState>,
    "splits" | "participants" | "validation"
  >;
  currency: string;
}) {
  const { meId, home } = people;
  const nameOf = shortNames(people);
  const isComplete = split.validation.isValid;
  const participants = inMyOrder(
    isComplete ? split.participants : split.splits,
    meId,
  );
  const owners = participants.filter((s) => s.ownAmountInCents);
  const sharers =
    method === "equal" ? participants.filter(sharesRest) : participants;
  const isAllOwn =
    isComplete &&
    owners.length > 0 &&
    participants.every((s) => s.amountInCents === (s.ownAmountInCents ?? 0));
  const subjects = isAllOwn ? owners : sharers;
  const [onlyOne] = subjects.length === 1 ? subjects : [];
  const uneven = isComplete
    ? unevenText({ method, participants }, { t, locale })
    : undefined;
  const ownItems = joinNames(
    owners.map((s, index) =>
      t(
        index === 0
          ? "expenses.sentence.ownAmountOfIt"
          : "expenses.sentence.ownAmountFor",
        {
          amount: formatCurrencyFromCents({
            cents: s.ownAmountInCents ?? 0,
            currency,
            locale,
          }),
          name:
            s.groupMemberId === meId
              ? t("expenses.sentence.you")
              : nameOf(s.groupMemberId),
        },
      ),
    ),
    t,
  );
  const how = isAllOwn
    ? !onlyOne && t("expenses.sentence.onlyOwnThings")
    : owners.length > 0
      ? ownItems
      : uneven && t("expenses.sentence.split", { how: uneven });

  return {
    payer: payerId === meId ? "me" : "other",
    name: nameOf(payerId),
    date: dayText(date, { t, locale }),
    only:
      onlyOne &&
      home.length > 1 &&
      owners.every((s) => s.groupMemberId === onlyOne.groupMemberId)
        ? "yes"
        : "no",
    who:
      onlyOne && onlyOne.groupMemberId === payerId && payerId !== meId
        ? t("expenses.sentence.themselves")
        : whoText(
            subjects.map((s) => s.groupMemberId),
            people,
            t,
          ),
    how: how ? `, ${how}` : "",
  };
}

export function owedText({
  people,
  payerId,
  expense,
  hasOwnThings,
  t,
  locale,
}: Wording & {
  people: Home;
  payerId: number;
  expense: ConvertibleExpense;
  hasOwnThings: boolean;
}): string {
  const { meId } = people;
  const nameOf = shortNames(people);
  const ledger = inLedgerCurrency(expense);
  const money = (cents: number) =>
    formatCurrencyFromCents({ cents, currency: ledger.currency, locale });
  const debts = ledger.expenseSplits.filter(
    (split) => split.groupMemberId !== payerId && split.amountInCents > 0,
  );
  const own = hasOwnThings ? "yes" : "no";
  const isWhole = (cents: number) => cents === ledger.amountInCents;

  if (payerId !== meId) {
    const mine = debts.find((debt) => debt.groupMemberId === meId);
    if (!mine) return t("expenses.owed.nothing");
    return t(
      isWhole(mine.amountInCents)
        ? "expenses.owed.byYouWhole"
        : "expenses.owed.byYou",
      { own, name: nameOf(payerId), amount: money(mine.amountInCents) },
    );
  }

  const [first, second] = debts;
  if (!first) return t("expenses.owed.toYouNothing");
  if (!second) {
    return t(
      isWhole(first.amountInCents)
        ? "expenses.owed.toYouWhole"
        : "expenses.owed.toYou",
      {
        own,
        name: nameOf(first.groupMemberId),
        amount: money(first.amountInCents),
      },
    );
  }
  if (debts.length > 2) {
    return t("expenses.owed.toYouTogether", {
      own,
      amount: money(debts.reduce((sum, debt) => sum + debt.amountInCents, 0)),
    });
  }
  return first.amountInCents === second.amountInCents
    ? t("expenses.owed.toYouEach", {
        own,
        names: joinNames(
          debts.map((debt) => nameOf(debt.groupMemberId)),
          t,
        ),
        amount: money(first.amountInCents),
      })
    : t("expenses.owed.toYouByTwo", {
        own,
        first: nameOf(first.groupMemberId),
        firstAmount: money(first.amountInCents),
        second: nameOf(second.groupMemberId),
        secondAmount: money(second.amountInCents),
      });
}

export function settlementSentence({
  people,
  payerId,
  recipientId,
  date,
  amountInCents,
  currency,
  t,
  locale,
}: Wording & {
  people: Home;
  payerId: number;
  recipientId: number | undefined;
  date: Date;
  amountInCents: number;
  currency: string;
}) {
  const nameOf = shortNames(people);
  return {
    kind:
      payerId === people.meId
        ? "byMe"
        : recipientId === people.meId
          ? "toMe"
          : "other",
    payer: nameOf(payerId),
    recipient: recipientId === undefined ? "" : nameOf(recipientId),
    date: dayText(date, { t, locale }),
    amount: formatCurrencyFromCents({ cents: amountInCents, currency, locale }),
  };
}
