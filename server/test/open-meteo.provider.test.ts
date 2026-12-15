import { describe, expect, it, vi } from 'vitest'
import { UpstreamUnavailableError } from '../src/domain/errors/upstream-unavailable.error.js'
import { OpenMeteoProvider } from '../src/infrastructure/external/open-meteo.provider.js'

const places = { results: [{ id: 1, name: 'Đà Lạt', latitude: 11.9, longitude: 108.4, admin1: 'Lâm Đồng', country: 'Việt Nam' }] }

describe('OpenMeteoProvider', () => {
  it('retries once after a dropped connection', async () => {
    const fetcher = vi.fn<typeof fetch>().mockRejectedValueOnce(new TypeError('fetch failed')).mockResolvedValueOnce(Response.json(places))
    expect(await new OpenMeteoProvider(fetcher).searchPlaces('đà lạt')).toMatchObject([{ name: 'Đà Lạt', region: 'Lâm Đồng' }])
    expect(new URL(String(fetcher.mock.calls[0]![0])).searchParams.get('name')).toBe('đà lạt')
  })
  it('gives up after the second failure', async () => {
    const fetcher = vi.fn<typeof fetch>().mockImplementation(async () => new Response('', { status: 503 }))
    await expect(new OpenMeteoProvider(fetcher).searchPlaces('x')).rejects.toBeInstanceOf(UpstreamUnavailableError)
    expect(fetcher).toHaveBeenCalledTimes(2)
  })
  it('returns no places when the service finds none', async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(Response.json({ generationtime_ms: 1 }))
    expect(await new OpenMeteoProvider(fetcher).searchPlaces('zzz')).toEqual([])
  })
})
