import { startEvent } from '@shared/lib/event'
import { beforeAll, describe, expect, test } from 'bun:test'

beforeAll(() => {
  const store = new Map<string, string>()
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v)
      },
      removeItem: (k: string) => {
        store.delete(k)
      },
    },
  })
  Object.defineProperty(globalThis, 'location', {
    configurable: true,
    value: {
      protocol: 'http:',
      hostname: '127.0.0.1',
      origin: 'http://127.0.0.1:3000',
    },
  })
})

describe('trpc module', () => {
  test('exports createAppTrpcClient and TanStack tRPC context', async () => {
    const mod = await import('@frontend/lib/trpc')
    expect(typeof mod.createAppTrpcClient).toBe('function')
    expect(mod.TRPCProvider).toBeDefined()
    expect(typeof mod.useTRPC).toBe('function')
  })
})

describe('createAppTrpcClient', () => {
  test('returns a typed client with queue.tabs', async () => {
    const { createAppTrpcClient } = await import('@frontend/lib/trpc')
    const client = createAppTrpcClient()
    expect(typeof client.queue.tabs.query).toBe('function')
  })

  test('httpBatchLink uses getHeaders when calling the API', async () => {
    const { handleApi } = await import('@backend/api/router')
    const prevFetch = globalThis.fetch
    globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) =>
      handleApi(new Request(input, init))) as typeof fetch
    try {
      const { createAppTrpcClient } = await import('@frontend/lib/trpc')
      const client = createAppTrpcClient()
      const tabs = await client.queue.tabs.query()
      expect(tabs.map(t => t.id)).toEqual(['one', 'two'])
    } finally {
      globalThis.fetch = prevFetch
    }
  })
})

describe('backend tRPC routes', () => {
  test('logs client events', async () => {
    const { appRouter } = await import('@backend/api/router')
    const caller = appRouter.createCaller({
      correlationId: crypto.randomUUID(),
      clientId: 'route-test',
    })

    expect(
      await caller.event.logEvent(
        startEvent({ eventName: 'client.route-test' })
      )
    ).toEqual({ success: true })
  })

  test('formats and reports HTTP routing errors', async () => {
    const { handleApi } = await import('@backend/api/router')
    const response = await handleApi(
      new Request('http://localhost/api/missing', {
        headers: { 'x-client-id': 'route-test' },
      })
    )

    expect(response.status).toBe(404)
  })
})
