import type { Texts } from './index';

export const de: Texts = {
  title: 'Alpzen UI – React-Komponenten für ruhige, klare Produkte',
  description:
    'Kostenlose Open-Source-Komponenten für React, mit hellem und dunklem Theme, deinen Markenfarben und drei Dichten. Swiss made, und offen für alle, die mitgestalten und mitentwickeln.',
  skip: 'Zum Inhalt',
  nav: { main: 'Hauptnavigation', footer: 'Fusszeile', join: 'Mitmachen' },
  hero: {
    // With a hyphen that does not break.
    title: 'React‑Komponenten für ruhige, klare Produkte',
    lead: 'Kostenlos und Open Source, mit hellem und dunklem Theme, deinen Markenfarben und drei Dichten. Swiss made, und gleich hier zum Ausprobieren.',
    caption:
      'Der Pilatus, unser Hausberg. Theme, Marke und Dichte verändern auch die Karte. Höhendaten © swisstopo',
  },
  demoTitle: 'Beispiel zum Ausprobieren',
  layers: {
    title: 'Drei Schichten, die du trennen kannst',
    text: 'Jede Komponente besteht aus denselben drei Teilen. Nutze sie zusammen, oder ersetze den einen, der nicht passt.',
    button: 'Speichern',
    items: [
      {
        name: 'Verhalten',
        code: 'useButton',
        text: 'Zustand, Tastatur und Fokus, und alles, was ein Screenreader braucht.',
      },
      {
        name: 'Markup',
        code: 'renderButton',
        text: 'Die Elemente und ihre Slots. Tausche ein Icon aus, oder gleich das ganze Element.',
      },
      {
        name: 'Styles',
        code: 'useButtonStyles',
        text: 'Nur Design-Tokens, damit deine Marke überall ankommt. Lass sie weg, wenn du eigene Styles mitbringst.',
      },
    ],
  },
  reasons: {
    title: 'Weniger entscheiden, weniger flicken',
    items: [
      {
        title: 'Von Anfang an fertig',
        text: 'Helles und dunkles Theme, drei Dichten und Layouts von rechts nach links stecken in jeder Komponente. Du bringst deine Markenfarben mit, kein Designprojekt.',
      },
      {
        title: 'Auf dem Browser gebaut',
        text: 'Dialoge, Menüs und Toasts nutzen das native Dialog-Element und Popover. Du richtest keine Portale ein und kämpfst nicht mit dem z-index.',
      },
      {
        title: 'Für alle bedienbar',
        text: 'Tastatur, Fokus und Screenreader gehören zu jeder Komponente, und jedes Beispiel wird automatisch auf Barrierefreiheit geprüft.',
      },
      {
        title: 'Jung, und ehrlich dabei',
        text: 'Das ist Version 0.1. Sie ist in Chromium, Firefox und WebKit getestet, aber die API kann sich noch ändern. Brauchst du heute etwas Grosses und Bewährtes, nimm Fluent UI.',
      },
    ],
  },
  code: {
    title: 'Ein Provider, dann Komponenten',
    first:
      'Der Provider trägt Theme, Dichte und Schreibrichtung. Mit einem zweiten darin änderst du sie für einen Teil der Seite.',
    second:
      'Kennst du Fluent UI React v9, kommt dir das meiste bekannt vor: Slots, Design-Tokens und makeStyles folgen denselben Mustern.',
    link: 'Alle Komponenten ansehen',
  },
  maker: {
    title: 'Swiss made, bei Luzern',
    text: 'Alpzen UI wird von Tim Flavio Ineichen gestaltet und entwickelt, Software Engineer und Architekt aus der Region Luzern. Dahinter steht derselbe Wunsch wie hinter dem Namen: etwas Ruhe der Alpen für Software, die Menschen den ganzen Tag nutzen.',
    role: 'Entwickelt Alpzen UI',
    link: 'Mehr über Tim',
  },
  join: {
    title: 'Bau mit',
    text: 'Eine junge Library wird von denen geprägt, die früh dabei sind. Du musst nicht alles kennen, eine gute Idee reicht.',
    designers: {
      title: 'Für Design',
      text: 'Es gibt noch kein Figma-Kit und kein Icon-Set. Denkst du gern in Systemen, könnte beides deinen Namen tragen.',
      points: [
        'Das Figma-Kit starten',
        'Die ersten Icons zeichnen',
        'Sagen, wo das Design nicht stimmt',
      ],
      action: 'Tim schreiben',
      subject: 'Alpzen UI: gemeinsam gestalten',
    },
    developers: {
      title: 'Für Entwicklung',
      text: 'Combobox, Drawer, Slider, Tree und ein Date Picker fehlen noch. Die Anleitung zeigt, wie eine Komponente entsteht.',
      points: [
        'Eine Komponente übernehmen',
        'Die Library in deiner App testen',
        'Melden, was nicht geht',
      ],
      action: 'Auf GitHub vorschlagen',
      guide: 'Anleitung lesen',
    },
  },
  footer: {
    made: 'Swiss made von Tim Flavio Ineichen und Alpzen. MIT-Lizenz.',
    source: 'Quellcode',
    changelog: 'Changelog',
  },
  copy: {
    label: 'Installationsbefehl kopieren',
    done: 'Kopiert',
    failed: 'Kopieren ist blockiert. Markiere den Text stattdessen.',
  },
  scheme: 'Zwischen hell und dunkel wechseln',
  settings: {
    scheme: { label: 'Theme', system: 'System', light: 'Hell', dark: 'Dunkel' },
    brand: { label: 'Marke', blue: 'Blau', green: 'Grün', violet: 'Violett', berry: 'Beere' },
    density: { label: 'Dichte', compact: 'Kompakt', comfortable: 'Normal', spacious: 'Luftig' },
  },
  demo: {
    notifications: 'Mitteilungen',
    dismiss: 'Schliessen',
    close: 'Schliessen',
    cancel: 'Abbrechen',
    undo: 'Rückgängig',
    invoices: 'Rechnungen',
    sample: 'Beispieldaten',
    newInvoice: 'Neue Rechnung',
    create: 'Erstellen',
    customer: 'Kunde',
    customerError: 'Gib einen Kunden ein',
    amount: 'Betrag',
    amountError: 'Gib einen Betrag über 0 ein',
    status: 'Status',
    actions: 'Aktionen',
    actionsFor: 'Aktionen für',
    paid: 'Bezahlt',
    pending: 'Offen',
    overdue: 'Überfällig',
    created: 'Rechnung erstellt',
    deleted: 'Rechnung gelöscht',
    markPaid: 'Als bezahlt markieren',
    markedPaid: 'Als bezahlt markiert',
    remind: 'Erinnerung senden',
    reminded: 'Erinnerung gesendet',
    delete: 'Löschen',
    empty: 'Noch keine Rechnungen',
    reminders: 'Erinnerungen',
    remindersFor: 'Für überfällige Rechnungen',
    automatic: 'Automatisch senden',
    first: 'Erste Erinnerung',
    after3: 'Nach 3 Tagen',
    after7: 'Nach 7 Tagen',
    after14: 'Nach 14 Tagen',
    replyTo: 'Antwort an',
    replyToError: 'Gib eine Adresse wie name@example.com ein',
    copyToMe: 'Kopie an mich',
    save: 'Speichern',
    check: 'Prüfe das markierte Feld',
    saving: 'Wird gespeichert',
    saved: 'Erinnerungen gespeichert',
  },
};
