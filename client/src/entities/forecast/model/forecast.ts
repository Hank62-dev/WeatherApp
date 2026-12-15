import { z } from 'zod'

const n = z.number()
const conditionsSchema = z.object({
  time: z.string(), temperature: n, feelsLike: n, humidity: n, precipitation: n, precipitationChance: n.nullable(),
  weatherCode: n, cloudCover: n, pressure: n, visibility: n.nullable(), windSpeed: n, windDirection: n,
  uvIndex: n.nullable(), isDay: z.boolean(),
})
const daySchema = z.object({
  date: z.string(), weatherCode: n, high: n, low: n, sunrise: z.string(), sunset: z.string(),
  precipitation: n, precipitationChance: n.nullable(), uvIndexMax: n.nullable(),
})
export const forecastSchema = z.object({
  latitude: n, longitude: n, timezone: z.string(), utcOffsetSeconds: n,
  current: conditionsSchema, hours: z.array(conditionsSchema).min(24), days: z.array(daySchema).min(1),
})

export type Conditions = z.infer<typeof conditionsSchema>
export type DaySummary = z.infer<typeof daySchema>
export type Forecast = z.infer<typeof forecastSchema>
