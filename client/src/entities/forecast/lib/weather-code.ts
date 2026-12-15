import { Cloud, CloudDrizzle, CloudFog, CloudLightning, CloudMoon, CloudRain, CloudSnow, CloudSun, Moon, Sun, type LucideIcon } from 'lucide-react'

/** WMO weather interpretation codes, as documented by Open-Meteo. */
export type WeatherKind = 'clear' | 'partly' | 'overcast' | 'fog' | 'drizzle' | 'rain' | 'snow' | 'storm'

export function kindOf(code: number): WeatherKind {
  if (code <= 1) return 'clear'
  if (code === 2) return 'partly'
  if (code === 3) return 'overcast'
  if (code === 45 || code === 48) return 'fog'
  if (code >= 51 && code <= 57) return 'drizzle'
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow'
  if (code >= 95) return 'storm'
  return 'rain'
}

const LABELS: Record<WeatherKind, string> = {
  clear: 'Trời quang', partly: 'Có mây rải rác', overcast: 'Nhiều mây', fog: 'Sương mù',
  drizzle: 'Mưa phùn', rain: 'Có mưa', snow: 'Có tuyết', storm: 'Có dông',
}
export const labelOf = (code: number) => {
  if (code === 65 || code === 82) return 'Mưa to'
  if (code === 61 || code === 80) return 'Mưa nhẹ'
  return LABELS[kindOf(code)]
}

const ICONS: Record<WeatherKind, LucideIcon> = {
  clear: Sun, partly: CloudSun, overcast: Cloud, fog: CloudFog, drizzle: CloudDrizzle, rain: CloudRain, snow: CloudSnow, storm: CloudLightning,
}
const NIGHT_ICONS: Partial<Record<WeatherKind, LucideIcon>> = { clear: Moon, partly: CloudMoon }

export function iconOf(code: number, isDay = true): LucideIcon {
  const kind = kindOf(code)
  return (!isDay && NIGHT_ICONS[kind]) || ICONS[kind]
}
