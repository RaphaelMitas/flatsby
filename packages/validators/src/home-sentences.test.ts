import type { Locale } from "@flatsby/i18n/locale";
import { describe, expect, it } from "vitest";

import { translatorFor } from "@flatsby/i18n/translator";

import type { CalendarItemView } from "./calendar";
import type { HomeWord, OpenItem } from "./home-sentences";
import { expandOccurrences, listWindow } from "./calendar";
import { listSentences, monthSentence, todayWords } from "./home-sentences";

const ME = 1;
const TODAY = "2026-12-30";

let lastId = 0;
const item = (
  title: string,
  overrides: Partial<CalendarItemView> = {},
): CalendarItemView => ({
  id: ++lastId,
  kind: "task",
  title,
  color: "green",
  time: null,
  startsOn: TODAY,
  endsOn: null,
  recurrence: null,
  days: 1,
  timeZone: "Europe/Berlin",
  memberIds: [],
  ...overrides,
});

const event = (
  title: string,
  start: string | null,
  overrides: Partial<CalendarItemView> = {},
) =>
  item(title, {
    kind: "event",
    time: start === null ? null : { start, end: "22:00" },
    ...overrides,
  });

const bins = item("Müll");
const raclette = event("Raclette", "19:00");

const plainSpaces = (sentence: string) => sentence.replaceAll("\u00a0", " ");

const text = (words: HomeWord[]) =>
  plainSpaces(words.map((word) => word.text).join(""));

const sayToday = (
  items: CalendarItemView[],
  locale: Locale,
  now = "12:00",
  doneIds: number[] = [],
) => {
  const { from, to } = listWindow(TODAY, TODAY);
  const range = {
    items,
    occurrences: items
      .flatMap((entry) => expandOccurrences(entry, [], from, to))
      .map((occurrence) =>
        doneIds.includes(occurrence.itemId)
          ? { ...occurrence, completedAt: new Date() }
          : occurrence,
      ),
  };
  const sentence = todayWords(
    range,
    TODAY,
    now,
    ME,
    translatorFor(locale),
    locale,
  );
  return text(sentence.words);
};

