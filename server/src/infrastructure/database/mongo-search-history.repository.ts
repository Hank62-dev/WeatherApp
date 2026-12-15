import type { Collection, Db } from 'mongodb'
import type { SearchEntry } from '../../domain/entities/search-entry.js'
import type { SearchHistoryRepository } from '../../domain/repositories/search-history.repository.js'

interface SearchDocument extends SearchEntry { visitorId: string }
const RETENTION_SECONDS = 90 * 24 * 60 * 60

export class MongoSearchHistoryRepository implements SearchHistoryRepository {
  private readonly searches: Collection<SearchDocument>
  constructor(db: Db) {
    this.searches = db.collection('searches')
  }

  async ensureIndexes() {
    await this.searches.createIndex({ visitorId: 1, 'place.id': 1 }, { unique: true })
    await this.searches.createIndex({ visitorId: 1, searchedAt: -1 })
    await this.searches.createIndex({ searchedAt: 1 }, { expireAfterSeconds: RETENTION_SECONDS })
  }
  async save(visitorId: string, { place, searchedAt }: SearchEntry) {
    await this.searches.updateOne({ visitorId, 'place.id': place.id }, { $set: { place, searchedAt } }, { upsert: true })
  }
  list(visitorId: string, limit: number) {
    return this.searches
      .find({ visitorId }, { projection: { _id: 0, place: 1, searchedAt: 1 } })
      .sort({ searchedAt: -1 }).limit(limit).toArray()
  }
  async remove(visitorId: string, placeId: number) {
    await this.searches.deleteOne({ visitorId, 'place.id': placeId })
  }
  async clear(visitorId: string) {
    await this.searches.deleteMany({ visitorId })
  }
}
