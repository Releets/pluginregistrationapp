/**
 * React data layer: TanStack Query + tRPC TanStack integration (`useTRPC`, `TRPCProvider`).
 */
import { startClientEvent } from '@frontend/lib/clientEvent'
import { createAppTrpcClient, TRPCProvider } from '@frontend/lib/trpc'
import { EVENT_NAMES } from '@shared/constants'
import { setEventError } from '@shared/lib/event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { type ReactNode, useEffect, useState } from 'react'

/** Creates the TanStack Query client with app-wide cache defaults. */
function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // With SSR, we usually want to set some default staleTime
        // above 0 to avoid refetching immediately on the client
        staleTime: 60 * 1000,
      },
    },
  })
}

let browserQueryClient: QueryClient | undefined = undefined

/** Reuses one browser query client across initial renders and HMR updates. */
function getQueryClient() {
  // Make a new query client if we don't already have one
  // This is very important, so we don't re-make a new client if React
  // suspends during the initial render. This may not be needed if we
  // have a suspense boundary BELOW the creation of the query client
  browserQueryClient ??= makeQueryClient()
  return browserQueryClient
}

/** Provides tRPC/React Query clients and reports uncaught browser errors. */
export function ApiProvider({ children }: Readonly<{ children: ReactNode }>) {
  const queryClient = getQueryClient()
  const [trpcClient] = useState(() => createAppTrpcClient())

  useEffect(() => {
    const reportClientError = (error: unknown) => {
      void trpcClient.event.logEvent
        .mutate(
          setEventError(
            startClientEvent({ eventName: EVENT_NAMES.CLIENT_ERROR }),
            error
          )
        )
        .catch(() => undefined)
    }

    const handleError = (event: ErrorEvent) => {
      reportClientError(event.error ?? event.message)
    }
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      reportClientError(event.reason)
    }

    globalThis.addEventListener('error', handleError)
    globalThis.addEventListener('unhandledrejection', handleUnhandledRejection)

    return () => {
      globalThis.removeEventListener('error', handleError)
      globalThis.removeEventListener(
        'unhandledrejection',
        handleUnhandledRejection
      )
    }
  }, [trpcClient])

  return (
    <QueryClientProvider client={queryClient}>
      <TRPCProvider queryClient={queryClient} trpcClient={trpcClient}>
        {children}
      </TRPCProvider>
    </QueryClientProvider>
  )
}
