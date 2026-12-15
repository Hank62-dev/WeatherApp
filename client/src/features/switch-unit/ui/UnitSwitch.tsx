import { useUnitStore, type Unit } from '@/entities/forecast'
import { ToggleGroup, ToggleGroupItem } from '@/shared/ui/toggle-group'

const OPTIONS: { value: Unit; symbol: string; label: string }[] = [
  { value: 'celsius', symbol: '°C', label: 'Độ C' },
  { value: 'fahrenheit', symbol: '°F', label: 'Độ F' },
]

export function UnitSwitch() {
  const { unit, setUnit } = useUnitStore()
  return (
    <ToggleGroup type="single" value={unit} onValueChange={(value) => value && setUnit(value as Unit)} aria-label="Đơn vị nhiệt độ" className="rounded-md bg-ink/40 backdrop-blur-sm">
      {OPTIONS.map(({ value, symbol, label }) => (
        <ToggleGroupItem key={value} value={value} aria-label={label} className="size-11 text-base">{symbol}</ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}
