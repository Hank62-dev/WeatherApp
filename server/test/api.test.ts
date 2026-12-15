import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GetForecast } from '../src/application/use-cases/get-forecast.js'
import { SearchHistory } from '../src/application/use-cases/search-history.js'
import { SearchPlaces } from '../src/application/use-cases/search-places.js'
import { UpstreamUnavailableError } from '../src/domain/errors/upstream-unavailable.error.js'
import { MemoryCache } from '../src/infrastructure/cache/memory-cache.js'
import { MemorySearchHistoryRepository } from '../src/infrastructure/database/memory-search-history.repository.js'
import { buildApp } from '../src/presentation/http/app.js'
import { forecast, place } from './fixtures.js'

const weather = { forecast: vi.fn(), searchPlaces: vi.fn() }
let app: Awaited<ReturnType<typeof buildApp>>

beforeEach(async () => {
  weather.forecast.mockReset().mockResolvedValue(forecast)
  weather.searchPlaces.mockReset().mockResolvedValue([place(1)])
  const cache = new MemoryCache()
  app = await buildApp({
    getForecast: new GetForecast(weather, cache),
    searchPlaces: new SearchPlaces(weather, cache),
    history: new SearchHistory(new MemorySearchHistoryRepository()),
    origins: ['http://localhost:5173'], cookieSecret: 'x'.repeat(32), secureCookies: false, logger: false,
  })
})
afterEach(() => app.close())

describe('forecast', () => {
  it('shares one upstream call between nearby requests', async () => {
    const urls = ['/api/forecast?latitude=10.801&longitude=106.6', '/api/forecast?latitude=10.802&longitude=106.6']
    const responses = await Promise.all(urls.map((url) => app.inject(url)))
    expect(responses.map((r) => r.statusCode)).toEqual([200, 200])
    expect(weather.forecast).toHaveBeenCalledOnce()
  })
  it('rejects coordinates outside the globe', async () => {
    const response = await app.inject('/api/forecast?latitude=120&longitude=0')
    expect(response.statusCode).toBe(400)
    expect(response.headers['content-type']).toContain('application/problem+json')
    expect(weather.forecast).not.toHaveBeenCalled()
  })
  it('reports an upstream failure without leaking its cause, then recovers', async () => {
    weather.forecast.mockRejectedValueOnce(new UpstreamUnavailableError('Open-Meteo', { cause: new Error('secret') }))
    const failed = await app.inject('/api/forecast?latitude=1&longitude=1')
    expect(failed.statusCode).toBe(502)
    expect(failed.body).not.toContain('secret')
    expect((await app.inject('/api/forecast?latitude=1&longitude=1')).statusCode).toBe(200)
  })
})

describe('history', () => {
  const visit = async () => {
    const response = await app.inject({ method: 'POST', url: '/api/history', payload: place(1) })
    const { name, value } = response.cookies[0]!
    return { [name]: value }
  }
  it('belongs to the visitor who made the search', async () => {
    const cookies = await visit()
    expect((await app.inject({ url: '/api/history', cookies })).json()).toMatchObject([{ place: { id: 1 } }])
    expect((await app.inject('/api/history')).json()).toEqual([])
  })
  it('ignores a forged visitor cookie', async () => {
    const cookies = await visit()
    const forged = { visitor: cookies.visitor!.replace(/\..*/, '.forged') }
    expect((await app.inject({ url: '/api/history', cookies: forged })).json()).toEqual([])
  })
  it('removes one place', async () => {
    const cookies = await visit()
    expect((await app.inject({ method: 'DELETE', url: '/api/history/1', cookies })).statusCode).toBe(204)
    expect((await app.inject({ url: '/api/history', cookies })).json()).toEqual([])
  })
})
