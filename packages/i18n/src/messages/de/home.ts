import type { Messages } from "../../messages";

export const home = {
  catLabel: "Flatsby-Katze",
  createGroup: "Gruppe erstellen",
  retry: "Erneut versuchen",
  somethingWentWrong: "Etwas ist schiefgelaufen",
  greeting: {
    morning: "Guten Morgen, {name}.",
    afternoon: "Hallo, {name}.",
    evening: "Guten Abend, {name}.",
  },
  nothingToBuy: "Nichts zu kaufen",
  open: "{count} offen",
  itemsBought: "{count, plural, one {Artikel gekauft} other {Artikel gekauft}}",
  choresDone:
    "{count, plural, one {Aufgabe erledigt} other {Aufgaben erledigt}}",
  firstDay: {
    expenses: {
      title: "Noch nichts ausgegeben",
      body: "Deine erste Ausgabe erscheint hier, und ab nächstem Monat der Vergleich.",
    },
    shopping: {
      title: "Noch nichts gekauft",
      body: "Was ihr abhakt, wird hier gezählt.",
    },
    calendar: {
      title: "Noch keine Aufgaben erledigt",
      body: "Erledigte Aufgaben werden hier gezählt.",
    },
  },
  pace: {
    less: "<b>{amount} weniger</b> als um diese Zeit im {month}",
    more: "<b>{amount} mehr</b> als um diese Zeit im {month}",
    same: "<b>Gleich viel</b> wie um diese Zeit im {month}",
  },
  sentence: {
    turn: "{when, select, today {Heute bist du dran} tomorrow {Morgen bist du dran} since {Seit {weekday} bist du dran} still {Du bist noch dran} other {Am {weekday} bist du dran}}: {things}.",
    day: "{when, select, today {Heute} tomorrow {Morgen} since {Seit {weekday} offen} still {Noch offen} other {Am {weekday}}}: {things}.",
    also: "Außerdem: {things}.",
    freeDay: "Heute steht für dich nichts an.",
    freeWeek: "Deine Woche ist frei.",
    at: "um",
    and: "und",
    more: "{count}\u00a0weitere",
    missing:
      "{count, plural, one {Es fehlt noch: {things}} other {Es fehlen {things}}}.",
    nothingMissing: "Es fehlt nichts.",
    andMore: "Und {count}\u00a0weitere.",
    missingOn:
      "Auf „{list}“ {count, plural, one {fehlt noch: {things}} other {fehlen {things}}}.",
    claimed: "{things} besorgt schon jemand.",
    allClaimed: "Was auf den Listen steht, besorgt schon jemand.",
    failed: "Nicht geladen: {what}.",
    moreLists:
      "Und auf {count, plural, one {einer weiteren Liste} other {# weiteren Listen}}.",
    firstDay:
      "{who, select, alone {Schreib} other {Schreibt}} auf, <list>was fehlt</list>, <calendar>was ansteht</calendar> und <expenses>{who, select, alone {was du bezahlst} other {was ihr bezahlt}}</expenses>. Dann steht hier jeden Morgen, was heute dran ist.",
    spent:
      "Im {month} <line></line> {who, select, alone {hast du} other {habt ihr}} <b>{total}</b> ausgegeben{pace, select, more {, <b>{amount} mehr</b> als {when} {previousMonth}} less {, <b>{amount} weniger</b> als {when} {previousMonth}} same {, <b>genauso viel</b> wie {when} {previousMonth}} other {}}.",
    wholeMonth: "im",
    monthSoFar: "um diese Zeit im",
    nothingSpent:
      "Im {month} {who, select, alone {hast du} other {habt ihr}} noch nichts ausgegeben, im {previousMonth} waren es <b>{total}</b>.",
  },
  cat: {
    sitting: "Du schaffst das.",
    peeking: "Fast geschafft.",
    asleep: "Fünf Minuten noch.",
    snore: "z",
  },
} satisfies Messages["home"];
