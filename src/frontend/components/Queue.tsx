import { notify } from '@frontend/lib/audio'
import { reveal } from '@frontend/lib/motion'
import { useTRPC } from '@frontend/lib/trpc'
import { languages, type Language } from '@shared/locale'
import {
  CAPACITY,
  HOUR,
  nameSchema,
  type Identity,
  type Settings,
} from '@shared/queue'
import { useMutation } from '@tanstack/react-query'
import { useSubscription } from '@trpc/tanstack-react-query'
import { ChevronDown, Clock3, UserRoundMinus } from 'lucide-react'
import { AnimatePresence } from 'motion/react'
import * as m from 'motion/react-m'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Dialog } from './Dialog'
import { Uptime } from './Uptime'

type Props = {
  tab: string
  label: string
  identity: Identity
  settings: Settings
  login: () => void
}

export function Queue({ tab, label, identity, settings, login }: Props) {
  const t = languages[settings.language]
  const { time, date } = useMemo(
    () => formatters(settings.language),
    [settings.language]
  )
  const trpc = useTRPC()
  const previous = useRef<{ ticket: number; userId: string } | undefined>(
    undefined
  )
  const [selected, select] = useState<number>()
  const join = useMutation(trpc.queue.join.mutationOptions())
  const leave = useMutation(trpc.queue.leave.mutationOptions())
  const stream = useSubscription(trpc.queue.watch.subscriptionOptions({ tab }))
  const latest = stream.data
  const leaving = leave.isError ? undefined : leave.variables?.ticket
  useEffect(() => {
    // A reconnect clears cached data. Only a server snapshot can change the holder.
    if (!latest) return
    const current = latest.queue[0]
    if (previous.current && previous.current.ticket !== leaving)
      notify(
        previous.current.userId,
        current?.userId,
        identity.userId,
        settings,
        label
      )
    previous.current = current
  }, [latest, leaving, identity.userId, settings, label])
  if (stream.status === 'error' || stream.error)
    return (
      <p role="alert">
        {t.alerts.tabsLoadFailed}{' '}
        <button onClick={stream.reset}>{t.retry}</button>
      </p>
    )
  if (!stream.data || stream.status !== 'pending')
    return (
      <p role="status">
        <span className="loading loading-spinner" aria-hidden="true" />{' '}
        {t.loading}
      </p>
    )
  const { queue, history } = stream.data
  const [holder, ...waiting] = queue
  const mine = queue.find(e => e.userId === identity.userId)
  const modal = queue.find(e => e.ticket === selected)
  const canRemove = (userId: string) =>
    userId === identity.userId || !!settings.godmodePw
  const busy = join.isPending || leave.isPending
  const invalid = !nameSchema.safeParse(identity.name).success
  const error = join.error ?? leave.error
  function choose(ticket: number) {
    join.reset()
    leave.reset()
    select(ticket)
  }
  function remove(ticket: number) {
    select(undefined)
    leave.mutate({
      tab,
      ticket,
      userId: identity.userId,
      privateKey: identity.privateKey,
      godmodePw: settings.godmodePw || undefined,
    })
  }
  return (
    <>
      <m.section className="ticket" key={holder?.ticket ?? 'free'} {...reveal}>
        <Availability
          t={t}
          holder={holder}
          removable={!!holder && canRemove(holder.userId)}
          busy={busy}
          choose={choose}
          time={time}
        />
      </m.section>
      {invalid && <p role="alert">{t.nameRequired}</p>}
      {error && (
        <BookingError
          t={t}
          code={error.data?.code}
          joining={join.isError}
          login={login}
        />
      )}
      <m.div className="board" {...reveal}>
        {holder && (
          <WaitingList
            t={t}
            waiting={waiting}
            myTicket={mine?.ticket}
            busy={busy}
            canRemove={canRemove}
            choose={choose}
          />
        )}
        <m.div layout="position" className="controls">
          <BookingActions
            t={t}
            position={mine ? queue.indexOf(mine) : -1}
            count={queue.length}
            busy={busy}
            invalid={invalid}
            onLeave={() => {
              if (mine) choose(mine.ticket)
            }}
            onJoin={estimated => {
              leave.reset()
              join.mutate({ ...identity, tab, estimated })
            }}
          />
        </m.div>
        <QueueDetails
          settings={settings}
          history={history}
          time={time}
          date={date}
        />
      </m.div>
      <AnimatePresence>
        {modal && (
          <Dialog
            title={t.remove}
            cancel={t.cancel}
            close={() => select(undefined)}>
            <p>
              {t.exitModal.line1} <strong>{modal.username}</strong>{' '}
              {t.exitModal.line2}
            </p>
            <div className="line">
              <button onClick={() => select(undefined)}>{t.cancel}</button>
              <button
                className="primary"
                disabled={busy}
                onClick={() => remove(modal.ticket)}>
                {t.exitModal.confirm}
              </button>
            </div>
          </Dialog>
        )}
      </AnimatePresence>
    </>
  )
}

