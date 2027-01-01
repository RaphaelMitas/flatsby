import type { Locale } from "@flatsby/i18n/locale";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { translatorFor } from "@flatsby/i18n/translator";

import type { EditableSplitMethod } from "./split-editing";
import type { ExpenseSplit } from "./types";
import { ownAmountTotal } from "./distribution";
import {
  expenseSentence,
  owedText,
  settlementSentence,
  usualSplitText,
} from "./sentence";
import { splitState } from "./split-editing";

const me = { id: 1, user: { name: "Ruffy Mitas" } };
const lena = { id: 2, user: { name: "Lena Schneider" } };
const anna = { id: 2, user: { name: "Anna Keller" } };
const tom = { id: 3, user: { name: "Tom Baker" } };
const mia = { id: 4, user: { name: "Mia" } };
const ben = { id: 5, user: { name: "Ben" } };
const jo = { id: 6, user: { name: "Jo" } };
const max = { id: 9, user: { name: "Max Weber" } };

const two = [me, lena];
const three = [me, anna, tom];
const four = [...three, mia];
const five = [...four, ben];
const six = [...five, jo];

beforeAll(() => vi.useFakeTimers({ now: new Date(2026, 11, 31, 20) }));
afterAll(() => vi.useRealTimers());

const day = (date: string) => new Date(`${date}T12:00`);

const equal = (...ids: number[]) =>
  ids.map((groupMemberId) => ({
    groupMemberId,
    amountInCents: 0,
    percentage: null,
  }));
const own = (groupMemberId: number, cents: number, shares?: number) => ({
  groupMemberId,
  amountInCents: 0,
  percentage: null,
  ownAmountInCents: cents,
  shares,
});
const percent = (...values: [number, number][]) =>
  values.map(([groupMemberId, percentage]) => ({
    groupMemberId,
    amountInCents: 0,
    percentage: Math.round(percentage * 100),
  }));
const shares = (...values: [number, number][]) =>
  values.map(([groupMemberId, count]) => ({
    groupMemberId,
    amountInCents: 0,
    percentage: null,
    shares: count,
  }));
const custom = (...values: [number, number][]) =>
  values.map(([groupMemberId, amountInCents]) => ({
    groupMemberId,
    amountInCents,
    percentage: null,
  }));

interface Case {
  home: { id: number; user: { name: string } }[];
  others?: { id: number; user: { name: string } }[];
  payer?: number;
  date?: string;
  method?: EditableSplitMethod;
  splits: ExpenseSplit[];
  cents: number;
  currency?: string;
  converted?: number;
}

function say(locale: Locale, input: Case) {
  const { home, others, payer = 1, method = "equal", cents } = input;
  const { date = "2026-12-31", currency = "EUR", converted } = input;
  const t = translatorFor(locale);
  const people = { meId: 1, home, others };
  const split = splitState({
    method,
    splits: input.splits,
    totalAmountCents: cents,
    currency,
    locale,
  });
  const values = expenseSentence({
    people,
    payerId: payer,
    date: day(date),
    method,
    split,
    currency,
    t,
    locale,
  });
  const keep = (chunks: string) => chunks;
  const sentence = t.markup("expenses.sentence.text", {
    ...values,
    payerWord: keep,
    dateWord: keep,
    whoWord: keep,
    paid: keep,
    for: keep,
  });
  const owed = owedText({
    people,
    payerId: payer,
    expense: {
      amountInCents: cents,
      currency,
      convertedAmountInCents: converted,
      convertedCurrency: converted === undefined ? undefined : "EUR",
      expenseSplits: split.participants,
    },
    hasOwnThings: ownAmountTotal(split.participants) > 0,
    t,
    locale,
  });
  return `${sentence} ${owed}`.replace(/\u00a0/g, " ");
}

