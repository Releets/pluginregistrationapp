import { useTRPC } from '@frontend/lib/trpc'
import type { Language } from '@shared/locale'
import { useQuery } from '@tanstack/react-query'
import { Activity } from 'lucide-react'
import * as m from 'motion/react-m'

export function Uptime({ t }: { t: Language }) {
  const trpc = useTRPC()
  const { data, error, refetch } = useQuery(
    trpc.queue.uptime.queryOptions(undefined, { refetchInterval: 300_000 })
  )
  if (error)
    return (
      <p role="alert">
        {t.uptimeError} <button onClick={() => refetch()}>{t.retry}</button>
      </p>
    )
  if (!data) return null
  return (
    <section className="uptime">
      <h2>
        <Activity />
        {t.uptimeDisplay.percentLine(data.percentage)}
      </h2>
      <div
        className="timeline"
        role="radiogroup"
        aria-label={t.uptimeDisplay.percentLine(data.percentage)}>
        {data.days.map(({ date, actual, expected }, i) => {
          const text =
            date +
            ' · ' +
            t.uptimeDisplay.percentLine((actual / expected) * 100)
          return (
            <m.label
              initial={{ scaleY: 0.25, opacity: 0 }}
              animate={{ scaleY: 1, opacity: 1 }}
              transition={{ duration: 0.18, delay: i * 0.008, ease: 'easeOut' }}
              key={date}
              className={
                actual === 0 ? 'down' : actual === expected ? 'up' : 'partial'
              }>
              <input
                type="radio"
                name="uptime-day"
                aria-label={text}
                defaultChecked={date === data.days.at(-1)?.date}
              />
              <span>{text}</span>
            </m.label>
          )
        })}
      </div>
      <div className="line">
        <span>{t.uptimeDisplay.footerStart}</span>
        <span>{t.uptimeDisplay.footerEnd}</span>
      </div>
    </section>
  )
}