function WaitingList({
  t,
  waiting,
  myTicket,
  busy,
  canRemove,
  choose,
}: {
  t: Language
  waiting: {
    ticket: number
    userId: string
    username: string
    estimated: number
  }[]
  myTicket?: number
  busy: boolean
  canRemove: (userId: string) => boolean
  choose: (ticket: number) => void
}) {
  return (
    <m.section {...reveal}>
      <h2>
        {t.waiting}
        <m.span key={waiting.length} {...reveal} className="count">
          {waiting.length}
        </m.span>
      </h2>
      {waiting.length === 0 && <m.p {...reveal}>{t.empty}</m.p>}
      <ol>
        <AnimatePresence initial={false} mode="popLayout">
          {waiting.map((item, i) => (
            <m.li
              layout="position"
              key={item.ticket}
              {...reveal}
              exit={{ ...reveal.exit, pointerEvents: 'none' }}>
              <span className="place">{i + 1}</span>
              <button
                disabled={busy || !canRemove(item.userId)}
                onClick={() => choose(item.ticket)}>
                {item.username}
                {item.ticket === myTicket && <small>{t.you}</small>}
                {canRemove(item.userId) && (
                  <UserRoundMinus size={16} aria-label={t.remove} />
                )}
              </button>
              <span className="duration">
                {t.queueDisplay.hourEstimate(item.estimated)}
              </span>
            </m.li>
          ))}
        </AnimatePresence>
      </ol>
    </m.section>
  )
}

function QueueDetails({
  settings,
  history,
  time,
  date,
}: {
  settings: Settings
  history: { ticket: number; username: string; exited: number | null }[]
  time: Intl.DateTimeFormat
  date: Intl.DateTimeFormat
}) {
  const [open, setOpen] = useState(false)
  if (settings.hideLog && settings.hideUptime) return null
  const t = languages[settings.language]
  return (
    <m.div className="details" layout="position">
      <button
        type="button"
        className="disclosure"
        aria-expanded={open}
        aria-controls="queue-details"
        onClick={() => setOpen(!open)}>
        {settings.hideLog
          ? t.uptime
          : settings.hideUptime
            ? t.history.title
            : t.details}
        <ChevronDown size={16} />
      </button>
      <div id="queue-details" inert={!open}>
        <AnimatePresence>
          {open && (
            <m.div
              initial={{ clipPath: 'inset(0 0 100% 0)', opacity: 0 }}
              animate={{ clipPath: 'inset(0 0 0% 0)', opacity: 1 }}
              exit={{
                clipPath: 'inset(0 0 100% 0)',
                opacity: 0,
                transition: { duration: 0.16, ease: 'easeOut' },
              }}>
              {!settings.hideLog && (
                <section>
                  {!settings.hideUptime && <h2>{t.history.title}</h2>}
                  {history.length === 0 && <p>{t.emptyHistory}</p>}
                  <ul>
                    <AnimatePresence initial={false} mode="popLayout">
                      {history.map(
                        ({ ticket, username, exited }) =>
                          exited !== null && (
                            <m.li layout="position" key={ticket} {...reveal}>
                              {username}
                              <time dateTime={new Date(exited).toISOString()}>
                                {date.format(exited)} <span>·</span>{' '}
                                {time.format(exited)}
                              </time>
                            </m.li>
                          )
                      )}
                    </AnimatePresence>
                  </ul>
                </section>
              )}
              {!settings.hideUptime && <Uptime t={t} />}
            </m.div>
          )}
        </AnimatePresence>
      </div>
    </m.div>
  )
}

