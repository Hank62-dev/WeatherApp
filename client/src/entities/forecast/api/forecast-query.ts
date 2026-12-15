import { queryOptions } from '@tanstack/react-query'
import { getJson } from '@/shared/api/http'
import { forecastSchema } from '../model/forecast'

const TEN_MINUTES = 10 * 60_000

export const forecastQuery = ({ latitude, longitude }: { latitude: number; longitude: number }) =>
  queryOptions({
    queryKey: ['forecast', latitude, longitude],
    queryFn: ({ signal }) => getJson(`/forecast?latitude=${latitude}&longitude=${longitude}`, forecastSchema, signal),
    staleTime: TEN_MINUTES,
    refetchInterval: TEN_MINUTES,
  })
