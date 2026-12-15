import { createElement } from 'react'
import { iconOf } from '../lib/weather-code'

interface WeatherIconProps { code: number; isDay?: boolean; className?: string }

export function WeatherIcon({ code, isDay, className }: WeatherIconProps) {
  return createElement(iconOf(code, isDay), { className, 'aria-hidden': true })
}
