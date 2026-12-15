import { describe, expect, it } from 'vitest'
import { clockAt, conditionsAt, indexOfInstant, instantAt, kindOf, nameDay, type Conditions, type Forecast } from '@/entities/forecast'
import { skyStateAt } from '@/widgets/sky-scene/model/sky-state'

const HOUR = 3_600_000
const start = Date.UTC(2026, 11, 14)
const hour = (i: number): Conditions => ({
  time: new Date(start + i * HOUR).toISOString().slice(0, 16),
  temperature: 20 + i, feelsLike: 20 + i, humidity: 50, precipitation: 0, precipitationChance: 0, weatherCode: 0, cloudCover: 0,
  pressure: 1010, visibility: 24_000, windSpeed: 10, windDirection: 90, uvIndex: 1, isDay: true,
})
const saigon: Forecast = {
  latitude: 10.8, longitude: 106.6, timezone: 'Asia/Ho_Chi_Minh', utcOffsetSeconds: 7 * 3600,
  current: hour(0), hours: Array.from({ length: 48 }, (_, i) => hour(i)), days: [],
}

describe('timeline', () => {
  it('maps a real instant to local time at the place, whatever the viewer timezone', () => {
    // 05:30 UTC is 12:30 in Vietnam
    expect(indexOfInstant(saigon, Date.UTC(2026, 11, 14, 5, 30))).toBe(12.5)
    expect(instantAt(saigon, 12.5).toISOString()).toBe('2026-12-14T05:30:00.000Z')
  })
  it('stays inside the forecast', () => {
    expect(indexOfInstant(saigon, 0)).toBe(0)
    expect(indexOfInstant(saigon, Date.UTC(2030, 0))).toBe(47)
    expect(conditionsAt(saigon, 47).temperature).toBe(67)
  })
  it('blends values between hours', () => expect(conditionsAt(saigon, 1.5).temperature).toBe(21.5))
  it('formats the clock and wraps at midnight', () => {
    expect(clockAt(25.25)).toBe('01:15')
    expect(clockAt(23.999)).toBe('00:00')
  })
  it('names days around today', () => {
    expect(nameDay('2026-12-15', 0)).toBe('Hôm nay')
    expect(nameDay('2026-12-18', 3)).toBe('Thứ Sáu')
  })
})

describe('weather codes', () => {
  it.each([[0, 'clear'], [3, 'overcast'], [48, 'fog'], [55, 'drizzle'], [65, 'rain'], [82, 'rain'], [86, 'snow'], [95, 'storm']])('%i is %s', (code, kind) => expect(kindOf(code)).toBe(kind))
})

describe('sky', () => {
  it('moves the sun from the east on the left to the west on the right', () => {
    const [morning, noon, evening, night] = [7, 12, 17, 23].map((i) => skyStateAt(saigon, i))
    expect(morning!.sunX).toBeLessThan(-0.7)
    expect(Math.abs(noon!.sunX)).toBeLessThan(0.3)
    expect(noon!.sunY).toBeGreaterThan(0.7)
    expect(evening!.sunX).toBeGreaterThan(0.7)
    expect(night!.sunY).toBeLessThan(0)
  })
  it('pushes rain to the right when the wind comes from the east', () => expect(skyStateAt(saigon, 12).wind).toBeGreaterThan(0))
})
