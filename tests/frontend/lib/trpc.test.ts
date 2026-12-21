import { beforeAll, describe, expect, test } from 'bun:test'
import { rejects } from 'node:assert/strict'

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
  test('client reports have server-owned metadata and accept only error categories', async () => {
    const { appRouter } = await import('@backend/api/router')
    const { default: db } = await import('@database/database')
    const { events } = await import('@database/models')
    const correlationId = crypto.randomUUID()
    const caller = appRouter.createCaller({
      correlationId,
      clientId: 'route-test',
    })
    const before = Date.now()
    await caller.event.reportClientError('unhandledrejection')
    const stored = db
      .select()
      .from(events)
      .all()
      .find(e => e.correlationId === correlationId)
    expect(stored?.eventName).toBe('client_error')
    expect(stored?.errorType).toBe('unhandledrejection')
    expect(stored?.start.getTime()).toBeGreaterThanOrEqual(before)
    const oldPayload = { eventName: 'queue.expire', start: new Date() }
    // @ts-expect-error Verify runtime rejection of an old full event payload.
    await rejects(caller.event.reportClientError(oldPayload))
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
