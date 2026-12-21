import type { AppRouter } from '@backend/api/router'
import { API_PATH, HEADER_KEYS } from '@shared/constants'
import { randomUUID } from '@shared/lib/randomUUID'
import {
  createTRPCClient,
  httpBatchLink,
  httpSubscriptionLink,
  splitLink,
} from '@trpc/client'
import { createTRPCContext } from '@trpc/tanstack-react-query'
import superjson from 'superjson'
import { getOrCreateClientIdentity } from './localStorage'

export function createAppTrpcClient() {
  const link = {
    url: globalThis.location.origin + API_PATH,
    transformer: superjson,
  }
  return createTRPCClient<AppRouter>({
    links: [
      splitLink({
        condition: op => op.type === 'subscription',
        true: httpSubscriptionLink(link),
        false: httpBatchLink({
          ...link,
          headers: () => ({
            [HEADER_KEYS.CORRELATION_ID]: randomUUID(),
            [HEADER_KEYS.CLIENT_ID]: getOrCreateClientIdentity(),
          }),
        }),
      }),
    ],
  })
}
export const { TRPCProvider, useTRPC } = createTRPCContext<AppRouter>()
