import type { Place } from '../entities/place.js'
import type { SearchEntry } from '../entities/search-entry.js'

export interface SearchHistoryRepository {
  /** Saving a place again moves it to the top instead of duplicating it. */
  save(visitorId: string, entry: SearchEntry): Promise<void>
  /** Newest first. */
  list(visitorId: string, limit: number): Promise<SearchEntry[]>
  remove(visitorId: string, placeId: Place['id']): Promise<void>
  clear(visitorId: string): Promise<void>
}