const table: [string, Case, string, string][] = [
  [
    "home of one",
    { home: [me], splits: equal(1), cents: 4783 },
    "Du hast heute bezahlt, für dich. Niemand schuldet dir davon etwas.",
    "You paid today, for you. Nobody owes you any of it.",
  ],
  [
    "two, equal",
    { home: two, splits: equal(1, 2), cents: 4783 },
    "Du hast heute bezahlt, für euch beide. Davon schuldet dir Lena 23,91 €.",
    "You paid today, for both of you. Of that, Lena owes you €23.91.",
  ],
  [
    "brought one other person something",
    { home: two, splits: equal(2), cents: 1290 },
    "Du hast heute bezahlt, nur für Lena. Lena schuldet dir die ganzen 12,90 €.",
    "You paid today, only for Lena. Lena owes you all €12.90 of it.",
  ],
  [
    "only for me",
    { home: two, splits: equal(1), cents: 1290 },
    "Du hast heute bezahlt, nur für dich. Niemand schuldet dir davon etwas.",
    "You paid today, only for you. Nobody owes you any of it.",
  ],
  [
    "the other one paid, yesterday",
    {
      home: two,
      payer: 2,
      date: "2026-12-30",
      splits: equal(1, 2),
      cents: 1000,
    },
    "Lena hat gestern bezahlt, für euch beide. Davon schuldest du Lena 5,00 €.",
    "Lena paid yesterday, for both of you. Of that, you owe Lena €5.00.",
  ],
  [
    "the other one paid only for me",
    { home: two, payer: 2, splits: equal(1), cents: 1290 },
    "Lena hat heute bezahlt, nur für dich. Du schuldest Lena die ganzen 12,90 €.",
    "Lena paid today, only for you. You owe Lena all €12.90 of it.",
  ],
  [
    "the other one paid only for themselves",
    { home: two, payer: 2, splits: equal(2), cents: 1290 },
    "Lena hat heute bezahlt, nur für sich selbst. Du schuldest davon nichts.",
    "Lena paid today, only for themselves. You owe none of it.",
  ],
  [
    "three, even cents",
    { home: three, splits: equal(1, 2, 3), cents: 3000 },
    "Du hast heute bezahlt, für euch drei. Davon schulden dir Anna und Tom je 10,00 €.",
    "You paid today, for all three of you. Of that, Anna and Tom owe you €10.00 each.",
  ],
  [
    "three, an odd cent",
    { home: three, splits: equal(1, 2, 3), cents: 1001 },
    "Du hast heute bezahlt, für euch drei. Davon schulden dir Anna 3,34 € und Tom 3,33 €.",
    "You paid today, for all three of you. Of that, Anna owes you €3.34 and Tom €3.33.",
  ],
  [
    "three, Anna paid on an earlier day",
    {
      home: three,
      payer: 2,
      date: "2026-12-28",
      splits: equal(1, 2, 3),
      cents: 3999,
    },
    "Anna hat am 28. Dez. bezahlt, für euch drei. Davon schuldest du Anna 13,33 €.",
    "Anna paid on Dec 28, for all three of you. Of that, you owe Anna €13.33.",
  ],
  [
    "three, one left out",
    { home: three, splits: equal(1, 2), cents: 3000 },
    "Du hast heute bezahlt, für dich und Anna. Davon schuldet dir Anna 15,00 €.",
    "You paid today, for you and Anna. Of that, Anna owes you €15.00.",
  ],
  [
    "three, without me, I paid",
    { home: three, splits: equal(2, 3), cents: 3000 },
    "Du hast heute bezahlt, für Anna und Tom. Davon schulden dir Anna und Tom je 15,00 €.",
    "You paid today, for Anna and Tom. Of that, Anna and Tom owe you €15.00 each.",
  ],
  [
    "three, nothing to do with me",
    { home: three, payer: 2, splits: equal(3), cents: 3000 },
    "Anna hat heute bezahlt, nur für Tom. Du schuldest davon nichts.",
    "Anna paid today, only for Tom. You owe none of it.",
  ],
  [
    "four",
    { home: four, splits: equal(1, 2, 3, 4), cents: 4000 },
    "Du hast heute bezahlt, für euch alle. Davon bekommst du 30,00 € zurück.",
    "You paid today, for all of you. Of that, you get €30.00 back.",
  ],
  [
    "four, one left out",
    { home: four, splits: equal(1, 2, 4), cents: 3000 },
    "Du hast heute bezahlt, für alle außer Tom. Davon schulden dir Anna und Mia je 10,00 €.",
    "You paid today, for everyone except Tom. Of that, Anna and Mia owe you €10.00 each.",
  ],
  [
    "four, without me",
    { home: four, payer: 2, splits: equal(2, 3, 4), cents: 3000 },
    "Anna hat heute bezahlt, für alle außer dir. Du schuldest davon nichts.",
    "Anna paid today, for everyone except you. You owe none of it.",
  ],
  [
    "five, three of them",
    { home: five, splits: equal(1, 2, 3), cents: 3000 },
    "Du hast heute bezahlt, für dich, Anna und Tom. Davon schulden dir Anna und Tom je 10,00 €.",
    "You paid today, for you, Anna and Tom. Of that, Anna and Tom owe you €10.00 each.",
  ],
  [
    "six, two left out",
    { home: six, splits: equal(1, 2, 3, 4), cents: 4000 },
    "Du hast heute bezahlt, für alle außer Ben und Jo. Davon bekommst du 30,00 € zurück.",
    "You paid today, for everyone except Ben and Jo. Of that, you get €30.00 back.",
  ],
  [
    "percentages",
    {
      home: two,
      method: "percentage",
      splits: percent([2, 40], [1, 60]),
      cents: 7400,
    },
    "Du hast heute bezahlt, für euch beide, 60 zu 40 geteilt. Davon schuldet dir Lena 29,60 €.",
    "You paid today, for both of you, split 60 to 40. Of that, Lena owes you €29.60.",
  ],
  [
    "half and half as percentages is just equal",
    {
      home: two,
      method: "percentage",
      splits: percent([1, 50], [2, 50]),
      cents: 1000,
    },
    "Du hast heute bezahlt, für euch beide. Davon schuldet dir Lena 5,00 €.",
    "You paid today, for both of you. Of that, Lena owes you €5.00.",
  ],
  [
    "even thirds as percentages are just equal",
    {
      home: three,
      method: "percentage",
      splits: percent([1, 33.34], [2, 33.33], [3, 33.33]),
      cents: 3000,
    },
    "Du hast heute bezahlt, für euch drei. Davon schulden dir Anna und Tom je 10,00 €.",
    "You paid today, for all three of you. Of that, Anna and Tom owe you €10.00 each.",
  ],
  [
    "percentages with decimals",
    {
      home: two,
      method: "percentage",
      splits: percent([1, 62.5], [2, 37.5]),
      cents: 8000,
    },
    "Du hast heute bezahlt, für euch beide, 62,5 zu 37,5 geteilt. Davon schuldet dir Lena 30,00 €.",
    "You paid today, for both of you, split 62.5 to 37.5. Of that, Lena owes you €30.00.",
  ],
  [
    "shares",
    {
      home: three,
      method: "shares",
      splits: shares([1, 2], [2, 1], [3, 1]),
      cents: 4000,
    },
    "Du hast heute bezahlt, für euch drei, 2 zu 1 zu 1 geteilt. Davon schulden dir Anna und Tom je 10,00 €.",
    "You paid today, for all three of you, split 2 to 1 to 1. Of that, Anna and Tom owe you €10.00 each.",
  ],
  [
    "shares among four",
    {
      home: four,
      method: "shares",
      splits: shares([1, 2], [2, 1], [3, 1], [4, 1]),
      cents: 5000,
    },
    "Du hast heute bezahlt, für euch alle, ungleich geteilt. Davon bekommst du 30,00 € zurück.",
    "You paid today, for all of you, split unevenly. Of that, you get €30.00 back.",
  ],
  [
    "fixed amounts",
    {
      home: three,
      method: "custom",
      splits: custom([1, 500], [2, 2000], [3, 1000]),
      cents: 3500,
    },
    "Du hast heute bezahlt, für euch drei, ungleich geteilt. Davon schulden dir Anna 20,00 € und Tom 10,00 €.",
    "You paid today, for all three of you, split unevenly. Of that, Anna owes you €20.00 and Tom €10.00.",
  ],
  [
    "own things of one person",
    { home: two, splits: [own(1, 899), ...equal(2)], cents: 4783 },
    "Du hast heute bezahlt, für euch beide, 8,99 € davon nur für dich. Lena schuldet dir 19,42 €.",
    "You paid today, for both of you, €8.99 of it only for you. Lena owes you €19.42.",
  ],
  [
    "own things of two people",
    {
      home: three,
      splits: [own(1, 899), ...equal(2), own(3, 549)],
      cents: 4448,
    },
    "Du hast heute bezahlt, für euch drei, 8,99 € davon nur für dich und 5,49 € nur für Tom. Anna schuldet dir 10,00 € und Tom 15,49 €.",
    "You paid today, for all three of you, €8.99 of it only for you and €5.49 only for Tom. Anna owes you €10.00 and Tom €15.49.",
  ],
  [
    "own things of three people",
    {
      home: three,
      splits: [own(1, 100), own(2, 200), own(3, 300)],
      cents: 3600,
    },
    "Du hast heute bezahlt, für euch drei, 1,00 € davon nur für dich, 2,00 € nur für Anna und 3,00 € nur für Tom. Anna schuldet dir 12,00 € und Tom 13,00 €.",
    "You paid today, for all three of you, €1.00 of it only for you, €2.00 only for Anna and €3.00 only for Tom. Anna owes you €12.00 and Tom €13.00.",
  ],
  [
    "own things when somebody else paid",
    { home: two, payer: 2, splits: [...equal(1), own(2, 400)], cents: 2400 },
    "Lena hat heute bezahlt, für euch beide, 4,00 € davon nur für Lena. Du schuldest Lena 10,00 €.",
    "Lena paid today, for both of you, €4.00 of it only for Lena. You owe Lena €10.00.",
  ],
  [
    "own things, and the others owe the same",
    { home: three, splits: [own(1, 300), ...equal(2, 3)], cents: 3300 },
    "Du hast heute bezahlt, für euch drei, 3,00 € davon nur für dich. Anna und Tom schulden dir je 10,00 €.",
    "You paid today, for all three of you, €3.00 of it only for you. Anna and Tom owe you €10.00 each.",
  ],
  [
    "own things among four",
    { home: four, splits: [own(1, 400), ...equal(2, 3, 4)], cents: 4400 },
    "Du hast heute bezahlt, für euch alle, 4,00 € davon nur für dich. Du bekommst 30,00 € zurück.",
    "You paid today, for all of you, €4.00 of it only for you. You get €30.00 back.",
  ],
  [
    "someone un-ticked has own things, and I carry the rest",
    { home: two, splits: [...equal(1), own(2, 229, 0)], cents: 2626 },
    "Du hast heute bezahlt, für dich, 2,29 € davon nur für Lena. Lena schuldet dir 2,29 €.",
    "You paid today, for you, €2.29 of it only for Lena. Lena owes you €2.29.",
  ],
  [
    "nothing but own things",
    { home: two, splits: [own(1, 500, 0), own(2, 700, 0)], cents: 1200 },
    "Du hast heute bezahlt, für euch beide, nur eigene Sachen. Lena schuldet dir 7,00 €.",
    "You paid today, for both of you, only own things. Lena owes you €7.00.",
  ],
  [
    "own things that are the whole receipt",
    { home: two, splits: [own(1, 840), ...equal(2)], cents: 840 },
    "Du hast heute bezahlt, nur für dich. Niemand schuldet dir davon etwas.",
    "You paid today, only for you. Nobody owes you any of it.",
  ],
  [
    "foreign currency on its own",
    { home: two, splits: equal(1, 2), cents: 4500, currency: "CHF" },
    "Du hast heute bezahlt, für euch beide. Davon schuldet dir Lena 22,50 CHF.",
    "You paid today, for both of you. Of that, Lena owes you CHF 22.50.",
  ],
  [
    "foreign currency, converted",
    {
      home: two,
      splits: equal(1, 2),
      cents: 4500,
      currency: "CHF",
      converted: 4862,
    },
    "Du hast heute bezahlt, für euch beide. Davon schuldet dir Lena 24,31 €.",
    "You paid today, for both of you. Of that, Lena owes you €24.31.",
  ],
  [
    "nobody ticked",
    { home: two, splits: [], cents: 1000 },
    "Du hast heute bezahlt, für niemanden. Niemand schuldet dir davon etwas.",
    "You paid today, for nobody. Nobody owes you any of it.",
  ],
  [
    "same first names are told apart",
    {
      home: [me, anna, { id: 3, user: { name: "Anna Weber" } }],
      splits: equal(1, 3),
      cents: 1000,
    },
    "Du hast heute bezahlt, für dich und Anna Weber. Davon schuldet dir Anna Weber 5,00 €.",
    "You paid today, for you and Anna Weber. Of that, Anna Weber owes you €5.00.",
  ],
  [
    "an old expense of someone who left",
    {
      home: two,
      others: [max],
      payer: 9,
      date: "2025-03-02",
      splits: equal(1, 2, 9),
      cents: 3000,
    },
    "Max hat am 2. März 2025 bezahlt, für dich, Lena und Max. Davon schuldest du Max 10,00 €.",
    "Max paid on Mar 2, 2025, for you, Lena and Max. Of that, you owe Max €10.00.",
  ],
];

