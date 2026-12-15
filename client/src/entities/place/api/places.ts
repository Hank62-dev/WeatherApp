import { keepPreviousData, queryOptions, useMutation, useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { getJson, send } from '@/shared/api/http'
import { placeSchema, type Place } from '../model/place'

export const MIN_QUERY_LENGTH = 2

export const placesQuery = (query: string) =>
  queryOptions({
    queryKey: ['places', query],
    queryFn: ({ signal }) => getJson(`/places?${new URLSearchParams({ q: query })}`, z.array(placeSchema), signal),
    enabled: query.length >= MIN_QUERY_LENGTH,
    placeholderData: keepPreviousData,
    staleTime: Infinity,
  })

export const historyQuery = queryOptions({
  queryKey: ['history'],
  queryFn: async ({ signal }) => (await getJson('/history', z.array(z.object({ place: placeSchema })), signal)).map((e) => e.place),
})

export function useHistoryActions() {
  const client = useQueryClient()
  const onSettled = () => client.invalidateQueries({ queryKey: historyQuery.queryKey })
  const record = useMutation({ mutationFn: (place: Place) => send('POST', '/history', place), onSettled })
  const clear = useMutation({ mutationFn: () => send('DELETE', '/history'), onSettled })
  return { record: record.mutate, clear: clear.mutate }
}
