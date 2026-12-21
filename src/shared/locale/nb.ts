import type { Language } from './en'

export const language: Language = {
  settings: 'Innstillinger',
  save: 'Lagre endringer',
  cancel: 'Avbryt',
  waiting: 'Venteliste',
  empty: 'Ingen venter',
  emptyHistory: 'Ingen avsluttede bestillinger ennå',
  full: 'Køen er full',
  ready: 'Klar til bruk',
  busy: 'I bruk',
  you: 'Deg',
  duration: 'Hvor lang tid trenger du?',
  loading: 'Kobler til…',
  retry: 'Prøv igjen',
  nameRequired: 'Skriv inn navnet ditt i innstillingene.',
  invalid: 'Bruk 2–8 tegn i navnet ditt.',
  loginIntro: 'Velg et navn teamet ditt kjenner igjen.',
  remove: 'Fjern',
  noAccess: 'Bare eieren eller en administrator kan fjerne en bestilling.',
  stale: 'Identiteten er ikke lenger gyldig. Logg inn på nytt.',
  turn: 'Du er neste',
  uptimeError: 'Kunne ikke hente oppetid',
  metadata: {
    name: 'Norsk',
    code: 'nb',
  },
  main: {
    title: 'Plugin Registration-kø',
  },
  nav: {
    yourName: 'Ditt navn',
    hideLog: 'Skjul logg',
    hideUptime: 'Skjul oppetid',
    audioMode: 'Tobias-modus',
    godmodePw: 'Godmode-passord',
    language: 'Språk',
    createIssue: 'Opprett et issue',
    username: 'Navn',
  },
  availability: {
    available: 'Ledig',
  },
  queue: {
    takeOver: 'Overta',
    joinQueue: 'Gå i kø',
    imDone: 'Jeg er ferdig',
    leaveQueue: 'Forlat køen',
  },
  queueDisplay: {
    bookedUntil: 'Booket til',
    hourEstimate: (n: number) => `${n} time${n === 1 ? '' : 'r'}`,
  },
  uptimeDisplay: {
    percentLine: (pct: number) => `${pct.toFixed(1)}% oppetid`,
    footerStart: 'For 30 dager siden',
    footerEnd: 'I dag',
  },
  exitModal: {
    line1: 'Er du sikker på at du vil trekke',
    line2: 'fra køen?',
    confirm: 'Bekreft',
  },
  history: {
    title: 'Logg',
  },
  login: {
    title: 'Logg inn',
    submit: 'Logg inn',
    loggingIn: 'Logger inn...',
  },
  alerts: {
    tabsLoadFailed: 'Kunne ikke hente faner fra serveren',
    addToQueueFailed: 'Kunne ikke gå i køen',
    removeFromQueueFailed: 'Kunne ikke fjerne deg fra køen',
  },
  errors: {
    loginFailed: 'Kunne ikke logge inn',
  },
}
