import { lazy, Suspense, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { History, LocateFixed, MapPin, Search, Trash2 } from 'lucide-react'
import { describePlace, historyQuery, MIN_QUERY_LENGTH, placesQuery, SUGGESTED_PLACES, useHistoryActions, usePlaceStore, type Place } from '@/entities/place'
import { useDebounced } from '@/shared/lib/use-debounced'
import { Button } from '@/shared/ui/button'
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/shared/ui/command'
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/shared/ui/dialog'
import { useMyLocation } from '../lib/use-my-location'

const PlaceGlobe = lazy(() => import('./PlaceGlobe'))
const keyOf = (place: Place) => `place-${place.id}`

export function PlacePicker({ onSelect }: { onSelect?: () => void }) {
  const { place: current, setPlace } = usePlaceStore()
  const [isOpen, setIsOpen] = useState(false)
  const [text, setText] = useState('')
  const [highlighted, setHighlighted] = useState('')
  const typed = text.trim()
  const query = useDebounced(typed, 300)
  const isSearching = typed.length >= MIN_QUERY_LENGTH

  const search = useQuery(placesQuery(query))
  const history = useQuery({ ...historyQuery, enabled: isOpen })
  const { record, clear } = useHistoryActions()

  const select = (place: Place) => {
    setPlace(place)
    setIsOpen(false)
    setText('')
    onSelect?.()
  }
  const selectFromSearch = (place: Place) => {
    record(place)
    select(place)
  }
  const { locate, isLocating } = useMyLocation(select)

  const recent = history.data ?? []
  const suggested = SUGGESTED_PLACES.filter((p) => !recent.some((r) => r.id === p.id))
  const found = isSearching ? (search.data ?? []) : []
  const onGlobe = [...found, ...recent, ...suggested].find((p) => keyOf(p) === highlighted) ?? current

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" className="h-11 bg-ink/40 px-4 text-base backdrop-blur-sm">
          <Search className="size-5" aria-hidden /> Tìm nơi khác
        </Button>
      </DialogTrigger>
      <DialogContent className="h-[min(44rem,calc(100dvh-2rem))] grid-rows-[minmax(0,2fr)_minmax(0,3fr)] gap-0 overflow-hidden p-0 sm:max-w-4xl md:grid-cols-2 md:grid-rows-1">
        <div className="min-h-0 bg-[radial-gradient(circle_at_50%_50%,#12395a,var(--ink)_70%)]">
          <Suspense fallback={null}>
            <PlaceGlobe place={onGlobe} />
          </Suspense>
        </div>
        <div className="flex min-h-0 flex-col p-4 md:pt-6">
          <DialogTitle className="px-2 text-2xl">Xem thời tiết ở đâu?</DialogTitle>
          <DialogDescription className="sr-only">Gõ tên thành phố rồi chọn trong danh sách.</DialogDescription>
          <Command shouldFilter={false} value={highlighted} onValueChange={setHighlighted} className="mt-3 min-h-0 bg-transparent">
            <CommandInput value={text} onValueChange={setText} placeholder="Tên thành phố" className="text-base" />
            <CommandList className="max-h-none flex-1">
              {isSearching ? (
                <>
                  {(search.isFetching || query !== typed) && found.length === 0 && <p className="px-2 py-6" role="status">Đang tìm “{typed}”…</p>}
                  {search.isError && !search.isFetching && query === typed && <p className="px-2 py-6">Chưa tìm được lúc này. Hãy thử lại sau ít phút.</p>}
                  {search.isSuccess && query === typed && <CommandEmpty>Không có nơi nào tên “{query}”.</CommandEmpty>}
                  {found.length > 0 && (
                    <CommandGroup heading="Kết quả">
                      {found.map((p) => <PlaceItem key={p.id} place={p} onSelect={selectFromSearch} />)}
                    </CommandGroup>
                  )}
                </>
              ) : (
                <>
                  <CommandItem value="my-location" onSelect={locate} disabled={isLocating} className="mx-2 mt-1 min-h-11 text-base">
                    <LocateFixed aria-hidden /> {isLocating ? 'Đang định vị…' : 'Dùng vị trí của tôi'}
                  </CommandItem>
                  {recent.length > 0 && (
                    <CommandGroup heading="Tìm gần đây">
                      {recent.map((p) => <PlaceItem key={p.id} place={p} icon={History} onSelect={selectFromSearch} />)}
                      <CommandItem value="clear-history" onSelect={() => clear()} className="min-h-11 text-muted-foreground">
                        <Trash2 aria-hidden /> Xóa tìm kiếm gần đây
                      </CommandItem>
                    </CommandGroup>
                  )}
                  <CommandGroup heading="Gợi ý">
                    {suggested.map((p) => <PlaceItem key={p.id} place={p} onSelect={select} />)}
                  </CommandGroup>
                </>
              )}
            </CommandList>
          </Command>
        </div>
      </DialogContent>
    </Dialog>
  )
}

interface PlaceItemProps { place: Place; icon?: typeof MapPin; onSelect: (place: Place) => void }

function PlaceItem({ place, icon: Icon = MapPin, onSelect }: PlaceItemProps) {
  return (
    <CommandItem value={keyOf(place)} onSelect={() => onSelect(place)} className="min-h-11 text-base">
      <Icon aria-hidden />
      <span className="truncate">{place.name}</span>
      <span className="ml-auto truncate pl-3 text-sm text-muted-foreground">{describePlace(place)}</span>
    </CommandItem>
  )
}
