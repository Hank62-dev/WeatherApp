import type { Forecast } from '../../domain/entities/forecast.js'
import type { Coordinates } from '../../domain/entities/place.js'
import type { Cache } from '../ports/cache.js'
import type { WeatherProvider } from '../ports/weather-provider.js'

const TTL_MS = 10 * 60_000
/** Two decimals is about 1 km, finer than the weather models, and lets nearby callers share a result. */
const round = (value: number) => Math.round(value * 100) / 100

export class GetForecast {
  constructor(private readonly weather: WeatherProvider, private readonly cache: Cache) {}

  execute({ latitude, longitude }: Coordinates): Promise<Forecast> {
    const at = { latitude: round(latitude), longitude: round(longitude) }
    return this.cache.remember(`forecast:${at.latitude},${at.longitude}`, TTL_MS, () => this.weather.forecast(at))
  }
}
