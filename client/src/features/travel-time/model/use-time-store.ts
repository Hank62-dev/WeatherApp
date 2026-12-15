import { create } from 'zustand'

interface TimeStore {
  /** Fractional hour index into the forecast, or null to follow the clock. */
  index: number | null
  travelTo: (index: number) => void
  backToNow: () => void
}

export const useTimeStore = create<TimeStore>((set) => ({
  index: null,
  travelTo: (index) => set({ index }),
  backToNow: () => set({ index: null }),
}))
