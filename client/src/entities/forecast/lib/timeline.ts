import { clamp, lerp } from '@/shared/lib/math'
import type { Conditions, Forecast } from '../model/forecast'

/**
 * A position on the forecast is a fractional index into `hours`: 25.5 is 01:30 on the second day.
 * Times from the API are local to the place, so they are read as if they were UTC and shifted when a real instant is needed.
 */
export const HOURS_PER_DAY = 24
const HOUR_MS = 3_600_000
const asUtc = (local: string) => Date.parse(`${local}Z`)

export const lastIndex = (forecast: Forecast) => forecast.hours.length - 1

export function indexOfInstant(forecast: Forecast, instantMs: number): number {
  const local = instantMs + forecast.utcOffsetSeconds * 1000
  return clamp((local - asUtc(forecast.hours[0]!.time)) / HOUR_MS, 0, lastIndex(forecast))
}

export function instantAt(forecast: Forecast, index: number): Date {
  return new Date(asUtc(forecast.hours[0]!.time) + index * HOUR_MS - forecast.utcOffsetSeconds * 1000)
}

export function between(forecast: Forecast, index: number) {
  const at = clamp(index, 0, lastIndex(forecast))
  const from = Math.floor(at)
  return { from: forecast.hours[from]!, to: forecast.hours[Math.min(from + 1, lastIndex(forecast))]!, progress: at - from }
}

export function conditionsAt(forecast: Forecast, index: number): Conditions {
  const { from, to, progress } = between(forecast, index)
  const nearest = progress < 0.5 ? from : to
  const mix = (key: 'temperature' | 'feelsLike' | 'humidity' | 'cloudCover' | 'pressure' | 'windSpeed') => lerp(from[key], to[key], progress)
  return {
    ...nearest,
    temperature: mix('temperature'), feelsLike: mix('feelsLike'), humidity: mix('humidity'),
    cloudCover: mix('cloudCover'), pressure: mix('pressure'), windSpeed: mix('windSpeed'),
  }
}

export function clockAt(index: number): string {
  const minutes = Math.round((index % HOURS_PER_DAY) * 60) % (HOURS_PER_DAY * 60)
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`
}

const weekday = new Intl.DateTimeFormat('vi-VN', { weekday: 'long', timeZone: 'UTC' })
const dayAndMonth = new Intl.DateTimeFormat('vi-VN', { day: 'numeric', month: 'numeric', timeZone: 'UTC' })

export function nameDay(date: string, daysFromToday: number): string {
  if (daysFromToday === -1) return 'Hôm qua'
  if (daysFromToday === 0) return 'Hôm nay'
  if (daysFromToday === 1) return 'Ngày mai'
  return weekday.format(asUtc(`${date}T00:00`))
}
export const shortDate = (date: string) => dayAndMonth.format(asUtc(`${date}T00:00`))
