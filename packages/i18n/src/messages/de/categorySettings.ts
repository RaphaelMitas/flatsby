import type { Messages } from "../../messages";

export const categorySettings = {
  title: "Kategorien",
  settingsRow: "Kategorien",
  editLink: "Kategorien bearbeiten",
  kinds: {
    shopping: "Einkauf",
    expense: "Ausgaben",
  },
  add: "Kategorie hinzufügen",
  newTitle: "Neue Kategorie",
  editTitle: "Kategorie bearbeiten",
  yours: "Eure Kategorien",
  hiddenSection: "Ausgeblendet",
  subcategories: {
    title: "Unterkategorien",
    add: "Unterkategorie hinzufügen",
    newTitle: "Neue Unterkategorie",
    editTitle: "Unterkategorie bearbeiten",
    count:
      "{count, plural, =0 {Keine Unterkategorien} one {# Unterkategorie} other {# Unterkategorien}}",
  },
  builtinHint:
    "Wenn du eine Kategorie änderst, ändert sie sich für die ganze WG, auch bei allem, was schon darin einsortiert ist.",
  form: {
    name: "Name",
    namePlaceholder: "Drogerie",
    description: "Beschreibung",
    descriptionPlaceholder: "Was hier reingehört",
    descriptionHint:
      "Steht bei der Kategorieauswahl und hilft beim automatischen Einsortieren.",
    icon: "Symbol",
    color: "Farbe",
    hidden: "Ausblenden",
    hiddenHint:
      "Ausgeblendete Kategorien werden nicht mehr angeboten. Was schon darin einsortiert ist, bleibt.",
    save: "Speichern",
    create: "Hinzufügen",
    reset: "Auf Standard zurücksetzen",
  },
  validation: {
    nameRequired: "Gib ihr einen Namen",
    nameTooLong: "Der Name ist zu lang",
    descriptionTooLong: "Die Beschreibung ist zu lang",
    iconRequired: "Wähle ein Symbol",
    colorRequired: "Wähle eine Farbe",
  },
  errors: {
    limitReached:
      "Hier passen bis zu {max} eigene Kategorien rein. Blende eine aus, um eine neue anzulegen.",
    saveFailed:
      "Die Kategorie konnte nicht gespeichert werden. Versuch es nochmal.",
  },
  colors: {
    red: "Rot",
    orange: "Orange",
    amber: "Bernstein",
    yellow: "Gelb",
    lime: "Limette",
    green: "Grün",
    emerald: "Smaragd",
    teal: "Petrol",
    cyan: "Cyan",
    sky: "Himmelblau",
    blue: "Blau",
    indigo: "Indigo",
    violet: "Violett",
    purple: "Lila",
    fuchsia: "Fuchsia",
    pink: "Pink",
    rose: "Rosa",
    gray: "Grau",
    zinc: "Zink",
  },
} satisfies Messages["categorySettings"];
