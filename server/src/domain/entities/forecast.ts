import type { Coordinates } from './place.js'

/** All values are metric. Times are local to the place, as ISO strings without an offset. */
export interface Conditions {
  time: string
  temperature: number
  feelsLike: number
  humidity: number
  precipitation: number
  precipitationChance: number | null
  weatherCode: number
  cloudCover: number
  pressure: number
  visibility: number | null
  windSpeed: number
  windDirection: number
  uvIndex: number | null
  isDay: boolean
}

export interface DaySummary {
  date: string
  weatherCode: number
  high: number
  low: number
  sunrise: string
  sunset: string
  precipitation: number
  precipitationChance: number | null
  uvIndexMax: number | null
}

export interface Forecast extends Coordinates {
  timezone: string
  utcOffsetSeconds: number
  current: Conditions
  hours: Conditions[]
  days: DaySummary[]
}
