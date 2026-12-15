import { z } from 'zod'
import type { PlaceFinder } from '../../application/ports/place-finder.js'
import type { Place } from '../../domain/entities/place.js'
import { fetchJson } from './fetch-json.js'

const URL_BASE = 'https://photon.komoot.io/api/'
const schema = z.object({
  features: z.array(z.object({
    properties: z.object({ osm_id: z.number(), name: z.string().optional(), state: z.string().optional(), country: z.string().optional() }),
    geometry: z.object({ coordinates: z.tuple([z.number(), z.number()]) }),
  })),
})

/** OpenStreetMap search hosted by Komoot. Needs no key. */
export class PhotonPlaceFinder implements PlaceFinder {
  constructor(private readonly fetcher: typeof fetch = fetch) {}

  async searchPlaces(query: string): Promise<Place[]> {
    const url = `${URL_BASE}?${new URLSearchParams({ q: query, limit: '8', layer: 'city' })}`
    const { features } = await fetchJson(url, schema, { service: 'Photon', attempts: 1, timeoutMs: 6_000, fetcher: this.fetcher })
    return features.flatMap(({ properties: p, geometry: { coordinates: [longitude, latitude] } }) =>
      // Negative so an OpenStreetMap id can never equal a GeoNames id.
      p.name ? [{ id: -p.osm_id, name: p.name, region: p.state ?? null, country: p.country ?? null, latitude, longitude }] : [])
  }
}
