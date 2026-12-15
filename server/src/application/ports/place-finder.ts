import type { Place } from '../../domain/entities/place.js'

export interface PlaceFinder {
  searchPlaces(query: string): Promise<Place[]>
}