describe("the sentence about today", () => {
  it.each([
    ["one thing", [bins], "Heute: Müll.", "Today: Müll."],
    [
      "your turn on its own",
      [item("Müll", { memberIds: [ME, 2] })],
      "Heute bist du dran: Müll.",
      "Your turn today: Müll.",
    ],
    [
      "your turn first, then events, then what anyone may do",
      [bins, raclette, item("Bad putzen", { memberIds: [ME] })],
      "Heute bist du dran: Bad putzen. Außerdem: Raclette um 19:00 und Müll.",
      "Your turn today: Bad putzen. Also: Raclette at 19:00 and Müll.",
    ],
    [
      "a fourth thing instead of counting one",
      [bins, raclette, item("Bad putzen"), item("Küche")],
      "Heute: Raclette um 19:00, Bad putzen, Küche und Müll.",
      "Today: Raclette at 19:00, Bad putzen, Küche and Müll.",
    ],
    [
      "three things on a full day, yours first",
      [
        item("Bad putzen", { startsOn: "2026-12-28", memberIds: [ME] }),
        item("Keller", { startsOn: "2026-12-28" }),
        item("Fenster", { memberIds: [ME] }),
        bins,
        raclette,
      ],
      "Seit Montag bist du dran: Bad putzen. Heute bist du dran: Fenster. Außerdem: Raclette um 19:00. Und 2 weitere.",
      "Your turn since Monday: Bad putzen. Your turn today: Fenster. Also: Raclette at 19:00. And 2 more.",
    ],
    [
      "three of yours, when you have more",
      [
        raclette,
        ...["Bad putzen", "Flur", "Keller", "Küche"].map((title) =>
          item(title, { memberIds: [ME] }),
        ),
      ],
      "Heute bist du dran: Bad putzen, Flur und Keller. Und 2 weitere.",
      "Your turn today: Bad putzen, Flur and Keller. And 2 more.",
    ],
    [
      "a free week in a home with a calendar",
      [item("Müll", { memberIds: [2] })],
      "Deine Woche ist frei.",
      "Your week is free.",
    ],
    [
      "anyone's chore from Monday after today's",
      [item("Keller", { startsOn: "2026-12-28" }), bins],
      "Heute: Müll. Seit Montag offen: Keller.",
      "Today: Müll. Open since Monday: Keller.",
    ],
    [
      "tomorrow after a chore from Monday",
      [
        item("Bad putzen", { startsOn: "2026-12-28" }),
        event("Zahnarzt", "08:00", { startsOn: "2026-12-31" }),
      ],
      "Seit Montag offen: Bad putzen. Morgen: Zahnarzt um 08:00.",
      "Open since Monday: Bad putzen. Tomorrow: Zahnarzt at 08:00.",
    ],
    [
      "only tomorrow's appointments after today's chore",
      [
        bins,
        event("Ableser", "08:00", { startsOn: "2026-12-31" }),
        event("Silvester", null, { startsOn: "2026-12-31" }),
        item("Küche", { startsOn: "2026-12-31" }),
        event("Kino", "20:30", { startsOn: "2027-01-01" }),
      ],
      "Heute: Müll. Morgen: Ableser um 08:00.",
      "Today: Müll. Tomorrow: Ableser at 08:00.",
    ],
    [
      "tomorrow's appointment in the count on a full day",
      [
        bins,
        raclette,
        item("Bad putzen"),
        item("Küche"),
        event("Ableser", "08:00", { startsOn: "2026-12-31" }),
      ],
      "Heute: Raclette um 19:00, Bad putzen und Küche. Und 2 weitere.",
      "Today: Raclette at 19:00, Bad putzen and Küche. And 2 more.",
    ],
    [
      "nothing later than tomorrow after a chore from Monday",
      [
        item("Bad putzen", { startsOn: "2026-12-28" }),
        event("Zahnarzt", "08:00", { startsOn: "2027-01-02" }),
      ],
      "Seit Montag offen: Bad putzen.",
      "Open since Monday: Bad putzen.",
    ],
    [
      "chores from different days",
      [
        item("Bad putzen", { startsOn: "2026-12-28", memberIds: [ME] }),
        item("Flur", { startsOn: "2026-12-27", memberIds: [ME] }),
      ],
      "Du bist noch dran: Flur und Bad putzen.",
      "Still your turn: Flur and Bad putzen.",
    ],
    [
      "a chore from longer than a week ago",
      [item("Keller", { startsOn: "2026-12-23" })],
      "Noch offen: Keller.",
      "Still open: Keller.",
    ],
    [
      "tomorrow, when today is free",
      [event("Kino", "20:30", { startsOn: "2026-12-31" })],
      "Heute steht für dich nichts an. Morgen: Kino um 20:30.",
      "Nothing on for you today. Tomorrow: Kino at 20:30.",
    ],
    [
      "your turn on a later day",
      [item("Bad putzen", { startsOn: "2027-01-02", memberIds: [ME] })],
      "Heute steht für dich nichts an. Am Samstag bist du dran: Bad putzen.",
      "Nothing on for you today. Your turn on Saturday: Bad putzen.",
    ],
    [
      "a trip that started earlier, without its start time",
      [event("Skiurlaub", "08:00", { startsOn: "2026-12-28", days: 5 })],
      "Heute: Skiurlaub.",
      "Today: Skiurlaub.",
    ],
    [
      "a title that ends its own sentence",
      [event("Wer kocht?", null)],
      "Heute: Wer kocht?",
      "Today: Wer kocht?",
    ],
    [
      "a very long title",
      [
        item(
          "Den großen Karton mit den alten Büchern endlich zum Bücherschrank",
        ),
      ],
      "Heute: Den großen Karton mit den alten Büchern…",
      "Today: Den großen Karton mit den alten Büchern…",
    ],
  ])("%s", (_, items, de, en) => {
    expect(sayToday(items, "de")).toBe(de);
    expect(sayToday(items, "en")).toBe(en);
  });

  it("drops what is done or over", () => {
    expect(sayToday([bins, raclette], "de", "12:00", [bins.id])).toBe(
      "Heute: Raclette um 19:00.",
    );
    expect(sayToday([bins, raclette], "de", "22:30")).toBe("Heute: Müll.");
    expect(sayToday([bins], "de", "12:00", [bins.id])).toBe(
      "Deine Woche ist frei.",
    );
  });

  it.each([
    [
      "under today when it is due",
      "2026-12-23",
      1,
      "Heute bist du dran: Müll.",
    ],
    [
      "without its turn tomorrow",
      "2026-12-28",
      3,
      "Seit Montag bist du dran: Müll.",
    ],
    ["from its first missed day", "2026-12-21", 5, "Du bist noch dran: Müll."],
  ])("names a repeating chore once, %s", (_, startsOn, interval, expected) => {
    const chore = item("Müll", {
      startsOn,
      recurrence: { type: "daily", interval },
      memberIds: [ME],
    });
    expect(sayToday([chore], "de")).toBe(expected);
  });
});

const open = (name: string, overrides: Partial<OpenItem> = {}): OpenItem => ({
  id: ++lastId,
  name,
  categoryId: "other",
  claimedByGroupMemberId: null,
  ...overrides,
});

