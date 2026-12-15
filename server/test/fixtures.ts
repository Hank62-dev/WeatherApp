import type { Forecast } from '../src/domain/entities/forecast.js'
import type { Place } from '../src/domain/entities/place.js'

export const place = (id: number): Place => ({ id, name: `Place ${id}`, region: null, country: 'Việt Nam', latitude: 10.8, longitude: 106.6 })
export const forecast = { latitude: 10.8, longitude: 106.6, timezone: 'Asia/Ho_Chi_Minh', hours: [], days: [] } as unknown as Forecast
