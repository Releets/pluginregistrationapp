import { languages } from '@shared/locale'
import type { Settings } from '@shared/queue'

type Permission = NotificationPermission | 'unsupported'

export function notificationPermission(): Permission {
  if (
    !globalThis.isSecureContext ||
    !('Notification' in globalThis) ||
    typeof Notification.requestPermission !== 'function'
  )
    return 'unsupported'
  return Notification.permission
}

export async function enableNotifications(): Promise<Permission> {
  const permission = notificationPermission()
  if (permission !== 'default') return permission
  try {
    return await Notification.requestPermission()
  } catch {
    return 'unsupported'
  }
}

export async function showNotification(
  event: 'free' | 'kick',
  settings: Settings,
  label: string
) {
  if (!settings.notifications || notificationPermission() !== 'granted') return
  const t = languages[settings.language]
  const title = event === 'free' ? t.promoted : t.ended
  const options = { body: label, tag: 'plugin-queue-' + label, silent: true }
  try {
    const notification = new Notification(title, options)
    notification.onclick = () => {
      window.focus()
      notification.close()
    }
  } catch {
    // Mobile browsers can require a worker to display a notification.
    if (!('serviceWorker' in navigator)) return
    await navigator.serviceWorker.register('/notifications.js')
    const worker = await navigator.serviceWorker.ready
    await worker.showNotification(title, { ...options, data: location.href })
  }
}
