import type { z } from 'zod'
import { UpstreamUnavailableError } from '../../domain/errors/upstream-unavailable.error.js'

export interface FetchJsonOptions { service: string; attempts: number; timeoutMs: number; fetcher: typeof fetch }

/** Fetches and validates JSON. Any failure becomes an UpstreamUnavailableError once the attempts run out. */
export async function fetchJson<T>(url: string, schema: z.ZodType<T>, options: FetchJsonOptions): Promise<T> {
  let cause: unknown
  for (let attempt = 0; attempt < options.attempts; attempt++) {
    try {
      const response = await options.fetcher(url, { signal: AbortSignal.timeout(options.timeoutMs) })
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      return schema.parse(await response.json())
    } catch (error) {
      cause = error
    }
  }
  throw new UpstreamUnavailableError(options.service, { cause })
}
