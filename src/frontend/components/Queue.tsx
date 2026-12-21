import { notify } from '@frontend/lib/audio'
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
import {
  ArrowRight,
  Clock3,
  History,
  ListOrdered,
  UserRoundMinus,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Cable } from './Cable'
import { Dialog } from './Dialog'

type Props = {
  tab: string
  identity: Identity
  settings: Settings
  login: () => void
}

export function Queue({ tab, identity, settings, login }: Props) {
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
    if (previous.current?.ticket !== leaving)
      notify(
        previous.current?.userId,
        current?.userId,
        identity.userId,
        settings.audioMode
      )
    previous.current = current
  }, [latest, leaving, identity.userId, settings.audioMode])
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
      <section className="ticket">
        <Availability
          t={t}
          holder={holder}
          removable={!!holder && canRemove(holder.userId)}
          busy={busy}
          choose={choose}
          time={time}
        />
        <Cable />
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
      </section>
      {invalid && <p role="alert">{t.nameRequired}</p>}
      {error && (
        <BookingError
          t={t}
          code={error.data?.code}
          joining={join.isError}
          login={login}
        />
      )}
      <div className="lists">
        <section>
          <h2>
            <ListOrdered />
            {t.waiting}
            <span className="count">{waiting.length}</span>
          </h2>
          {waiting.length === 0 && <p>{t.empty}</p>}
          <ol>
            {waiting.map((item, i) => (
              <li key={item.ticket}>
                <span className="place">{i + 1}</span>
                <button
                  disabled={busy || !canRemove(item.userId)}
                  onClick={() => choose(item.ticket)}>
                  {item.username}
                  {item === mine && <small>{t.you}</small>}
                  {canRemove(item.userId) && (
                    <UserRoundMinus size={16} aria-label={t.remove} />
                  )}
                </button>
                <span className="duration">
                  <Clock3 size={15} />
                  {t.queueDisplay.hourEstimate(item.estimated)}
                </span>
              </li>
            ))}
          </ol>
        </section>
        {!settings.hideLog && (
          <section>
            <h2>
              <History />
              {t.history.title}
            </h2>
            {history.length === 0 && <p>{t.emptyHistory}</p>}
            <ul>
              {history.map(
                ({ ticket, username, exited }) =>
                  exited !== null && (
                    <li key={ticket}>
                      {username}
                      <time dateTime={new Date(exited).toISOString()}>
                        {date.format(exited)} <span>·</span>{' '}
                        {time.format(exited)}
                      </time>
                    </li>
                  )
              )}
            </ul>
          </section>
        )}
      </div>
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
    </>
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
      <div className="actions">
        <strong>{status}</strong>
        <button className="primary" disabled={busy} onClick={onLeave}>
          {position === 0 ? t.queue.imDone : t.queue.leaveQueue}
        </button>
      </div>
    )
  }
  if (count >= CAPACITY)
    return (
      <div className="actions">
        <strong>{t.full}</strong>
      </div>
    )
  return (
    <div className="actions">
      <label>
        {t.duration}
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
        <ArrowRight size={19} />
      </button>
    </div>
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
  return (
    <div className="holder" aria-live="polite">
      <span className={holder ? 'badge-busy' : 'badge-ready'}>
        {holder ? t.busy : t.availability.available}
      </span>
      <h1>
        {holder ? (
          <button
            disabled={!removable || busy}
            onClick={() => choose(holder.ticket)}>
            {holder.username}
            {removable && <UserRoundMinus size={21} aria-label={t.remove} />}
          </button>
        ) : (
          t.ready
        )}
      </h1>
      {holder && holder.entered !== null && (
        <p>
          <Clock3 size={18} />
          {t.queueDisplay.bookedUntil}{' '}
          <strong>
            {time.format(holder.entered + holder.estimated * HOUR)}
          </strong>
        </p>
      )}
    </div>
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
