import type { PlaceFinder } from '../../application/ports/place-finder.js'
import { UpstreamUnavailableError } from '../../domain/errors/upstream-unavailable.error.js'

/** Asks the backup only when the primary cannot be reached, not when it simply finds nothing. */
export class FallbackPlaceFinder implements PlaceFinder {
  constructor(private readonly primary: PlaceFinder, private readonly backup: PlaceFinder) {}

  async searchPlaces(query: string) {
    try {
      return await this.primary.searchPlaces(query)
    } catch (error) {
      if (!(error instanceof UpstreamUnavailableError)) throw error
      return this.backup.searchPlaces(query)
    }
  }
}
