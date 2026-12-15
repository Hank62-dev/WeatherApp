import { useMemo } from 'react'
import { area as areaShape, curveMonotoneX, line as lineShape } from 'd3-shape'
import { clockAt, conditionsAt, HOURS_PER_DAY, inUnit, labelOf, lastIndex, useUnitStore, type Forecast } from '@/entities/forecast'
import { Slider } from '@/shared/ui/slider'
import { useTimeStore } from '../model/use-time-store'

const STEP = 0.25
const VIEW = { width: 960, height: 100, top: 14, bottom: 34 }
const HOUR_MARKS = [0, 6, 12, 18]
/** Millimetres per hour drawn as a full-height bar. */
const HEAVY_RAIN = 10

export function DayTimeline({ forecast, index }: { forecast: Forecast; index: number }) {
  const travelTo = useTimeStore((s) => s.travelTo)
  const unit = useUnitStore((s) => s.unit)
  const dayStart = Math.floor(index / HOURS_PER_DAY) * HOURS_PER_DAY

  const { line, area, bars } = useMemo(() => {
    const points = forecast.hours.slice(dayStart, dayStart + HOURS_PER_DAY + 1)
    const temperatures = points.map((p) => p.temperature)
    const low = Math.min(...temperatures)
    const span = Math.max(Math.max(...temperatures) - low, 4)
    const x = (i: number) => (i / HOURS_PER_DAY) * VIEW.width
    const y = (t: number) => VIEW.height - VIEW.bottom - ((t - low) / span) * (VIEW.height - VIEW.bottom - VIEW.top)
    return {
      line: lineShape<number>().x((_, i) => x(i)).y(y).curve(curveMonotoneX)(temperatures) ?? '',
      area: areaShape<number>().x((_, i) => x(i)).y0(VIEW.height).y1(y).curve(curveMonotoneX)(temperatures) ?? '',
      bars: points.slice(0, HOURS_PER_DAY).flatMap((p, i) =>
        p.precipitation > 0 ? [{ x: x(i) + 4, height: 4 + Math.min(p.precipitation / HEAVY_RAIN, 1) * (VIEW.height - 20) }] : []),
    }
  }, [forecast, dayStart])

  const selected = conditionsAt(forecast, index)
  const spoken = `${clockAt(index)}, ${inUnit(selected.temperature, unit)} độ, ${labelOf(selected.weatherCode)}`

  return (
    <div className="relative">
      {/* The slider insets its thumb by half its width, so the chart is inset by the same amount. */}
      <div className="px-2">
        <svg viewBox={`0 0 ${VIEW.width} ${VIEW.height}`} preserveAspectRatio="none" className="h-24 w-full" aria-hidden>
          <defs>
            <linearGradient id="temperature-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="var(--sun)" stopOpacity=".28" />
              <stop offset="1" stopColor="var(--sun)" stopOpacity="0" />
            </linearGradient>
          </defs>
          {bars.map((bar) => (
            <rect key={bar.x} x={bar.x} y={VIEW.height - bar.height} width={VIEW.width / HOURS_PER_DAY - 8} height={bar.height} fill="var(--rain)" opacity=".5" />
          ))}
          <path d={area} fill="url(#temperature-fill)" />
          <path d={line} fill="none" stroke="var(--sun)" strokeWidth="2.5" vectorEffect="non-scaling-stroke" strokeLinecap="round" />
        </svg>
      </div>
      <Slider
        aria-label="Chọn giờ trong ngày"
        min={0}
        max={HOURS_PER_DAY}
        step={STEP}
        value={[index - dayStart]}
        onValueChange={([hour = 0]) => travelTo(Math.min(dayStart + Math.min(hour, HOURS_PER_DAY - STEP), lastIndex(forecast)))}
        thumbProps={{ 'aria-valuetext': spoken }}
        className="!absolute inset-x-0 top-0 h-24 cursor-ew-resize [&_[data-slot=slider-range]]:bg-transparent [&_[data-slot=slider-thumb]]:h-24 [&_[data-slot=slider-thumb]]:w-4 [&_[data-slot=slider-thumb]]:rounded-md [&_[data-slot=slider-thumb]]:border-white/70 [&_[data-slot=slider-thumb]]:bg-white/25 [&_[data-slot=slider-track]]:h-full [&_[data-slot=slider-track]]:bg-transparent"
      />
      <div className="relative mx-2 mt-2 h-5 text-sm text-muted-foreground" aria-hidden>
        {HOUR_MARKS.map((hour) => (
          <span key={hour} className="absolute" style={{ left: `${(hour / HOURS_PER_DAY) * 100}%` }}>{clockAt(hour)}</span>
        ))}
      </div>
    </div>
  )
}
