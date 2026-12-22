import type { Messages } from "../../messages";

export const legal = {
  tableOfContents: "Inhaltsverzeichnis",
  version: "Version {version} · Zuletzt aktualisiert: {date}",
  index: {
    metaTitle: "Rechtliches - Flatsby",
    metaDescription: "Rechtliche Informationen zu Flatsby",
    heading: "Rechtliche Informationen",
    intro:
      "Wichtige rechtliche Dokumente und Richtlinien für die Nutzung von Flatsby",
    terms: "Die Regeln und Richtlinien für die Nutzung von Flatsby",
    privacy: "Wie wir Ihre Daten erheben, verwenden und schützen",
    legalNotice: "Impressum nach deutschem Recht",
  },
  terms: {
    metaTitle: "Nutzungsbedingungen - Flatsby",
    metaDescription: "Nutzungsbedingungen für Flatsby",
    title: "Nutzungsbedingungen",
    lastUpdated: "Oktober 2026",
    toc: {
      acceptance: "Annahme der Bedingungen",
      description: "Beschreibung des Dienstes",
      accounts: "Nutzerkonten",
      conduct: "Verhalten der Nutzer",
      content: "Inhalte der Nutzer",
      termination: "Beendigung",
      disclaimer: "Gewährleistungsausschluss",
      liability: "Haftungsbeschränkung",
      changes: "Änderungen der Bedingungen",
      contact: "Kontakt",
    },
    acceptance:
      "Indem Sie Flatsby („der Dienst“) aufrufen oder nutzen, erklären Sie sich mit diesen Nutzungsbedingungen einverstanden. Wenn Sie mit diesen Bedingungen nicht einverstanden sind, nutzen Sie den Dienst bitte nicht.",
    description: {
      intro:
        "Flatsby ist eine gemeinschaftliche Anwendung zur Haushaltsorganisation, mit der Nutzer:",
      lists: "gemeinsame Einkaufslisten erstellen und verwalten",
      expenses: "Ausgaben unter Haushaltsmitgliedern erfassen und aufteilen",
      groups: "Haushaltsgruppen organisieren",
      ai: "KI-gestützte Unterstützung für Aufgaben im Haushalt nutzen",
    },
    accounts: {
      intro:
        "Um den Dienst zu nutzen, müssen Sie ein Konto erstellen, indem Sie sich per E-Mail-Code, mit Google oder mit Apple anmelden. Sie sind verantwortlich für:",
      security: "die Sicherheit Ihrer Zugangsdaten",
      activities: "alle Aktivitäten, die über Ihr Konto erfolgen",
      notify:
        "die unverzügliche Benachrichtigung über jeden unbefugten Zugriff",
      age: "Sie müssen mindestens 16 Jahre alt sein, um ein Konto zu erstellen und den Dienst zu nutzen.",
    },
    conduct: {
      intro: "Sie verpflichten sich, Folgendes zu unterlassen:",
      unlawful: "den Dienst für rechtswidrige Zwecke zu nutzen",
      harass:
        "andere Nutzer zu belästigen, zu beleidigen oder ihnen zu schaden",
      access:
        "zu versuchen, sich unbefugten Zugriff auf den Dienst oder seine Systeme zu verschaffen",
      malware: "Malware, Viren oder anderen schädlichen Code zu übertragen",
      disrupt:
        "die Integrität oder Leistungsfähigkeit des Dienstes zu beeinträchtigen oder zu stören",
      privacy: "die Privatsphäre anderer Nutzer zu verletzen",
    },
    content: {
      license:
        "Sie behalten das Eigentum an allen Inhalten, die Sie an den Dienst übermitteln (Einkaufslisten, Ausgaben, Gruppennamen usw.). Mit der Übermittlung von Inhalten räumen Sie uns eine Lizenz ein, diese Inhalte ausschließlich zu dem Zweck zu nutzen, zu speichern und zu verarbeiten, Ihnen den Dienst bereitzustellen.",
      responsibility:
        "Sie sind allein für die von Ihnen übermittelten Inhalte verantwortlich und müssen sicherstellen, dass diese weder Gesetze noch Rechte Dritter verletzen.",
    },
    termination: {
      delete:
        "Sie können Ihr Konto jederzeit in den Einstellungen der App löschen. Wir können Ihr Konto sperren oder kündigen, wenn Sie gegen diese Bedingungen verstoßen.",
      effect:
        "Mit der Beendigung erlischt Ihr Recht zur Nutzung des Dienstes sofort. Wir können bestimmte Daten aufbewahren, soweit dies gesetzlich vorgeschrieben ist oder berechtigten geschäftlichen Zwecken dient.",
    },
    disclaimer:
      "DER DIENST WIRD „WIE BESEHEN“ UND „WIE VERFÜGBAR“ BEREITGESTELLT, OHNE AUSDRÜCKLICHE ODER STILLSCHWEIGENDE GEWÄHRLEISTUNG JEGLICHER ART, EINSCHLIESSLICH, ABER NICHT BESCHRÄNKT AUF STILLSCHWEIGENDE GEWÄHRLEISTUNGEN DER MARKTGÄNGIGKEIT, DER EIGNUNG FÜR EINEN BESTIMMTEN ZWECK UND DER NICHTVERLETZUNG VON RECHTEN DRITTER.",
    liability:
      "SOWEIT GESETZLICH ZULÄSSIG, HAFTEN FLATSBY UND SEIN BETREIBER IN KEINEM FALL FÜR INDIREKTE, BEILÄUFIGE, BESONDERE, FOLGE- ODER STRAFSCHÄDEN ODER FÜR ENTGANGENE GEWINNE ODER UMSÄTZE, GLEICH OB DIREKT ODER INDIREKT ENTSTANDEN, ODER FÜR DEN VERLUST VON DATEN, NUTZUNGSMÖGLICHKEITEN, GOODWILL ODER ANDEREN IMMATERIELLEN VERLUSTEN.",
    changes:
      "Wir behalten uns vor, diese Bedingungen jederzeit zu ändern. Über wesentliche Änderungen informieren wir Sie, indem wir die neuen Bedingungen auf dieser Seite veröffentlichen und das Datum „Zuletzt aktualisiert“ anpassen. Wenn Sie den Dienst nach solchen Änderungen weiter nutzen, gilt dies als Annahme der neuen Bedingungen.",
    contact: {
      intro:
        "Wenn Sie Fragen zu diesen Bedingungen haben, kontaktieren Sie uns unter:",
      email: "<strong>E-Mail:</strong> support@flatsby.com",
    },
  },
  privacy: {
    metaTitle: "Datenschutzerklärung - Flatsby",
    metaDescription: "Datenschutzerklärung für Flatsby",
    title: "Datenschutzerklärung",
    lastUpdated: "Dezember 2026",
    toc: {
      controller: "Verantwortlicher",
      collected: "Welche Daten wir verarbeiten",
      basis: "Zwecke und Rechtsgrundlagen",
      sharing: "Empfänger",
      retention: "Speicherdauer",
      rights: "Ihre Rechte",
      objection: "Ihr Widerspruchsrecht",
      international: "Übermittlung in Drittländer",
      children: "Kinder",
      changes: "Änderungen",
    },
    country: "Deutschland",
    emailLine: "E-Mail: support@flatsby.com",
    controller: "Verantwortlich ist:",
    account: {
      heading: "Konto",
      intro:
        "Aus der Anmeldung (per E-Mail-Code, Google oder Apple) und aus Ihrem Konto speichern wir:",
      name: "Ihren Namen",
      email: "Ihre E-Mail-Adresse",
      picture:
        "Ihr Profilbild, von Google oder ein Foto, das Sie hochladen. Ein hochgeladenes Foto speichern wir bei unserem Hosting-Anbieter Vercel und zeigen es den Mitgliedern Ihrer Gruppen und allen, die einen Einladungslink einer Ihrer Gruppen öffnen",
      identifier:
        "Ihre Konto-ID bei Google oder Apple, wenn Sie sich damit anmelden",
      passkeys:
        "Für jeden Passkey den öffentlichen Schlüssel, einen Namen und das Erstelldatum; der private Schlüssel bleibt auf Ihrem Gerät oder in Ihrem Passwortmanager",
      aiUsage:
        "Wie viel KI Sie pro Monat genutzt haben, für das Fair-Use-Limit",
      uploads:
        "Wie viele Fotos Sie in den letzten 30 Tagen pro Tag hochgeladen haben, für das Upload-Limit",
      payment:
        "Wenn Sie ihn hinterlegen: den PayPal.me-Namen, über den Sie Geld bekommen",
    },
    userContent: {
      heading: "Ihre Inhalte",
      intro: "Was Sie in Flatsby anlegen:",
      lists: "Einkaufslisten und Artikel",
      expenses: "Ausgaben und Ausgleichszahlungen",
      calendar: "Kalendereinträge und Aufgaben",
      groups: "Gruppen und ihre Mitglieder",
    },
    technical: {
      heading: "Technische Daten",
      intro: "Automatisch erhoben:",
      website: "Website:",
      websiteIp: "IP-Adresse und Browserangaben",
      websiteViews:
        "Aufgerufene Seiten, verweisende Website und Kampagnenangaben; im angemeldeten Zustand Ihre Aktionen sowie Abrufe Ihrer Daten und deren Dauer",
      websiteSession:
        "Im angemeldeten Zustand: ein Sitzungscookie und Anmeldesitzungen (IP-Adresse, Browser)",
      mobile: "App:",
      mobileIp: "IP-Adresse und ungefährer Standort (Land, Stadt)",
      mobileDevice:
        "Gerätetyp, Betriebssystem und App-Version; mit Ihrer Einwilligung eine zufällige Geräte-ID",
      mobileViews:
        "Ihre Aktionen sowie Abrufe Ihrer Daten und deren Dauer; mit Ihrer Einwilligung aufgerufene Bildschirme, gesehene oder angetippte Hinweise, die Startdauer der App und die Menge der zwischengespeicherten Daten",
      errors: "Fehlerberichte, vereinzelt mit von Ihnen eingegebenen Inhalten",
    },
    basis: {
      contract:
        "<strong>Vertragserfüllung (Art. 6 Abs. 1 lit. b DSGVO):</strong> Bereitstellung von Flatsby, einschließlich der automatischen KI-Kategorisierung und des Scannens von Belegen",
      consent:
        "<strong>Einwilligung (Art. 6 Abs. 1 lit. a DSGVO, § 25 Abs. 1 TDDDG):</strong> Bildschirm- und Startanalyse in der App, einschließlich der dafür genutzten Geräte-ID",
      interests:
        "<strong>Berechtigte Interessen (Art. 6 Abs. 1 lit. f DSGVO):</strong> sicherer Betrieb der Website; Nutzungsanalyse Ihrer Aktionen und Datenabrufe auf der Website und in der App, um zu verstehen, wie Menschen Flatsby finden und nutzen und wie schnell es läuft; Fehlerberichte, um Fehler zu beheben (in der App, ohne etwas auf Ihrem Gerät zu speichern, § 25 Abs. 2 Nr. 2 TDDDG); KI-Nutzungsdaten, um die Kosten zu kontrollieren; Anmeldesitzungen, um Ihr Konto zu schützen; Anmeldeversuche pro IP-Adresse und pro E-Mail-Adresse (gehasht) zählen, um Missbrauch zu verhindern",
      obligations:
        "<strong>Rechtliche Verpflichtung (Art. 6 Abs. 1 lit. c DSGVO):</strong> Aufbewahrung von Rechnungen und Zahlungsbelegen nach Steuer- und Handelsrecht",
      required:
        "Gesetzlich sind Sie nicht verpflichtet, uns Daten bereitzustellen. Ohne Ihre E-Mail-Adresse und, wenn Sie sich mit Google oder Apple anmelden, Ihre Konto-ID dort können wir kein Konto anlegen. Für die Nutzung von Flatsby ist die Analyse nicht erforderlich.",
    },
    groups: {
      heading: "Ihre Gruppen",
      body: "Mitglieder Ihrer Gruppen sehen Ihren Namen, Ihre E-Mail-Adresse, Ihr Profilbild und was Sie in der Gruppe anlegen. Wenn Sie einen PayPal.me-Namen hinterlegen, können sie ihn sehen, um Sie zu bezahlen.",
    },
    providers: {
      heading: "Dienstleister",
      neon: "<strong>Neon (Datenbank):</strong> Speichert unsere Daten in Frankfurt.",
      vercel:
        "<strong>Vercel (Hosting):</strong> Jede Anfrage läuft über Vercel, mit Ihrer IP-Adresse und Ihren Browserangaben. Unsere API läuft in Frankfurt; Seiten können von einem Standort in Ihrer Nähe ausgeliefert werden, auch außerhalb der EU. Hochgeladene Profilfotos werden von Vercels Servern geladen, daher sieht Vercel die IP-Adresse aller, die sie ansehen.",
      auth: "<strong>Google und Apple (Anmeldung):</strong> Bestätigen Ihre Identität. Google-Profilbilder werden von Googles Servern geladen, daher sieht Google die IP-Adresse aller, die sie ansehen (Art. 6 Abs. 1 lit. b DSGVO).",
      resend:
        "<strong>Resend (E-Mail):</strong> Verschickt Anmeldecodes und erhält dafür Ihre E-Mail-Adresse und den Code. Die E-Mails gehen von Irland aus; Protokolle und Metadaten speichert Resend in den USA.",
      billing:
        "<strong>RevenueCat (frühere In-App-Käufe):</strong> Ältere App-Versionen senden bei der Anmeldung Ihre Konto-ID an RevenueCat. Aktuelle Versionen verkaufen nichts und nutzen RevenueCat nicht.",
      expo: "<strong>Expo (App-Updates):</strong> Die App fragt bei den Servern von Expo nach Updates; diese erhalten Ihre IP-Adresse, App-Version und Plattform.",
      stores:
        "<strong>Apple App Store und Google Play:</strong> Vertreiben die App als eigene Verantwortliche nach ihren eigenen Datenschutzbestimmungen.",
      ai: "<strong>Typesafe AI und OpenAI (KI):</strong> Über das <gateway>Vercel AI Gateway</gateway> erhält Typesafe AI Artikelnamen und Ausgabenbeschreibungen für die automatische Kategorisierung. Wenn Sie einen Beleg scannen, erhält OpenAI das Foto oder PDF; es kann alles zeigen, was darauf steht, etwa die letzten Ziffern einer Karte oder Ihre Adresse. Beide arbeiten im Auftrag von Vercel, trainieren nicht mit den Daten und speichern sie nicht über die Antwort hinaus, außer ein Gesetz verlangt es; OpenAI kann sie außerdem zur Missbrauchserkennung aufbewahren. Wir speichern den Beleg nicht.",
      posthog:
        "<strong>PostHog (Analyse, Fehlerberichte):</strong> Speichert Daten in Frankfurt und erhält:",
      posthogWebsite:
        "<strong>Website, nicht angemeldet:</strong> Wir zählen Besuche ohne Cookies und ohne etwas auf Ihrem Gerät zu speichern. PostHog bildet aus Ihrer IP-Adresse und Ihren Browserangaben eine täglich wechselnde Besucher-ID und verwirft dann die IP-Adresse. Gespeichert werden diese ID, die aufgerufenen Seiten, die verweisende Website, Kampagnenangaben (utm-Parameter), ob Sie einen App-Store-Link anklicken oder sich registrieren, sowie Browser, Betriebssystem, Gerätetyp und Sprache. An einem anderen Tag können wir Sie nicht wiedererkennen, und wir verknüpfen Besuche nicht mit Ihrem Konto.",
      posthogServer:
        "<strong>Angemeldet (Web und App):</strong> Unser Server sendet jede Aktion sowie jeden Abruf Ihrer Daten durch App oder Website und dessen Dauer, mit Ihrer Konto-ID, Gruppe, Browser- oder Gerätetyp, Betriebssystem, App-Version und der verweisenden Seite, aber ohne Ihre Eingaben und ohne die abgerufenen Inhalte. Mit Ihrer Einwilligung in der App werden Aktionen aus der App zusätzlich mit der jeweiligen App-Sitzung verknüpft. Sie können das unter Einstellungen > Analyse ausschalten, in der App oder im Web.",
      posthogMobile:
        "<strong>App:</strong> Die App sendet immer Fehlerberichte mit Gerätetyp, Betriebssystem und App-Version, ohne eine ID auf Ihrem Gerät zu speichern. Nur mit Ihrer Einwilligung (Einstellungen > Analyse) speichert sie eine zufällige ID auf Ihrem Gerät und sendet die aufgerufenen Bildschirme, wann Sie die App öffnen, wie lange der Start dauert und wie viele Daten sie zwischengespeichert hat, und welche Hinweise Sie sehen oder antippen (etwa eine Einladung oder einen Update-Hinweis), jeweils verknüpft mit Ihrer Konto-ID. PostHog ermittelt aus Ihrer IP-Adresse Ihren ungefähren Standort und verwirft die IP-Adresse dann. Unter Android liest die App die Installationsquelle von Google Play nur aus, um einen Einladungslink zu öffnen; sie geht nicht an PostHog.",
      posthogAi:
        "Außerdem senden wir KI-Nutzungsdaten (Modell, Tokens, Antwortzeit, Kosten), nie Prompts oder Antworten. Siehe die <link>Datenschutzerklärung von PostHog</link>.",
    },
    retention: {
      intro:
        "Wir speichern Ihre Daten, solange Ihr Konto besteht. Wenn Sie es löschen:",
      personal:
        "werden Ihr Konto und Ihr Profil sofort aus unserer Datenbank gelöscht",
      content:
        "können Artikel und Ausgaben, die Sie angelegt haben, anonymisiert für die anderen Gruppenmitglieder erhalten bleiben",
      outro:
        "Backups werden nach einem kurzen Wiederherstellungszeitraum überschrieben. Anmeldesitzungen werden beim Abmelden gelöscht, spätestens mit Ihrem Konto. Anmeldecodes gelten 5 Minuten; Zähler für Anmeldeversuche werden nach Ablauf ihres Zeitfensters von höchstens einer Stunde gelöscht. Zähler für Foto-Uploads, auch die eines gelöschten Kontos, werden beim nächsten Foto-Upload gelöscht, sobald sie älter als 30 Tage sind. PostHog löscht Analyseereignisse nach 12 Monaten. Ihr Profil bei PostHog und Ihre Kundendaten bei RevenueCat sowie bei Autumn (bis November 2026 unser Abrechnungsanbieter) bleiben nach der Kontolöschung bestehen, bis Sie uns um Löschung bitten. Rechnungen und Zahlungsbelege bewahren wir auf, solange Steuer- und Handelsrecht es verlangen (bis zu 10 Jahre).",
    },
    rights: {
      access: "<strong>Auskunft:</strong> eine Kopie Ihrer Daten erhalten",
      rectification:
        "<strong>Berichtigung:</strong> falsche Daten korrigieren lassen",
      erasure: "<strong>Löschung:</strong> Ihre Daten löschen lassen",
      restriction:
        "<strong>Einschränkung:</strong> die Verarbeitung einschränken lassen",
      portability:
        "<strong>Datenübertragbarkeit:</strong> Ihre Daten in einem maschinenlesbaren Format erhalten",
      object: "<strong>Widerspruch:</strong> siehe Ihr Widerspruchsrecht",
      withdraw:
        "<strong>Widerruf:</strong> eine Einwilligung jederzeit widerrufen, für die App-Analyse unter Einstellungen > Analyse, sonst per E-Mail; die Verarbeitung bis dahin bleibt rechtmäßig. Schreiben Sie uns, wenn wir die mit Ihrer Einwilligung erhobenen Daten löschen sollen",
      exercise:
        "Nutzen Sie „Meine Daten exportieren“ oder die Kontolöschung in den Einstellungen, oder schreiben Sie an support@flatsby.com. Sie können sich außerdem bei einer Datenschutz-Aufsichtsbehörde beschweren, insbesondere an Ihrem Wohn- oder Arbeitsort. Für uns zuständig ist der Hessische Beauftragte für Datenschutz und Informationsfreiheit (HBDI), <link>datenschutz.hessen.de</link>.",
    },
    objection: {
      intro:
        "Soweit wir uns auf berechtigte Interessen stützen, können Sie aus Gründen, die sich aus Ihrer besonderen Situation ergeben, jederzeit widersprechen (Art. 21 DSGVO). Bei der Analyse brauchen Sie keinen Grund anzugeben.",
      signedIn:
        "<strong>Angemeldet:</strong> Schalten Sie die Nutzungsanalyse unter Einstellungen > Analyse aus, in der App oder im Web, oder schreiben Sie an support@flatsby.com. Wir beenden dann die Nutzungsanalyse für Ihr Konto. Die Bildschirm- und Startanalyse, die Sie in der App erlaubt haben, bleibt an, bis Sie sie dort ausschalten. Fehlerberichte und KI-Nutzungsdaten (Modell, Tokens, Kosten) senden wir weiter, um Fehler zu beheben und Kosten zu kontrollieren; dem können Sie per E-Mail widersprechen.",
      visitor:
        "<strong>Nicht angemeldet:</strong> Wir können Sie nicht wiedererkennen. Aktivieren Sie daher Global Privacy Control oder Do Not Track in Ihrem Browser. Dann zählen wir Ihre Besuche nicht.",
    },
    international:
      "Vercel, OpenAI, Typesafe AI, Google, Apple, Neon, PostHog, RevenueCat, Autumn, Resend und Expo sind US-Unternehmen; Daten können daher in die USA gelangen. Für Anbieter, die nach dem EU-US Data Privacy Framework zertifiziert sind, gilt der Angemessenheitsbeschluss der EU-Kommission (Art. 45 DSGVO). Typesafe AI (selbst nicht zertifiziert) und OpenAI erhalten Daten nur über Vercel, das sie nach dem Framework nur unter gleichem vertraglichen Schutz weitergeben darf. PostHog ist zertifiziert und hat mit uns zusätzlich die EU-Standardvertragsklauseln vereinbart (Art. 46 Abs. 2 lit. c DSGVO); eine Kopie erhalten Sie auf Anfrage.",
    children:
      "Flatsby richtet sich nicht an Kinder unter 16 Jahren. Wenn Sie glauben, dass ein Kind uns Daten gegeben hat, kontaktieren Sie uns.",
    changes:
      "Wir passen diese Datenschutzerklärung an, wenn sich unsere Verarbeitung ändert. Über wesentliche Änderungen informieren wir Sie zusätzlich in Flatsby.",
  },
  legalNotice: {
    metaTitle: "Impressum - Flatsby",
    metaDescription: "Impressum für Flatsby nach deutschem Recht",
    title: "Impressum",
    subtitle: "Angaben gemäß § 5 DDG (Digitale-Dienste-Gesetz)",
    country: "Deutschland",
    provider: "Diensteanbieter",
    contact: {
      heading: "Kontakt",
      phone: "<strong>Telefon:</strong> +49 15679 769941",
      email: "<strong>E-Mail:</strong> <link>support@flatsby.com</link>",
    },
    responsible: {
      heading: "Verantwortlich für den Inhalt",
      body: "Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV (Medienstaatsvertrag):",
    },
    dispute: {
      heading: "Verbraucherstreitbeilegung",
      body: "Wir sind nicht bereit oder verpflichtet, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen.",
    },
    contentLiability: {
      heading: "Haftung für Inhalte",
      own: "Als Diensteanbieter sind wir gemäß § 7 Abs. 1 DDG (Digitale-Dienste-Gesetz) für eigene Inhalte auf diesen Seiten verantwortlich. Nach §§ 8 bis 10 DDG sind wir als Diensteanbieter jedoch nicht verpflichtet, übermittelte oder gespeicherte fremde Informationen zu überwachen oder nach Umständen zu forschen, die auf eine rechtswidrige Tätigkeit hinweisen.",
      removal:
        "Verpflichtungen zur Entfernung oder Sperrung der Nutzung von Informationen nach den allgemeinen Gesetzen bleiben hiervon unberührt. Eine diesbezügliche Haftung ist jedoch erst ab dem Zeitpunkt der Kenntnis einer konkreten Rechtsverletzung möglich. Bei Bekanntwerden entsprechender Rechtsverletzungen werden wir diese Inhalte umgehend entfernen.",
    },
    linkLiability: {
      heading: "Haftung für Links",
      external:
        "Unser Angebot enthält Links zu externen Websites Dritter, auf deren Inhalte wir keinen Einfluss haben. Deshalb können wir für diese fremden Inhalte auch keine Gewähr übernehmen. Für die Inhalte der verlinkten Seiten ist stets der jeweilige Anbieter oder Betreiber der Seiten verantwortlich. Die verlinkten Seiten wurden zum Zeitpunkt der Verlinkung auf mögliche Rechtsverstöße überprüft. Rechtswidrige Inhalte waren zum Zeitpunkt der Verlinkung nicht erkennbar.",
      control:
        "Eine permanente inhaltliche Kontrolle der verlinkten Seiten ist jedoch ohne konkrete Anhaltspunkte einer Rechtsverletzung nicht zumutbar. Bei Bekanntwerden von Rechtsverletzungen werden wir derartige Links umgehend entfernen.",
    },
    copyright: {
      heading: "Urheberrecht",
      works:
        "Die durch die Seitenbetreiber erstellten Inhalte und Werke auf diesen Seiten unterliegen dem deutschen Urheberrecht. Die Vervielfältigung, Bearbeitung, Verbreitung und jede Art der Verwertung außerhalb der Grenzen des Urheberrechts bedürfen der schriftlichen Zustimmung des jeweiligen Autors bzw. Erstellers. Downloads und Kopien dieser Seite sind nur für den privaten, nicht kommerziellen Gebrauch gestattet.",
      thirdParty:
        "Soweit die Inhalte auf dieser Seite nicht vom Betreiber erstellt wurden, werden die Urheberrechte Dritter beachtet. Insbesondere werden Inhalte Dritter als solche gekennzeichnet. Sollten Sie trotzdem auf eine Urheberrechtsverletzung aufmerksam werden, bitten wir um einen entsprechenden Hinweis. Bei Bekanntwerden von Rechtsverletzungen werden wir derartige Inhalte umgehend entfernen.",
    },
  },
} satisfies Messages["legal"];
