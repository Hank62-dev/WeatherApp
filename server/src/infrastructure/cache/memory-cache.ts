import type { Cache } from '../../application/ports/cache.js'

interface Entry { value: Promise<unknown>; expiresAt: number }

export class MemoryCache implements Cache {
  private readonly entries = new Map<string, Entry>()
  constructor(private readonly maxEntries = 500, private readonly now: () => number = Date.now) {}

  remember<T>(key: string, ttlMs: number, load: () => Promise<T>): Promise<T> {
    const hit = this.entries.get(key)
    if (hit && hit.expiresAt > this.now()) return hit.value as Promise<T>

    const entry: Entry = { value: load(), expiresAt: this.now() + ttlMs }
    this.entries.delete(key)
    this.entries.set(key, entry)
    entry.value.catch(() => {
      if (this.entries.get(key) === entry) this.entries.delete(key)
    })
    if (this.entries.size > this.maxEntries) this.entries.delete(this.entries.keys().next().value!)
    return entry.value as Promise<T>
  }
}