function formatters(language: Settings['language']) {
  const time = new Intl.DateTimeFormat(language, {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  })
  const date = new Intl.DateTimeFormat(language, {
    day: 'numeric',
    month: 'short',
  })
  return { time, date }
}

function BookingActions({
  t,
  position,
  count,
  busy,
  invalid,
  onLeave,
  onJoin,
}: {
  t: Language
  position: number
  count: number
  busy: boolean
  invalid: boolean
  onLeave: () => void
  onJoin: (estimated: number) => void
}) {
  const [estimated, estimate] = useState(1)
  if (position >= 0) {
    const status =
      position === 0
        ? t.you
        : position === 1
          ? t.turn
          : `#${position} · ${t.waiting}`
    return (
      <m.div className="actions" {...reveal} key="mine">
        <m.strong key={position} {...reveal}>
          {status}
        </m.strong>
        <button className="primary" disabled={busy} onClick={onLeave}>
          {position === 0 ? t.queue.imDone : t.queue.leaveQueue}
        </button>
      </m.div>
    )
  }
  if (count >= CAPACITY)
    return (
      <m.div className="actions" {...reveal} key="full">
        <strong>{t.full}</strong>
      </m.div>
    )
  return (
    <m.div className="actions" {...reveal} key="join">
      <label>
        <span className="sr-only">{t.duration}</span>
        <select
          value={estimated}
          onChange={e => estimate(Number(e.target.value))}>
          {Array.from({ length: 8 }, (_, i) => (
            <option value={i + 1} key={i + 1}>
              {t.queueDisplay.hourEstimate(i + 1)}
            </option>
          ))}
        </select>
      </label>
      <button
        className="primary"
        disabled={busy || invalid}
        onClick={() => onJoin(estimated)}>
        {count ? t.queue.joinQueue : t.queue.takeOver}
      </button>
    </m.div>
  )
}

function Availability({
  t,
  holder,
  removable,
  busy,
  choose,
  time,
}: {
  t: Language
  holder?: {
    ticket: number
    username: string
    entered: number | null
    estimated: number
  }
  removable: boolean
  busy: boolean
  choose: (ticket: number) => void
  time: Intl.DateTimeFormat
}) {
  if (!holder) return <h1 className="vacant">{t.ready}</h1>
  return (
    <div className="holder">
      <div aria-live="polite">
        <p className="occupant">{t.busy}</p>
        <h1>
          {removable ? (
            <button disabled={busy} onClick={() => choose(holder.ticket)}>
              {holder.username}
              <UserRoundMinus size={19} aria-label={t.remove} />
            </button>
          ) : (
            holder.username
          )}
        </h1>
      </div>
      {holder.entered !== null && (
        <FinishTime
          start={holder.entered}
          duration={holder.estimated * HOUR}
          time={time}
          t={t}
        />
      )}
    </div>
  )
}

function FinishTime({
  start,
  duration,
  time,
  t,
}: {
  start: number
  duration: number
  time: Intl.DateTimeFormat
  t: Language
}) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const refresh = () => setNow(Date.now())
    const id = setInterval(refresh, 5000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])
  const end = start + duration
  const remaining = Math.max(0, end - now)
  const minutes = Math.floor(remaining / 60000)
  const hours = Math.floor(minutes / 60)
  return (
    <>
      <div className="finish">
        <p>{t.queueDisplay.bookedUntil}</p>
        <time dateTime={new Date(end).toISOString()}>{time.format(end)}</time>
      </div>
      <div className="remaining">
        <div className="meter" aria-hidden="true">
          <m.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: Math.min(1, remaining / duration) }}
            transition={{ duration: 0.42, ease: 'easeOut' }}
          />
        </div>
        <span>
          <Clock3 size={15} />
          {!remaining
            ? t.ending
            : !minutes
              ? t.underMinute
              : t.remaining(hours, minutes % 60)}
        </span>
      </div>
    </>
  )
}

function BookingError({
  t,
  code,
  joining,
  login,
}: {
  t: Language
  code?: string
  joining: boolean
  login: () => void
}) {
  if (code === 'UNAUTHORIZED')
    return (
      <p role="alert">
        {t.stale} <button onClick={login}>{t.login.submit}</button>
      </p>
    )
  const message = joining
    ? t.alerts.addToQueueFailed
    : t.alerts.removeFromQueueFailed
  return <p role="alert">{code === 'FORBIDDEN' ? t.noAccess : message}</p>
}
