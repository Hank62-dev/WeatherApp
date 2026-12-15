import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type Unit = 'celsius' | 'fahrenheit'

export const useUnitStore = create<{ unit: Unit; setUnit: (unit: Unit) => void }>()(
  persist((set) => ({ unit: 'celsius', setUnit: (unit) => set({ unit }) }), { name: 'weather:unit' }),
)

export const inUnit = (celsius: number, unit: Unit) => Math.round(unit === 'celsius' ? celsius : celsius * 1.8 + 32)
