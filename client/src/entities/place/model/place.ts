import { z } from 'zod'

export const placeSchema = z.object({
  id: z.number(),
  name: z.string(),
  region: z.string().nullable(),
  country: z.string().nullable(),
  latitude: z.number(),
  longitude: z.number(),
})
export type Place = z.infer<typeof placeSchema>

export const describePlace = ({ region, country }: Place) => [region, country].filter(Boolean).join(', ')
