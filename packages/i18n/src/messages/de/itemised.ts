import type { Messages } from "../../messages";

export const itemised = {
  card: "Jahresbon {year}",
  cardHint: "Euer Jahr zusammen, Posten für Posten",
  title: "Jahresbon {year}.",
  start: "Los",
  next: "Weiter",
  back: "Zurück",
  close: "Schließen",
  progress: "Seite {current} von {total}",
  coverBody:
    "Euer Jahr zusammen, Posten für Posten. Am besten mit allen auf dem Sofa.",
  times: "{count}×",
  guess: {
    kicker: "Erst raten · {current} von {total}",
    items:
      "Wie viele Sachen habt ihr dieses Jahr von der Einkaufsliste abgehakt?",
    spent: "Wie viel habt ihr dieses Jahr zusammen ausgegeben?",
    chores: "Wie viele Aufgaben wurden dieses Jahr erledigt?",
    lockIn: "{value} tippen",
    lockedIn:
      "{count, plural, one {{names} hat getippt} other {{names} haben getippt}}",
    nobodyYet: "Noch hat niemand getippt",
    yours: "Dein Tipp: {value}",
    skip: "Überspringen",
    failed: "Dein Tipp wurde nicht gespeichert. Versuch es nochmal.",
  },
  reveal: {
    closest: "{name} lag am nächsten. Nur für die Ehre.",
    youClosest: "Du lagst am nächsten. Nur für die Ehre.",
    you: "Du",
  },
  items: {
    kicker: "Ihr habt abgehakt",
    body: "{count, plural, one {Sache} other {Sachen}} zusammen.",
    rest: "Alles andere",
  },
  anthem: {
    kicker: "Eure WG-Hymne",
    body: "Dieses Jahr {count, plural, one {# Mal} other {# Mal}} auf der Liste.",
    top: "Top 5",
  },
  type: {
    kicker: "Euer WG-Typ",
    crew: "Die {day}-{slot}-Crew",
    nightOwls: "Die Nachteulen",
    lastMinute: "Die Last-Minute-Crew",
    littleAndOften: "Wenig, aber oft",
    slots: {
      "0": "Morgen",
      "1": "Mittag",
      "2": "Nachmittag",
      "3": "Abend",
      "4": "Nacht",
    },
    slotLabels: {
      "0": "6–10",
      "1": "10–14",
      "2": "14–18",
      "3": "18–22",
      "4": "22–6",
    },
    crewBody: "{percent} von allem wurde an einem {day} abgehakt.",
    nightOwlsBody: "{percent} von allem wurde nach 22 Uhr abgehakt.",
    lastMinuteBody:
      "Die Hälfte von allem war {minutes, plural, one {# Minute} other {# Minuten}} nach dem Eintragen gekauft.",
    littleAndOftenBody: "Kein Tag sticht heraus. Jeden Tag ein bisschen.",
  },
  wait: {
    longest: "Längste Wartezeit",
    longestBody:
      "{count, plural, one {# Tag} other {# Tage}} auf der Liste. Steht immer noch drauf.",
    fastest: "Schnellste Rettung",
    fastestBody:
      "Eingetragen um {added}, weg um {done}. Da ist jemand gerannt.",
  },
  money: {
    kicker: "Zusammen ausgegeben",
    rest: "Alles andere",
    private: "Nur auf deinem Handy",
    yourShare: "Dein Anteil",
    settled: "Ausgeglichen",
    settledBody: "{count, plural, one {# Mal} other {# Mal}}, ohne Drama",
  },
  chores: {
    kicker: "Die WG lief von allein",
    body: "{count, plural, one {Aufgabe} other {Aufgaben}} erledigt.",
  },
  bookends: {
    first: "Das Erste auf der Liste {year}",
    latest: "Das Neueste auf der Liste",
    open: "noch offen",
    punchline: "Manche Dinge ändern sich nie.",
  },
  receipt: {
    title: "Jahresbon",
    people: "{count, plural, one {# Person} other {# Personen}}",
    ticked: "Abgehakt",
    spent: "Zusammen ausgegeben",
    settled: "Ausgeglichen",
    chores: "Aufgaben erledigt",
    longestWait: "Längste Wartezeit",
    days: "{count} T",
    type: "WG-Typ",
    total: "Summe",
    oneYear: "1 Jahr",
    thanks: "Danke, dass ihr bei uns wohnt",
    share: "Teilen",
    save: "Sichern",
    shareFailed: "Der Bon konnte nicht geteilt werden.",
  },
} satisfies Messages["itemised"];
