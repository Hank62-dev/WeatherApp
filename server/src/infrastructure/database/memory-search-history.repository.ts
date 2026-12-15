import type { SearchEntry } from '../../domain/entities/search-entry.js'
import type { SearchHistoryRepository } from '../../domain/repositories/search-history.repository.js'

const MAX_VISITORS = 1_000
const MAX_ENTRIES = 50

export class MemorySearchHistoryRepository implements SearchHistoryRepository {
  private readonly visitors = new Map<string, SearchEntry[]>()

  async save(visitorId: string, entry: SearchEntry) {
    const others = (this.visitors.get(visitorId) ?? []).filter((e) => e.place.id !== entry.place.id)
    this.visitors.delete(visitorId)
    this.visitors.set(visitorId, [entry, ...others].slice(0, MAX_ENTRIES))
    if (this.visitors.size > MAX_VISITORS) this.visitors.delete(this.visitors.keys().next().value!)
  }
  async list(visitorId: string, limit: number) {
    return (this.visitors.get(visitorId) ?? []).slice(0, limit)
  }
  async remove(visitorId: string, placeId: number) {
    this.visitors.set(visitorId, (this.visitors.get(visitorId) ?? []).filter((e) => e.place.id !== placeId))
  }
  async clear(visitorId: string) {
    this.visitors.delete(visitorId)
  }
}
