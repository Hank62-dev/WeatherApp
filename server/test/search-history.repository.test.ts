import { MongoClient } from 'mongodb'
import { MongoMemoryServer } from 'mongodb-memory-server'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { SearchHistoryRepository } from '../src/domain/repositories/search-history.repository.js'
import { MemorySearchHistoryRepository } from '../src/infrastructure/database/memory-search-history.repository.js'
import { MongoSearchHistoryRepository } from '../src/infrastructure/database/mongo-search-history.repository.js'
import { place } from './fixtures.js'

let server: MongoMemoryServer
let client: MongoClient
beforeAll(async () => {
  server = await MongoMemoryServer.create()
  client = await new MongoClient(server.getUri('weather')).connect()
}, 60_000)
afterAll(async () => {
  await client?.close()
  await server?.stop()
})

const implementations: [string, () => Promise<SearchHistoryRepository>][] = [
  ['memory', async () => new MemorySearchHistoryRepository()],
  ['mongo', async () => {
    const db = client.db()
    await db.dropDatabase()
    const repository = new MongoSearchHistoryRepository(db)
    await repository.ensureIndexes()
    return repository
  }],
]

describe.each(implementations)('%s search history', (_name, create) => {
  const at = (minute: number) => new Date(Date.UTC(2026, 0, 1, 0, minute))

  it('lists newest first and moves a repeated place to the top', async () => {
    const repository = await create()
    await repository.save('a', { place: place(1), searchedAt: at(1) })
    await repository.save('a', { place: place(2), searchedAt: at(2) })
    await repository.save('a', { place: place(1), searchedAt: at(3) })
    expect(await repository.list('a', 10)).toEqual([
      { place: place(1), searchedAt: at(3) },
      { place: place(2), searchedAt: at(2) },
    ])
    expect(await repository.list('a', 1)).toHaveLength(1)
  })

  it('only touches the history of the given visitor', async () => {
    const repository = await create()
    await repository.save('a', { place: place(1), searchedAt: at(1) })
    await repository.save('b', { place: place(1), searchedAt: at(1) })
    await repository.save('b', { place: place(2), searchedAt: at(2) })
    await repository.remove('b', 1)
    expect((await repository.list('b', 10)).map((e) => e.place.id)).toEqual([2])
    await repository.clear('b')
    expect(await repository.list('b', 10)).toEqual([])
    expect(await repository.list('a', 10)).toHaveLength(1)
  })
})
