import index from '@public/index.html'
import { API_PATH } from '@shared/constants'
import { handleApi } from './api/router'
import config from './config'

export const serverConfig: Bun.Serve.Options<void> = {
  port: config.port,
  hostname: process.env.APP_HOST ?? '127.0.0.1',
  idleTimeout: 60,

  routes: {
    // Serve React
    '/*': index,

    '/notifications.js': () =>
      new Response(
        `self.addEventListener('notificationclick', event => {
        event.notification.close()
        event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true })
          .then(windows => windows.find(client => client.url === event.notification.data)?.focus()))
      })`,
        { headers: { 'Content-Type': 'text/javascript' } }
      ),

    // Handle tRPC requests
    [API_PATH + '/*']: handleApi,
  },

  development: !config.production && {
    // Enable browser hot reloading in development
    hmr: true,

    // Don't echo console logs from the browser to the server
    console: false,
  },

  error(error) {
    // Production: generic 500; dev: expose message/stack for debugging
    if (config.production) {
      return Response.json({ error: 'Internal server error' }, { status: 500 })
    }

    return Response.json(
      {
        error: error.message,
        stack: error.stack,
      },
      { status: 500 }
    )
  },
}
