export interface Cache {
  /** Returns the cached value, or runs `load` once for all concurrent callers. Failures are not cached. */
  remember<T>(key: string, ttlMs: number, load: () => Promise<T>): Promise<T>
}