const list = (name: string, ...openItems: OpenItem[]) => ({
  id: name.length,
  name,
  openItems,
});

const sayLists = (lists: ReturnType<typeof list>[], locale: Locale) =>
  listSentences(lists, ME, undefined, translatorFor(locale)).map(({ words }) =>
    text(words),
  );

describe("the sentences about the lists", () => {
  it.each([
    [[], "Es fehlt nichts.", "Nothing is missing."],
    [["Äpfel"], "Es fehlt noch: Äpfel.", "You need Äpfel."],
    [["3 Äpfel"], "Es fehlt noch: 3 Äpfel.", "You need 3 Äpfel."],
    [
      ["Milch", "Brot"],
      "Es fehlen Milch und Brot.",
      "You need Milch and Brot.",
    ],
    [
      ["Milch", "Brot", "Eier"],
      "Es fehlen Milch, Brot und Eier.",
      "You need Milch, Brot and Eier.",
    ],
    [
      ["Milch", "Brot", "Eier", "Reis"],
      "Es fehlen Milch, Brot, Eier und Reis.",
      "You need Milch, Brot, Eier and Reis.",
    ],
    [
      ["Milch", "Brot", "Eier", "Reis", "Tee"],
      "Es fehlen Milch, Brot, Eier und 2 weitere.",
      "You need Milch, Brot, Eier and 2 more.",
    ],
    [
      ["Donaudampfschifffahrtsgesellschaftskapitänsmützenhalter"],
      "Es fehlt noch: Donaudampfschifffahrtsgesellschaftskapitänsmü…",
      "You need Donaudampfschifffahrtsgesellschaftskapitänsmü…",
    ],
  ])("%j", (names, de, en) => {
    const lists = [list("Einkauf", ...names.map((name) => open(name)))];
    expect(sayLists(lists, "de")).toEqual([de]);
    expect(sayLists(lists, "en")).toEqual([en]);
  });

  const market = list("Baumarkt", ...["Dübel", "Farbe"].map((n) => open(n)));
  const food = list("Einkauf", open("Milch"));

  it("gives each list its own sentence, in the order of the app", () => {
    expect(sayLists([food, market], "de")).toEqual([
      "Auf „Einkauf“ fehlt noch: Milch.",
      "Auf „Baumarkt“ fehlen Dübel und Farbe.",
    ]);
    expect(sayLists([food, market], "en")).toEqual([
      "On Einkauf you need Milch.",
      "On Baumarkt you need Dübel and Farbe.",
    ]);
    expect(sayLists([], "de")).toEqual([]);
  });

  it("names two lists and sends the others to the overview", () => {
    const party = list("Party", open("Sekt"));
    const sentences = listSentences(
      [food, market, party],
      ME,
      undefined,
      translatorFor("de"),
    );
    expect(sentences).toHaveLength(3);
    expect(sentences[2]).toMatchObject({
      listId: food.id,
      opensOverview: true,
    });
    expect(sayLists([food, market, party], "de")[2]).toBe(
      "Und auf einer weiteren Liste.",
    );
    expect(sayLists([food, market, party, party], "en")[2]).toBe(
      "And on 2 more lists.",
    );
  });

  it("starts with the list you used last, also when nothing is missing", () => {
    const listIds = (lists: ReturnType<typeof list>[], lastUsedId: number) =>
      listSentences(lists, ME, lastUsedId, translatorFor("de")).map(
        ({ listId }) => listId,
      );
    const empty = [list("Party"), list("Edeka 2")];
    expect(listIds(empty, "Edeka 2".length)).toEqual(["Edeka 2".length]);
    expect(listIds(empty, 99)).toEqual(["Party".length]);
    expect(listIds([food, market], market.id)).toEqual([market.id, food.id]);
  });

  it("leaves out what a flatmate gets, but not what you get", () => {
    const annas = open("Tofu", { claimedByGroupMemberId: 2 });
    const mine = open("Brot", { claimedByGroupMemberId: ME });
    expect(sayLists([list("Einkauf", annas, mine)], "de")).toEqual([
      "Es fehlt noch: Brot.",
    ]);
  });

  it("speaks for all lists when flatmates get everything on several", () => {
    const claimed = (name: string) => open(name, { claimedByGroupMemberId: 2 });
    const lists = [
      list("Einkauf", claimed("Käse")),
      list("Baumarkt", claimed("Dübel")),
    ];
    expect(sayLists(lists, "de")).toEqual([
      "Was auf den Listen steht, besorgt schon jemand.",
    ]);
    expect(sayLists(lists, "en")).toEqual([
      "Someone is already getting everything on the lists.",
    ]);
  });

  it("names what flatmates get, but nobody, and opens that list", () => {
    const claimed = ["Käse", "Hafermilch"].map((name) =>
      open(name, { claimedByGroupMemberId: 2 }),
    );
    const lists = [list("Party"), list("Einkauf", ...claimed)];
    expect(
      listSentences(lists, ME, undefined, translatorFor("de"))[0]?.listId,
    ).toBe("Einkauf".length);
    expect(sayLists(lists, "de")).toEqual([
      "Käse und Hafermilch besorgt schon jemand.",
    ]);
    expect(sayLists(lists, "en")).toEqual([
      "Someone is already getting Käse and Hafermilch.",
    ]);
  });
});

