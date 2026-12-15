import { HOURS_PER_DAY, inUnit, labelOf, nameDay, shortDate, useUnitStore, WeatherIcon, type Forecast } from '@/entities/forecast'
import { useTimeStore } from '@/features/travel-time'
import { ToggleGroup, ToggleGroupItem } from '@/shared/ui/toggle-group'

export function Week({ forecast, index, nowIndex }: { forecast: Forecast; index: number; nowIndex: number }) {
  const unit = useUnitStore((s) => s.unit)
  const travelTo = useTimeStore((s) => s.travelTo)
  const selectedDay = Math.floor(index / HOURS_PER_DAY)
  const today = Math.floor(nowIndex / HOURS_PER_DAY)

  return (
    <ToggleGroup
      type="single"
      spacing={1}
      value={String(selectedDay)}
      onValueChange={(day) => day && travelTo(Number(day) * HOURS_PER_DAY + (index % HOURS_PER_DAY))}
      aria-label="Chọn ngày"
      className="-mx-5 flex w-auto snap-x items-stretch justify-start gap-1 overflow-x-auto px-5 pb-2 sm:mx-0 sm:w-full sm:px-0 lg:grid lg:grid-cols-8"
    >
      {forecast.days.map((day, i) => {
        const name = nameDay(day.date, i - today)
        return (
          <ToggleGroupItem
            key={day.date}
            value={String(i)}
            aria-label={`${name} ${shortDate(day.date)}, ${labelOf(day.weatherCode)}, cao ${inUnit(day.high, unit)} độ, thấp ${inUnit(day.low, unit)} độ`}
            className="flex h-auto min-w-24 shrink-0 snap-start flex-col items-start gap-1 rounded-md px-3 py-3 text-base font-normal whitespace-nowrap data-[state=on]:bg-white/15 lg:min-w-0"
          >
            <span className="first-letter:uppercase">{name}</span>
            <WeatherIcon code={day.weatherCode} className="my-1 size-6 text-sun" />
            <span className="tabular-nums">
              {inUnit(day.high, unit)}° <span className="text-muted-foreground">{inUnit(day.low, unit)}°</span>
            </span>
          </ToggleGroupItem>
        )
      })}
    </ToggleGroup>
  )
}
