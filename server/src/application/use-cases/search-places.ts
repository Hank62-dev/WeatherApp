import type { Place } from '../../domain/entities/place.js'
import type { Cache } from '../ports/cache.js'
import type { WeatherProvider } from '../ports/weather-provider.js'

const TTL_MS = 24 * 60 * 60_000

export class SearchPlaces {
  constructor(private readonly weather: WeatherProvider, private readonly cache: Cache) {}

  execute(query: string): Promise<Place[]> {
    const normalized = query.trim().toLocaleLowerCase('vi')
    return this.cache.remember(`places:${normalized}`, TTL_MS, () => this.weather.searchPlaces(normalized))
  }
}
