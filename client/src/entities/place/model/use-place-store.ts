import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { SUGGESTED_PLACES } from '../config/suggested-places'
import { placeSchema, type Place } from './place'

interface PlaceStore {
  place: Place
  setPlace: (place: Place) => void
}

export const usePlaceStore = create<PlaceStore>()(
  persist((set) => ({ place: SUGGESTED_PLACES[0], setPlace: (place) => set({ place }) }), {
    name: 'weather:place',
    partialize: ({ place }) => ({ place }),
    merge: (saved, current) => {
      const parsed = placeSchema.safeParse((saved as Partial<PlaceStore> | undefined)?.place)
      return parsed.success ? { ...current, place: parsed.data } : current
    },
  }),
)
