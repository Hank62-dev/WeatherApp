import type { Forecast } from '../../domain/entities/forecast.js'
import type { Coordinates } from '../../domain/entities/place.js'

export interface WeatherProvider {
  forecast(at: Coordinates): Promise<Forecast>
}
