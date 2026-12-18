import type { Messages } from "../../messages";

export const settings = {
  language: {
    title: "Sprache",
    description:
      "Wähle die Sprache, in der Flatsby in diesem Browser angezeigt wird.",
    system: "System",
  },
  sections: {
    group: "Gruppe",
    app: "App",
    legal: "Rechtliches",
  },
  groupSettingsHint: "Suchst du die Gruppeneinstellungen?",
  items: {
    appearance: "Darstellung",
    changeGroup: "Gruppe wechseln",
    profileSubtitle: "Dein Name und PayPal.me",
    analytics: "Analyse",
    enabled: "Aktiviert",
    disabled: "Deaktiviert",
    logout: "Abmelden",
    deleteAccount: "Konto löschen",
    exportData: "Meine Daten exportieren",
    rateApp: "Flatsby bewerten",
    eveningReminder: "Erinnerung am Vorabend",
    eveningReminderBlocked: "In den Telefoneinstellungen ausgeschaltet",
    updateNudge: "Update-Hinweis",
    updateNudgeOff: "Aus",
    updateNudgeMonthly: "Monatlich",
    updateNudgeVersion: "Je Version",
  },
  analytics: {
    title: "Analyse",
    usage: "Nutzungsanalyse",
    usageBody:
      "Welche Funktionen du nutzt, nie was du eingibst. Ausschalten, um zu widersprechen.",
    usageWebBody:
      "Welche Funktionen du nutzt, nie was du eingibst, im Web und in der App. Ausschalten, um zu widersprechen.",
    appOnly:
      "Die Analyse von Bildschirmen und App-Nutzung gibt es nur in der App.",
    consentSection: "Freiwillig, mit deiner Einwilligung",
    screens: "Bildschirme und App-Nutzung",
    screensBody:
      "Bildschirme, App-Starts und deren Dauer sowie Hinweise, die du siehst oder antippst. Nutzt eine ID auf diesem Gerät",
    footer:
      "Mit deinem Konto verknüpft. Absturzberichte werden immer gesendet. <link>Details</link>",
    sheetTitle: "Nutzung mit Flatsby teilen",
    sheetBody:
      "Freiwillig, mit deiner Einwilligung, um Probleme zu finden und zu beheben. Mit deinem Konto verknüpft über eine ID auf diesem Gerät. Nur an PostHog (Server in der EU, Zugriff aus den USA unter EU-Garantien möglich). Jederzeit in den Einstellungen widerrufbar. <link>Details</link>",
    screensKept:
      "Bildschirme, App-Starts und deren Dauer sowie Hinweise, die du siehst oder antippst. 12 Monate gespeichert",
    done: "Fertig",
    invite: "Hilf uns, Störendes zu beheben",
    inviteAction: "Nutzung teilen",
    dismiss: "Ausblenden",
    rightToObject:
      "<strong>Widerspruchsrecht:</strong> Wir erfassen, welche Funktionen du nutzt. Du kannst das in den Einstellungen ausschalten.",
  },
  theme: {
    light: "Hell",
    dark: "Dunkel",
    system: "System",
    toggle: "Design wechseln",
    current: "Design: {theme}",
  },
  appearance: {
    mode: "Modus",
    colors: "Farben",
    colorsDescription: "Die Farben, die Flatsby auf diesem Gerät nutzt.",
    accent: "Akzentfarbe",
    tint: "Hintergrundtönung",
    palettes: {
      default: "Flatsby",
      sand: "Sand",
      forest: "Wald",
      ocean: "Ozean",
      blossom: "Blüte",
      custom: "Individuell",
    },
  },
  profile: {
    displayName: "Anzeigename",
    displayNameDescription: "Ändere deinen Anzeigenamen.",
    userName: "Name",
    namePlaceholder: "Gib deinen Namen ein",
    saveChanges: "Änderungen speichern",
    success: "Gespeichert!",
    nameUpdated: "Dein Name wurde erfolgreich geändert.",
    changePhoto: "Foto ändern",
    removePhoto: "Foto entfernen",
    takePhoto: "Foto aufnehmen",
    choosePhoto: "Foto auswählen",
    photoFailed:
      "Dein Foto konnte nicht gespeichert werden. Bitte versuch es noch einmal.",
    cameraDenied:
      "Flatsby darf die Kamera nicht nutzen. Erlaube den Zugriff in deinen Einstellungen.",
    photoComingSoon: "Foto-Upload kommt bald!",
    avatarAlt: "Avatar von {name}",
    userAvatar: "Avatar",
    userDetails: "Profildetails",
    userDetailsDescription: "Ändere deinen Namen und dein Profilbild.",
    userNamePlaceholder: "Name eingeben",
    nameChanged: "Name erfolgreich geändert!",
    profilePicture: "Profilbild",
    uploadNew: "Neues hochladen",
    featureComingSoon: "Funktion kommt bald!",
  },
  payment: {
    title: "Geld bekommen",
    description:
      "Optional. So können dir Mitbewohner per PayPal Geld zurückgeben.",
    visibleTitle: "Für alle in deinen Gruppen sichtbar",
    visibleBody:
      "Alle Mitglieder deiner Gruppen sehen deinen PayPal.me-Namen beim Abrechnen.",
    paypal: "PayPal.me",
    paypalPlaceholder: "deinname",
    paypalHint: "Du kannst auch den ganzen Link einfügen.",
    paypalSignup: "Noch keinen PayPal.me-Link? Hier erstellen",
    saved: "PayPal.me-Name gespeichert.",
    removed: "PayPal.me-Name entfernt.",
    paypalInvalid: "Gib deinen PayPal.me-Namen ein, z. B. paypal.me/deinname.",
  },
  danger: {
    description:
      "Aktionen in diesem Bereich lassen sich nicht rückgängig machen. Sei bitte vorsichtig.",
    deleteAccount: "Konto löschen",
    deleteAccountDescription:
      "Wenn du dein Konto löschst, werden alle deine Daten dauerhaft entfernt, auch Einkaufslisten, Artikel und Kontoinformationen. Das lässt sich nicht rückgängig machen.",
    deleteMyAccount: "Mein Konto löschen",
    confirmationRequired: "Bestätigung erforderlich",
    typeEmail: "Gib zur Bestätigung deine E-Mail-Adresse ein:",
    emailPlaceholder: "E-Mail-Adresse eingeben",
    deleteForever: "Endgültig löschen",
    deletionFailed: "Löschen fehlgeschlagen",
    unknownError: "Ein unbekannter Fehler ist aufgetreten",
    deleteUser: "Konto löschen",
    cannotBeUndone: "Das lässt sich nicht rückgängig machen.",
    deleteUserWarning:
      "Dadurch werden dein Konto und alle zugehörigen Daten dauerhaft gelöscht. Gib zur Bestätigung unten deine E-Mail-Adresse <strong>{email}</strong> ein. Das lässt sich nicht rückgängig machen.",
  },
  passkeys: {
    title: "Passkeys",
    count: "{count} eingerichtet",
    none: "Schneller anmelden, ohne Code",
    description:
      "Anmelden per Fingerabdruck, Gesicht oder Displaysperre statt Code.",
    emptyTitle: "Noch kein Passkey",
    add: "Passkey hinzufügen",
    created: "Erstellt am {date}",
    unnamed: "Passkey",
    actions: "Passkey-Optionen",
    rename: "Umbenennen",
    namePlaceholder: "Name",
    removeTitle: "Passkey entfernen?",
    removeBody:
      "„{name}“ funktioniert danach nicht mehr für Flatsby. Lösch ihn auch in deinem Passwortmanager, sonst wird er dir weiter angeboten. Per E-Mail-Code kommst du immer rein.",
  },
  page: {
    title: "Einstellungen",
    dataTitle: "Deine Daten",
    dataDescription:
      "Lade eine Kopie deiner persönlichen Daten herunter (Art. 20 DSGVO)",
    exportData: "Meine Daten exportieren",
    exporting: "Wird exportiert...",
    exportFailed:
      "Deine Daten konnten nicht exportiert werden. Bitte versuche es erneut.",
  },
  validation: {
    nameRequired: "Der Name darf nicht leer sein",
    nameTooLong: "Der Name darf höchstens 256 Zeichen lang sein",
    emailInvalid: "Bitte gib eine gültige E-Mail-Adresse ein",
  },
} satisfies Messages["settings"];
