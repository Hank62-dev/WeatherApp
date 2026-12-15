import type { Place } from '../../domain/entities/place.js'
import { HISTORY_LIMIT, type SearchEntry } from '../../domain/entities/search-entry.js'
import type { SearchHistoryRepository } from '../../domain/repositories/search-history.repository.js'

export class SearchHistory {
  constructor(private readonly repository: SearchHistoryRepository, private readonly now: () => Date = () => new Date()) {}

  record(visitorId: string, place: Place): Promise<void> {
    return this.repository.save(visitorId, { place, searchedAt: this.now() })
  }
  list(visitorId: string): Promise<SearchEntry[]> {
    return this.repository.list(visitorId, HISTORY_LIMIT)
  }
  remove(visitorId: string, placeId: Place['id']): Promise<void> {
    return this.repository.remove(visitorId, placeId)
  }
  clear(visitorId: string): Promise<void> {
    return this.repository.clear(visitorId)
  }
}