const sayMonth = (
  current: number[],
  previous: number[],
  today: string,
  locale: Locale,
  alone = false,
) => {
  const t = translatorFor(locale);
  const sentence = monthSentence(
    { current, previous },
    today,
    { currency: "EUR", alone },
    t,
    locale,
  );
  return (
    sentence &&
    plainSpaces(
      t.markup(sentence.key, {
        ...sentence.values,
        b: (chunks) => chunks,
        line: () => (sentence.isCompared ? "~" : ""),
      }),
    ).replaceAll("  ", " ")
  );
};

const days = (count: number, first: number) => [
  first,
  ...new Array<number>(count - 1).fill(0),
];

describe("the sentence about the month", () => {
  it.each([
    [
      "more",
      [days(15, 43768), days(30, 40298), "2026-12-15"],
      "Im Dezember ~ habt ihr 437,68 € ausgegeben, 34,70 € mehr als um diese Zeit im November.",
      "In December ~ your household has spent €437.68, €34.70 more than this time in November.",
    ],
    [
      "less",
      [days(15, 1000), days(30, 3000), "2026-12-15"],
      "Im Dezember ~ habt ihr 10,00 € ausgegeben, 20,00 € weniger als um diese Zeit im November.",
      "In December ~ your household has spent €10.00, €20.00 less than this time in November.",
    ],
    [
      "the same",
      [days(15, 3000), days(30, 3000), "2026-12-15"],
      "Im Dezember ~ habt ihr 30,00 € ausgegeben, genauso viel wie um diese Zeit im November.",
      "In December ~ your household has spent €30.00, the same as this time in November.",
    ],
    [
      "a whole month once the last one is over by today's date",
      [days(31, 43768), days(30, 40298), "2026-12-31"],
      "Im Dezember ~ habt ihr 437,68 € ausgegeben, 34,70 € mehr als im November.",
      "In December ~ your household has spent €437.68, €34.70 more than in November.",
    ],
    [
      "nothing to compare with",
      [days(15, 3000), days(30, 0), "2026-12-15"],
      "Im Dezember habt ihr 30,00 € ausgegeben.",
      "In December your household has spent €30.00.",
    ],
    [
      "no comparison on the 3rd",
      [days(3, 3000), days(31, 1000), "2027-01-03"],
      "Im Januar habt ihr 30,00 € ausgegeben.",
      "In January your household has spent €30.00.",
    ],
    [
      "a comparison from the 4th",
      [days(4, 3000), days(31, 1000), "2027-01-04"],
      "Im Januar ~ habt ihr 30,00 € ausgegeben, 20,00 € mehr als um diese Zeit im Dezember.",
      "In January ~ your household has spent €30.00, €20.00 more than this time in December.",
    ],
    [
      "the first of a month",
      [[0], days(31, 43768), "2027-01-01"],
      "Im Januar habt ihr noch nichts ausgegeben, im Dezember waren es 437,68 €.",
      "Nothing spent in January yet. December came to €437.68.",
    ],
  ] satisfies [string, [number[], number[], string], string, string][])(
    "%s",
    (_, [current, previous, today], de, en) => {
      expect(sayMonth(current, previous, today, "de")).toBe(de);
      expect(sayMonth(current, previous, today, "en")).toBe(en);
    },
  );

  it("speaks to one person who lives alone", () => {
    expect(sayMonth([3000], days(31, 0), "2027-01-01", "de", true)).toBe(
      "Im Januar hast du 30,00 € ausgegeben.",
    );
    expect(sayMonth([3000], days(31, 0), "2027-01-01", "en", true)).toBe(
      "In January you've spent €30.00.",
    );
    expect(sayMonth([0], days(31, 3000), "2027-01-01", "de", true)).toBe(
      "Im Januar hast du noch nichts ausgegeben, im Dezember waren es 30,00 €.",
    );
  });

  it("leaves while nobody ever spent anything", () => {
    expect(sayMonth([0], days(31, 0), "2027-01-01", "de")).toBeNull();
  });
});
