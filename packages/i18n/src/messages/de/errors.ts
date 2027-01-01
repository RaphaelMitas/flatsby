import type { Messages } from "../../messages";

export const errors = {
  notFound: {
    invite:
      "Diese Einladung ist abgelaufen. Bitte jemanden in der Gruppe um eine neue.",
    adminMembership: "Admin-Mitgliedschaft nicht gefunden",
    calendarItem: "Kalendereintrag nicht gefunden",
    expense: "Ausgabe nicht gefunden",
    group: "Gruppe nicht gefunden",
    groupMember: "Mitglied nicht gefunden",
    groupMembership: "Mitgliedschaft nicht gefunden",
    pin: "Pinnwand-Eintrag nicht gefunden",
    shoppingList: "Einkaufsliste nicht gefunden",
    shoppingListItem: "Artikel nicht gefunden",
    user: "Nutzer nicht gefunden",
  },
  empty: {
    groupName: "Der Gruppenname darf nicht leer sein",
    shoppingListItemName: "Der Artikelname darf nicht leer sein",
    shoppingListName: "Der Name der Einkaufsliste darf nicht leer sein",
  },
  mustBeGroupMember: "Du musst Mitglied dieser Gruppe sein",
  notGroupMember: "Du bist kein Mitglied dieser Gruppe",
  mustBeAdmin: "Dafür musst du Admin sein",
  adminRequiredToChangeRoles: "Nur Admins können Rollen von Mitgliedern ändern",
  adminRequiredToAddMembers:
    "Nur Admins können Mitglieder zu dieser Gruppe hinzufügen",
  onlyAdminsRemoveMembers:
    "Nur Admins können andere Mitglieder entfernen. Du kannst nur dich selbst entfernen.",
  calendarDateNotScheduled: "Dieses Datum ist nicht mehr im Plan",
  calendarSeriesReplaced:
    "Ab diesem Datum gilt schon eine neuere Wiederholung. Bearbeite stattdessen diese.",
  calendarSeriesEnded:
    "Das würde schon vergangene Tage ändern. Leg stattdessen einen neuen Eintrag an.",
  calendarItemChanged:
    "Jemand anderes hat das gerade geändert. Öffne es erneut, um die Änderung zu sehen.",
  expenseChanged:
    "Jemand anderes hat gerade die Beträge dieser Ausgabe geändert. Beim Neuladen gehen deine Beträge verloren, deine anderen Änderungen bleiben.",
  cannotRemoveLastAdmin:
    "Der letzte Admin kann nicht aus der Gruppe entfernt werden",
  promoteAdminFirst:
    "Der letzte Admin kann nicht entfernt werden. Mach zuerst ein anderes Mitglied zum Admin.",
  noExpenseAccess: "Du hast keinen Zugriff auf diese Ausgabe",
  noShoppingListAccess: "Du hast keinen Zugriff auf diese Einkaufsliste",
  unauthorized: "Du musst angemeldet sein, um darauf zuzugreifen",
  invalidInviteCode: "Das ist kein gültiger Einladungscode",
  alreadyMember: "Diese Person ist bereits Mitglied der Gruppe",
  placeholderTaken: "Dieser Platz ist nicht mehr frei",
  placeholderNameTaken: "Jemand mit diesem Namen ist schon eingetragen",
  placeholderCannotBeAdmin: "Nur beigetretene Mitglieder können Admin sein",
  adminClaimCannotBeUndone:
    "Ein Admin kann nicht wieder zum Platzhalter werden",
  alreadyExists: "Das gibt es bereits",
  invalidReference: "Ungültiger Verweis auf zugehörige Daten",
  fieldRequired: "{field} ist erforderlich",
  invalidName: "Bitte gib einen gültigen Namen ein",
  photoNotJpeg: "Dieses Foto ist kein JPEG-Bild",
  monthNotShown: "Dieser Monat wird nicht mehr angezeigt",
  itemisedNotReady: "Euer Jahresbon ist noch nicht fertig",
  databaseFailed: "Datenbankvorgang fehlgeschlagen",
  serviceUnavailable: "Externer Dienst ({service}) ist gerade nicht erreichbar",
  unexpected:
    "Ein unerwarteter Fehler ist aufgetreten. Bitte versuch es später noch einmal.",
  updateRoleFailed: "Die Rolle konnte gerade nicht geändert werden",
  removeMemberFailed:
    "Das Mitglied konnte gerade nicht entfernt werden. Bitte versuch es noch einmal.",
  updateNameFailed:
    "Dein Name konnte gerade nicht geändert werden. Bitte versuch es noch einmal.",
  updatePhotoFailed:
    "Dein Foto konnte gerade nicht gespeichert werden. Bitte versuch es noch einmal.",
  tooManyPhotoUploads:
    "Du hast heute zu viele Fotos hochgeladen. Versuch es morgen noch einmal.",
  photoUploadsPaused:
    "Foto-Uploads sind gerade pausiert. Bitte versuch es später noch einmal.",
  updatePaypalHandleFailed:
    "Dein PayPal.me-Name konnte gerade nicht gespeichert werden. Bitte versuch es noch einmal.",
  updateConsentFailed:
    "Deine Einwilligung konnte gerade nicht gespeichert werden. Bitte versuch es noch einmal.",
  updateAnalyticsFailed:
    "Deine Analyse-Einstellungen konnten gerade nicht gespeichert werden. Bitte versuch es noch einmal.",
  exportDataFailed:
    "Deine Daten konnten gerade nicht exportiert werden. Bitte versuch es noch einmal.",
  outOfCredits:
    "Du hast die Belegscans für diesen Monat aufgebraucht. Am 1. sind sie wieder da.",
  creditCheckFailed:
    "Belegscan ist gerade nicht verfügbar. Bitte versuch es noch einmal.",
  groupAccessDenied: "Gruppe nicht gefunden oder kein Zugriff",
  groupNotFound: "Gruppe nicht gefunden",
  shoppingListNotFound: "Einkaufsliste nicht gefunden",
  itemNotFound: "Artikel nicht gefunden",
  expenseNotFound: "Ausgabe nicht gefunden",
  adminAccessRequired: "Dafür brauchst du Admin-Rechte",
} satisfies Messages["errors"];
