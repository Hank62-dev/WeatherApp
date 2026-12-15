import { z } from 'zod'
import type { WeatherProvider } from '../../application/ports/weather-provider.js'
import type { Conditions, Forecast } from '../../domain/entities/forecast.js'
import type { Coordinates, Place } from '../../domain/entities/place.js'
import { UpstreamUnavailableError } from '../../domain/errors/upstream-unavailable.error.js'

const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast'
const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search'
const TIMEOUT_MS = 5_000
/** The service drops a connection now and then; one more try usually succeeds. */
const ATTEMPTS = 2

const CURRENT = ['temperature_2m', 'apparent_temperature', 'relative_humidity_2m', 'precipitation', 'weather_code', 'cloud_cover', 'pressure_msl', 'wind_speed_10m', 'wind_direction_10m', 'is_day']
const HOURLY = [...CURRENT, 'precipitation_probability', 'visibility', 'uv_index']
const DAILY = ['weather_code', 'temperature_2m_max', 'temperature_2m_min', 'sunrise', 'sunset', 'precipitation_sum', 'precipitation_probability_max', 'uv_index_max']

const n = z.number()
const maybe = z.number().nullable()
const forecastSchema = z.object({
  latitude: n, longitude: n, timezone: z.string(), utc_offset_seconds: n,
  current: z.object({
    time: z.string(), temperature_2m: n, apparent_temperature: n, relative_humidity_2m: n, precipitation: n,
    weather_code: n, cloud_cover: n, pressure_msl: n, wind_speed_10m: n, wind_direction_10m: n, is_day: n,
  }),
  hourly: z.object({
    time: z.array(z.string()), temperature_2m: z.array(n), apparent_temperature: z.array(n), relative_humidity_2m: z.array(n),
    precipitation: z.array(n), precipitation_probability: z.array(maybe), weather_code: z.array(n), cloud_cover: z.array(n),
    pressure_msl: z.array(n), visibility: z.array(maybe), wind_speed_10m: z.array(n), wind_direction_10m: z.array(n),
    uv_index: z.array(maybe), is_day: z.array(n),
  }),
  daily: z.object({
    time: z.array(z.string()), weather_code: z.array(n), temperature_2m_max: z.array(n), temperature_2m_min: z.array(n),
    sunrise: z.array(z.string()), sunset: z.array(z.string()), precipitation_sum: z.array(n),
    precipitation_probability_max: z.array(maybe), uv_index_max: z.array(maybe),
  }),
})
const placesSchema = z.object({
  results: z.array(z.object({
    id: n, name: z.string(), latitude: n, longitude: n, admin1: z.string().optional(), country: z.string().optional(),
  })).default([]),
})

export class OpenMeteoProvider implements WeatherProvider {
  constructor(private readonly fetcher: typeof fetch = fetch) {}

  async forecast({ latitude, longitude }: Coordinates): Promise<Forecast> {
    const raw = await this.get(FORECAST_URL, forecastSchema, {
      latitude: String(latitude), longitude: String(longitude), timezone: 'auto',
      past_days: '1', forecast_days: '7',
      current: CURRENT.join(), hourly: HOURLY.join(), daily: DAILY.join(),
    })
    const { hourly: h, daily: d, current: c } = raw

    const hours = h.time.map((time, i): Conditions => ({
      time,
      temperature: h.temperature_2m[i]!, feelsLike: h.apparent_temperature[i]!, humidity: h.relative_humidity_2m[i]!,
      precipitation: h.precipitation[i]!, precipitationChance: h.precipitation_probability[i] ?? null,
      weatherCode: h.weather_code[i]!, cloudCover: h.cloud_cover[i]!, pressure: h.pressure_msl[i]!,
      visibility: h.visibility[i] ?? null, windSpeed: h.wind_speed_10m[i]!, windDirection: h.wind_direction_10m[i]!,
      uvIndex: h.uv_index[i] ?? null, isDay: h.is_day[i] === 1,
    }))
    const thisHour = hours.find((hour) => hour.time.slice(0, 13) === c.time.slice(0, 13))

    return {
      latitude: raw.latitude, longitude: raw.longitude, timezone: raw.timezone, utcOffsetSeconds: raw.utc_offset_seconds,
      current: {
        time: c.time, temperature: c.temperature_2m, feelsLike: c.apparent_temperature, humidity: c.relative_humidity_2m,
        precipitation: c.precipitation, weatherCode: c.weather_code, cloudCover: c.cloud_cover, pressure: c.pressure_msl,
        windSpeed: c.wind_speed_10m, windDirection: c.wind_direction_10m, isDay: c.is_day === 1,
        precipitationChance: thisHour?.precipitationChance ?? null, visibility: thisHour?.visibility ?? null, uvIndex: thisHour?.uvIndex ?? null,
      },
      hours,
      days: d.time.map((date, i) => ({
        date, weatherCode: d.weather_code[i]!, high: d.temperature_2m_max[i]!, low: d.temperature_2m_min[i]!,
        sunrise: d.sunrise[i]!, sunset: d.sunset[i]!, precipitation: d.precipitation_sum[i]!,
        precipitationChance: d.precipitation_probability_max[i] ?? null, uvIndexMax: d.uv_index_max[i] ?? null,
      })),
    }
  }

  async searchPlaces(name: string): Promise<Place[]> {
    const { results } = await this.get(GEOCODING_URL, placesSchema, { name, count: '8', language: 'vi' })
    return results.map((r) => ({
      id: r.id, name: r.name, latitude: r.latitude, longitude: r.longitude, region: r.admin1 ?? null, country: r.country ?? null,
    }))
  }

  private async get<T>(url: string, schema: z.ZodType<T>, params: Record<string, string>): Promise<T> {
    let cause: unknown
    for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
      try {
        const response = await this.fetcher(`${url}?${new URLSearchParams(params)}`, { signal: AbortSignal.timeout(TIMEOUT_MS) })
        if (!response.ok) throw new Error(`HTTP ${response.status}`)
        return schema.parse(await response.json())
      } catch (error) {
        cause = error
      }
    }
    throw new UpstreamUnavailableError('Open-Meteo', { cause })
  }
}
