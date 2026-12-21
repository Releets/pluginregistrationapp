import type { Language } from './en'

export const language: Language = {
  settings: 'Instellingen',
  save: 'Wijzigingen opslaan',
  cancel: 'Annuleren',
  waiting: 'Wachtlijst',
  empty: 'Niemand wacht',
  emptyHistory: 'Nog geen afgeronde reserveringen',
  full: 'Wachtrij vol',
  ready: 'Plek vrij',
  busy: 'Op de stoel',
  you: 'Jij',
  duration: 'Duur',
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
  remaining: (hours: number, minutes: number) =>
    (hours ? String(hours) + ' u ' : '') + String(minutes) + ' min over',
  underMinute: 'Minder dan een minuut',
  ending: 'Eindigt nu',
  notifications: 'Browsermeldingen',
  notificationHint:
    'Houd deze wachtrij open voor meldingen als je beurt begint of eindigt.',
  blocked: 'Sta meldingen voor deze site toe in je browserinstellingen.',
  unsupported: 'Meldingen vereisen HTTPS en een ondersteunde browser.',
  dismissed: 'Geen toestemming gekregen. Probeer het opnieuw.',
  promoted: 'Je bent aan de beurt',
  ended: 'Je beurt is voorbij',
  uptime: 'Beschikbaarheid',
  details: 'Wachtrijgegevens',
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
