import { MongoClient } from 'mongodb'
import { GetForecast } from './application/use-cases/get-forecast.js'
import { SearchHistory } from './application/use-cases/search-history.js'
import { SearchPlaces } from './application/use-cases/search-places.js'
import type { SearchHistoryRepository } from './domain/repositories/search-history.repository.js'
import { MemoryCache } from './infrastructure/cache/memory-cache.js'
import type { Env } from './infrastructure/config/env.js'
import { MemorySearchHistoryRepository } from './infrastructure/database/memory-search-history.repository.js'
import { MongoSearchHistoryRepository } from './infrastructure/database/mongo-search-history.repository.js'
import { FallbackPlaceFinder } from './infrastructure/external/fallback.place-finder.js'
import { OpenMeteoProvider } from './infrastructure/external/open-meteo.provider.js'
import { PhotonPlaceFinder } from './infrastructure/external/photon.place-finder.js'

export async function createContainer(env: Pick<Env, 'MONGODB_URI'>) {
  const cache = new MemoryCache()
  const openMeteo = new OpenMeteoProvider()
  const { repository, close } = await connectHistory(env.MONGODB_URI)
  return {
    getForecast: new GetForecast(openMeteo, cache),
    searchPlaces: new SearchPlaces(new FallbackPlaceFinder(openMeteo, new PhotonPlaceFinder()), cache),
    history: new SearchHistory(repository),
    close,
  }
}

async function connectHistory(uri: string | undefined): Promise<{ repository: SearchHistoryRepository; close: () => Promise<void> }> {
  if (!uri) return { repository: new MemorySearchHistoryRepository(), close: async () => {} }
  const client = await new MongoClient(uri, { serverSelectionTimeoutMS: 5_000 }).connect()
  const repository = new MongoSearchHistoryRepository(client.db())
  await repository.ensureIndexes()
  return { repository, close: () => client.close() }
}