describe("the expense sentence", () => {
  it.each(table)("%s", (_, input, german, english) => {
    expect(say("de", input)).toBe(german);
    expect(say("en", input)).toBe(english);
  });
});

describe("an unfinished split", () => {
  const sentence = (method: EditableSplitMethod, splits: ExpenseSplit[]) =>
    say("de", { home: three, method, splits, cents: 7400 }).split(". ")[0];

  it("names everyone who's ticked, and no ratio", () => {
    expect(sentence("percentage", percent([1, 50], [2, 0], [3, 0]))).toBe(
      "Du hast heute bezahlt, für euch drei",
    );
    expect(sentence("custom", custom([1, 2000], [2, 0]))).toBe(
      "Du hast heute bezahlt, für dich und Anna",
    );
  });

  it("still says whose own things are over the total", () => {
    expect(sentence("equal", [own(1, 9000), ...equal(2, 3)])).toBe(
      "Du hast heute bezahlt, für euch drei, 90,00 € davon nur für dich",
    );
  });
});

describe("a settlement", () => {
  it.each([
    [
      1,
      2,
      "Du hast Anna heute 20,00 € zurückgezahlt.",
      "You paid Anna €20.00 back today.",
    ],
    [
      2,
      1,
      "Anna hat dir heute 20,00 € zurückgezahlt.",
      "Anna paid you €20.00 back today.",
    ],
    [
      2,
      3,
      "Anna hat Tom heute 20,00 € zurückgezahlt.",
      "Anna paid Tom €20.00 back today.",
    ],
  ])(
    "from %i to %i is a repayment, not an expense",
    (payerId, recipientId, german, english) => {
      const sayIt = (locale: Locale) => {
        const t = translatorFor(locale);
        return t
          .markup("expenses.sentence.settlement", {
            ...settlementSentence({
              people: { meId: 1, home: three },
              payerId,
              recipientId,
              date: new Date(),
              amountInCents: 2000,
              currency: "EUR",
              t,
              locale,
            }),
            dateWord: (chunks) => chunks,
          })
          .replace(/\u00a0/g, " ");
      };
      expect(sayIt("de")).toBe(german);
      expect(sayIt("en")).toBe(english);
    },
  );
});

describe("usualSplitText", () => {
  const text = (method: EditableSplitMethod, participants: ExpenseSplit[]) =>
    usualSplitText(
      { method, participants },
      {
        people: { meId: 1, home: three },
        t: translatorFor("de"),
        locale: "de",
      },
    ).replace(/\u00a0/g, " ");

  it("says how it's divided, and with whom unless it's everyone", () => {
    expect(text("shares", shares([1, 2], [2, 1], [3, 1]))).toBe("2 zu 1 zu 1");
    expect(text("percentage", percent([2, 40], [1, 60]))).toBe(
      "60 zu 40 mit Anna",
    );
  });
});
