export const language = {
  settings: 'Settings',
  save: 'Save changes',
  cancel: 'Cancel',
  waiting: 'Waiting list',
  empty: 'No one is waiting',
  emptyHistory: 'No completed bookings yet',
  full: 'Queue full',
  ready: 'Ready to use',
  busy: 'In use',
  you: 'You',
  duration: 'How long do you need?',
  loading: 'Connecting…',
  retry: 'Try again',
  nameRequired: 'Enter your name in settings.',
  invalid: 'Use 2–8 characters for your name.',
  loginIntro: 'Choose a name your team will recognize.',
  remove: 'Remove',
  noAccess: 'Only the owner or an administrator can remove a booking.',
  stale: 'This identity is no longer valid. Log in again.',
  turn: 'You’re next',
  uptimeError: 'Could not load uptime',
  metadata: {
    name: 'English',
    code: 'en',
  },
  main: {
    title: 'Plugin Registration Queue',
  },
  nav: {
    yourName: 'Your name',
    hideLog: 'Hide log',
    hideUptime: 'Hide uptime',
    audioMode: 'Tobias mode',
    godmodePw: 'Godmode password',
    language: 'Language',
    createIssue: 'Create an issue here',
    username: 'Name',
  },
  availability: {
    available: 'Available',
  },
  queue: {
    takeOver: 'Take over',
    joinQueue: 'Join queue',
    imDone: "I'm done",
    leaveQueue: 'Leave queue',
  },
  queueDisplay: {
    bookedUntil: 'Booked until',
    hourEstimate: (n: number) => `${n} hour${n === 1 ? '' : 's'}`,
  },
  uptimeDisplay: {
    percentLine: (pct: number) => `${pct.toFixed(1)}% uptime`,
    footerStart: '30 days ago',
    footerEnd: 'Today',
  },
  exitModal: {
    line1: 'Are you sure you want to remove',
    line2: 'from the queue?',
    confirm: 'Confirm',
  },
  history: {
    title: 'History',
  },
  login: {
    title: 'Log in',
    submit: 'Log in',
    loggingIn: 'Logging in...',
  },
  alerts: {
    tabsLoadFailed: 'Could not load tabs from the server',
    addToQueueFailed: 'Could not join the queue',
    removeFromQueueFailed: 'Could not remove you from the queue',
  },
  errors: {
    loginFailed: 'Could not log in',
  },
}

export type Language = typeof language
