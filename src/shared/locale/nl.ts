import type { Language } from './en'

export const language: Language = {
  settings: 'Instellingen',
  save: 'Wijzigingen opslaan',
  cancel: 'Annuleren',
  waiting: 'Wachtlijst',
  empty: 'Niemand wacht',
  emptyHistory: 'Nog geen afgeronde reserveringen',
  full: 'Wachtrij vol',
  ready: 'Klaar voor gebruik',
  busy: 'In gebruik',
  you: 'Jij',
  duration: 'Hoeveel tijd heb je nodig?',
  loading: 'Verbinden…',
  retry: 'Opnieuw proberen',
  nameRequired: 'Vul je naam in bij de instellingen.',
  invalid: 'Gebruik 2–8 tekens voor je naam.',
  loginIntro: 'Kies een naam die je team herkent.',
  remove: 'Verwijderen',
  noAccess:
    'Alleen de eigenaar of een beheerder kan een reservering verwijderen.',
  stale: 'Deze identiteit is niet meer geldig. Log opnieuw in.',
  turn: 'Je bent de volgende',
  uptimeError: 'Kan uptime niet laden',
  metadata: {
    name: 'Nederlands',
    code: 'nl',
  },
  main: {
    title: 'Plugin Registration-wachtrij',
  },
  nav: {
    yourName: 'Je naam',
    hideLog: 'Log verbergen',
    hideUptime: 'Uptime verbergen',
    audioMode: 'Tobias-modus',
    godmodePw: 'Godmode-wachtwoord',
    language: 'Taal',
    createIssue: 'Maak hier een issue aan',
    username: 'Naam',
  },
  availability: {
    available: 'Beschikbaar',
  },
  queue: {
    takeOver: 'Overnemen',
    joinQueue: 'In de wachtrij',
    imDone: 'Ik ben klaar',
    leaveQueue: 'Wachtrij verlaten',
  },
  queueDisplay: {
    bookedUntil: 'Geboekt tot',
    hourEstimate: (n: number) => `${n} uur`,
  },
  uptimeDisplay: {
    percentLine: (pct: number) => `${pct.toFixed(1)}% uptime`,
    footerStart: '30 dagen geleden',
    footerEnd: 'Vandaag',
  },
  exitModal: {
    line1: 'Weet je zeker dat je',
    line2: 'uit de wachtrij wilt halen?',
    confirm: 'Bevestigen',
  },
  history: {
    title: 'Logboek',
  },
  login: {
    title: 'Inloggen',
    submit: 'Inloggen',
    loggingIn: 'Inloggen...',
  },
  alerts: {
    tabsLoadFailed: 'Kan tabbladen niet van de server laden',
    addToQueueFailed: 'Kon niet in de wachtrij',
    removeFromQueueFailed: 'Kon je niet uit de wachtrij halen',
  },
  errors: {
    loginFailed: 'Inloggen mislukt',
  },
}
