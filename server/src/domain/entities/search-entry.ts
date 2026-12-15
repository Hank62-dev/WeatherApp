import type { Place } from './place.js'

export interface SearchEntry {
  place: Place
  searchedAt: Date
}

export const HISTORY_LIMIT = 8
