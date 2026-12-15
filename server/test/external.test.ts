import { describe, expect, it, vi } from 'vitest'
import { UpstreamUnavailableError } from '../src/domain/errors/upstream-unavailable.error.js'
import { FallbackPlaceFinder } from '../src/infrastructure/external/fallback.place-finder.js'
import { OpenMeteoProvider } from '../src/infrastructure/external/open-meteo.provider.js'
import { PhotonPlaceFinder } from '../src/infrastructure/external/photon.place-finder.js'

const daLat = { results: [{ id: 1, name: 'Đà Lạt', latitude: 11.9, longitude: 108.4, admin1: 'Lâm Đồng', country: 'Việt Nam' }] }
const daLatOsm = { features: [{ properties: { osm_id: 5, name: 'Đà Lạt', state: 'Lâm Đồng', country: 'Việt Nam' }, geometry: { coordinates: [108.4, 11.9] } }] }
const down = () => vi.fn<typeof fetch>().mockRejectedValue(new TypeError('fetch failed'))
const replies = (body: unknown) => vi.fn<typeof fetch>().mockImplementation(async () => Response.json(body))

describe('place search', () => {
  it('uses Open-Meteo when it answers', async () => {
    const backup = replies(daLatOsm)
    const places = await new FallbackPlaceFinder(new OpenMeteoProvider(replies(daLat)), new PhotonPlaceFinder(backup)).searchPlaces('đà lạt')
    expect(places).toMatchObject([{ id: 1, name: 'Đà Lạt', region: 'Lâm Đồng' }])
    expect(backup).not.toHaveBeenCalled()
  })
  it('uses Photon when Open-Meteo is down', async () => {
    const places = await new FallbackPlaceFinder(new OpenMeteoProvider(down()), new PhotonPlaceFinder(replies(daLatOsm))).searchPlaces('đà lạt')
    expect(places).toEqual([{ id: -5, name: 'Đà Lạt', region: 'Lâm Đồng', country: 'Việt Nam', latitude: 11.9, longitude: 108.4 }])
  })
  it('does not ask the backup when there is simply no match', async () => {
    const backup = replies(daLatOsm)
    expect(await new FallbackPlaceFinder(new OpenMeteoProvider(replies({})), new PhotonPlaceFinder(backup)).searchPlaces('zzz')).toEqual([])
    expect(backup).not.toHaveBeenCalled()
  })
})

it('tries the forecast twice before giving up', async () => {
  const fetcher = down()
  await expect(new OpenMeteoProvider(fetcher).forecast({ latitude: 1, longitude: 1 })).rejects.toBeInstanceOf(UpstreamUnavailableError)
  expect(fetcher).toHaveBeenCalledTimes(2)
})
