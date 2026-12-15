import { Suspense, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { RotateCcw } from 'lucide-react'
import { clockAt, conditionsAt, forecastQuery, HOURS_PER_DAY, indexOfInstant, nameDay, type Forecast } from '@/entities/forecast'
import { usePlaceStore, type Place } from '@/entities/place'
import { PlacePicker } from '@/features/select-place'
import { UnitSwitch } from '@/features/switch-unit'
import { DayTimeline, useTimeStore } from '@/features/travel-time'
import { useNow } from '@/shared/lib/use-now'
import { Button } from '@/shared/ui/button'
import { CurrentWeather, WeatherDetails } from '@/widgets/current-weather'
import { SkyScene, skyStateAt } from '@/widgets/sky-scene'
import { Week } from '@/widgets/week'

const ONE_MINUTE = 60_000

export function HomePage() {
  const place = usePlaceStore((s) => s.place)
  const travelledIndex = useTimeStore((s) => s.index)
  const backToNow = useTimeStore((s) => s.backToNow)
  const { data: forecast, isError, isFetching, refetch } = useQuery(forecastQuery(place))
  const now = useNow(ONE_MINUTE)

  const nowIndex = forecast ? indexOfInstant(forecast, now) : 0
  const index = travelledIndex ?? nowIndex
  const sky = useMemo(() => (forecast ? skyStateAt(forecast, index) : null), [forecast, index])

  return (
    <>
      <Suspense fallback={null}>
        <SkyScene state={sky} />
      </Suspense>
      <div className="mx-auto flex min-h-dvh max-w-[90rem] flex-col px-5 pt-5 pb-4 sm:px-10 sm:pt-7">
        <header className="flex items-center justify-between gap-3">
          <span className="text-xl font-semibold tracking-tight max-sm:sr-only">WeatherApp</span>
          <div className="flex flex-1 items-center justify-between gap-3 sm:justify-end">
            <PlacePicker onSelect={backToNow} />
            <UnitSwitch />
          </div>
        </header>
        <main className="flex flex-1 flex-col">
          {forecast ? (
            <Weather forecast={forecast} place={place} index={index} nowIndex={nowIndex} isNow={travelledIndex === null} />
          ) : (
            <div className="my-auto max-w-xl" role="status">
              <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl">{place.name}</h1>
              {isError ? (
                <>
                  <p className="mt-4 text-xl">Chưa lấy được dự báo. Kiểm tra kết nối mạng rồi tải lại.</p>
                  <Button className="mt-6 h-11 px-5 text-base" disabled={isFetching} onClick={() => void refetch()}>Tải lại dự báo</Button>
                </>
              ) : (
                <p className="mt-4 text-xl">Đang tải dự báo…</p>
              )}
            </div>
          )}
        </main>
      </div>
    </>
  )
}

interface WeatherProps { forecast: Forecast; place: Place; index: number; nowIndex: number; isNow: boolean }

function Weather({ forecast, place, index, nowIndex, isNow }: WeatherProps) {
  const backToNow = useTimeStore((s) => s.backToNow)
  const conditions = conditionsAt(forecast, index)
  const day = Math.floor(index / HOURS_PER_DAY)
  const dayName = nameDay(forecast.days[day]!.date, day - Math.floor(nowIndex / HOURS_PER_DAY))
  const when = isNow ? `bây giờ là ${clockAt(index)}` : `${dayName.toLocaleLowerCase('vi')} lúc ${clockAt(index)}`

  return (
    <>
      <div className="mt-8 mb-10 flex flex-1 flex-col justify-between gap-10 sm:mt-12 lg:flex-row lg:items-end">
        <CurrentWeather place={place} conditions={conditions} when={when} />
        <WeatherDetails conditions={conditions} />
      </div>
      <section aria-label="Dự báo theo giờ và ngày">
        <div className="mb-2 flex h-11 items-center justify-between">
          <h2 className="text-lg">Kéo để xem bầu trời theo giờ</h2>
          {!isNow && (
            <Button variant="ghost" className="h-11 text-base" onClick={backToNow}><RotateCcw aria-hidden /> Về hiện tại</Button>
          )}
        </div>
        <DayTimeline forecast={forecast} index={index} />
        <div className="mt-4"><Week forecast={forecast} index={index} nowIndex={nowIndex} /></div>
      </section>
      <footer className="mt-4 text-sm text-muted-foreground">
        Dữ liệu thời tiết từ{' '}
        <a className="underline underline-offset-4 hover:text-foreground" href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo.com</a>, địa danh từ{' '}
        <a className="underline underline-offset-4 hover:text-foreground" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>
      </footer>
    </>
  )
}
