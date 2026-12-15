import { getMoonIllumination, getMoonPosition, getPosition } from 'suncalc'
import { between, instantAt, kindOf, type Conditions, type Forecast } from '@/entities/forecast'
import { clamp, lerp } from '@/shared/lib/math'

/** Everything the shaders need. Plain numbers, so two states can be blended key by key. */
export interface SkyState {
  sunX: number; sunY: number
  moonX: number; moonY: number; moonLight: number; moonWaxing: number
  cloud: number; rain: number; snow: number; fog: number; storm: number
  /** -1 (towards the left) to 1. */
  wind: number
}

const HEAVY_RAIN_MM = 8
const STRONG_WIND_KMH = 45

function weatherOf(c: Conditions) {
  const kind = kindOf(c.weatherCode)
  const wet = kind === 'rain' || kind === 'storm' || kind === 'drizzle'
  return {
    cloud: Math.max(c.cloudCover / 100, kind === 'storm' ? 0.95 : wet ? 0.7 : 0),
    rain: wet ? clamp(c.precipitation / HEAVY_RAIN_MM, kind === 'drizzle' ? 0.12 : 0.25, 1) : 0,
    snow: kind === 'snow' ? clamp(c.precipitation / 3, 0.3, 1) : 0,
    fog: kind === 'fog' ? 1 : clamp(1 - (c.visibility ?? 20_000) / 12_000) * 0.7,
    storm: kind === 'storm' ? 1 : 0,
    // Looking south, wind from the east (90°) comes from the left and blows to the right.
    wind: Math.sin((c.windDirection * Math.PI) / 180) * clamp(c.windSpeed / STRONG_WIND_KMH),
  }
}

/** Looking south: east is on the left, altitude is up. Both run from -1 to 1. */
function onDome({ altitude, azimuth }: { altitude: number; azimuth: number }) {
  const alt = (altitude * Math.PI) / 180
  const az = (azimuth * Math.PI) / 180
  return { x: -Math.sin(az) * Math.cos(alt), y: Math.sin(alt) }
}

export function skyStateAt(forecast: Forecast, index: number): SkyState {
  const { from, to, progress } = between(forecast, index)
  const a = weatherOf(from)
  const b = weatherOf(to)
  const mix = (key: keyof typeof a) => lerp(a[key], b[key], progress)

  const instant = instantAt(forecast, index)
  const sun = onDome(getPosition(instant, forecast.latitude, forecast.longitude))
  const moon = onDome(getMoonPosition(instant, forecast.latitude, forecast.longitude))
  const { fraction, waxing } = getMoonIllumination(instant)

  return {
    sunX: sun.x, sunY: sun.y, moonX: moon.x, moonY: moon.y, moonLight: fraction, moonWaxing: waxing ? 1 : -1,
    cloud: mix('cloud'), rain: mix('rain'), snow: mix('snow'), fog: mix('fog'), storm: mix('storm'), wind: mix('wind'),
  }
}

/** Where the sky starts before data arrives: the moment before sunrise. */
export const BEFORE_DAWN: SkyState = {
  sunX: -0.9, sunY: -0.25, moonX: 0.6, moonY: 0.4, moonLight: 0.3, moonWaxing: -1,
  cloud: 0.15, rain: 0, snow: 0, fog: 0.2, storm: 0, wind: 0.1,
}
