import { z } from 'zod'

export const coordinatesQuery = z.object({
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
})
export const placesQuery = z.object({ q: z.string().trim().min(2).max(80) })
export const placeParams = z.object({ placeId: z.coerce.number().int() })
export const placeBody = z.object({
  id: z.number().int(),
  name: z.string().min(1).max(120),
  region: z.string().max(120).nullable(),
  country: z.string().max(120).nullable(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
})
