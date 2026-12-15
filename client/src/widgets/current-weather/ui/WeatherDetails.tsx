import { Droplets, Eye, Gauge, Navigation, SunMedium, Umbrella, type LucideIcon } from 'lucide-react'
import type { Conditions } from '@/entities/forecast'

const number = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0, useGrouping: false })
/** The arrow icon is drawn pointing north-east. */
const ICON_ANGLE = 45

export function WeatherDetails({ conditions: c }: { conditions: Conditions }) {
  return (
    <dl className="grid [text-shadow:0_1px_12px_#07131fb3] grid-cols-2 gap-x-8 gap-y-5 sm:grid-cols-3 lg:grid-cols-2">
      <Detail icon={Umbrella} label="Khả năng mưa" value={c.precipitationChance} unit="%" />
      <Detail icon={Droplets} label="Độ ẩm" value={c.humidity} unit="%" />
      {/* The API gives where the wind comes from; the arrow shows where it goes. */}
      <Detail icon={Navigation} label="Gió" value={c.windSpeed} unit="km/h" rotate={c.windDirection + 180 - ICON_ANGLE} />
      <Detail icon={SunMedium} label="Chỉ số UV" value={c.uvIndex} />
      <Detail icon={Gauge} label="Áp suất" value={c.pressure} unit="hPa" />
      <Detail icon={Eye} label="Tầm nhìn" value={c.visibility === null ? null : c.visibility / 1000} unit="km" />
    </dl>
  )
}

interface DetailProps { icon: LucideIcon; label: string; value: number | null; unit?: string; rotate?: number }

function Detail({ icon: Icon, label, value, unit, rotate }: DetailProps) {
  return (
    <div className="flex items-start gap-3">
      <Icon className="mt-0.5 size-5 shrink-0 text-sun" style={rotate === undefined ? undefined : { rotate: `${rotate}deg` }} aria-hidden />
      <div>
        <dt className="text-sm text-mist">{label}</dt>
        <dd className="text-xl font-medium tabular-nums">{value === null ? 'Chưa có' : `${number.format(value)}${unit ? ` ${unit}` : ''}`}</dd>
      </div>
    </div>
  )
}
