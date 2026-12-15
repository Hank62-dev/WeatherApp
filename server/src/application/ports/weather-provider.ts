import type { Forecast } from '../../domain/entities/forecast.js'
import type { Coordinates, Place } from '../../domain/entities/place.js'

export interface WeatherProvider {
  forecast(at: Coordinates): Promise<Forecast>
  searchPlaces(query: string): Promise<Place[]>
}
