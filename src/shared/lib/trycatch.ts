/**
 * Small Result helpers: sync/async try/catch without throwing, typed as `{ data, error }`.
 */
type Success<T> = {
  data: T
  error: null
}

type Failure<E> = {
  data: null
  error: E
}

type Result<T, E = Error> = Success<T> | Failure<E>

/** Runs a synchronous function; returns `{ data, error: null }` or `{ data: null, error }`. */
export function tryCatch<T, E = Error>(func: () => T): Result<T, E> {
  try {
    const data = func()
    return { data, error: null }
  } catch (error) {
    return { data: null, error: error as E }
  }
}

/** Same as `tryCatch` for promises (await inside try/catch). */
export async function tryCatchAsync<T, E = Error>(
  promise: Promise<T>
): Promise<Result<T, E>> {
  try {
    const data = await promise
    return { data, error: null }
  } catch (error) {
    return { data: null, error: error as E }
  }
}
