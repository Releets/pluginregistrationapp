import { readSettings } from '@frontend/lib/preferences'
import { languages } from '@shared/locale'
export function ErrorPage() {
  const t = languages[readSettings().language]
  return (
    <main className="wrap">
      <button className="primary" onClick={() => location.reload()}>
        {t.retry}
      </button>
    </main>
  )
}
