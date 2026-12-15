import { inUnit, labelOf, useUnitStore, type Conditions } from '@/entities/forecast'
import { describePlace, type Place } from '@/entities/place'

export function CurrentWeather({ place, conditions, when }: { place: Place; conditions: Conditions; when: string }) {
  const unit = useUnitStore((s) => s.unit)
  return (
    <section aria-label="Thời tiết đang xem" className="[text-shadow:0_1px_24px_#07131f66]">
      <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-5xl">{place.name}</h1>
      <p className="mt-2 text-lg text-mist">{[describePlace(place), when].filter(Boolean).join(', ')}</p>
      <p className="temperature mt-2 -ml-1 text-[clamp(8rem,24vw,17rem)] leading-[.86]">{inUnit(conditions.temperature, unit)}°</p>
      <p className="mt-4 text-xl sm:text-2xl">
        {labelOf(conditions.weatherCode)}, cảm giác như {inUnit(conditions.feelsLike, unit)}°
      </p>
    </section>
  )
}
