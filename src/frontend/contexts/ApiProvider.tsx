/**
 * React data layer: TanStack Query + tRPC TanStack integration (`useTRPC`, `TRPCProvider`).
 */
import { createAppTrpcClient, TRPCProvider } from '@frontend/lib/trpc'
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
    const handleError = () => {
      void trpcClient.event.reportClientError
        .mutate('error')
        .catch(() => undefined)
    }
    const handleUnhandledRejection = () => {
      void trpcClient.event.reportClientError
        .mutate('unhandledrejection')
        .catch(() => undefined)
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
