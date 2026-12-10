import type { ReactElement } from 'react'

type ColorPickerProps = {
  color: string
  onChange: (color: string) => void
}

export function ColorPicker({ color, onChange }: ColorPickerProps): ReactElement {
  return (
    <label className="color-picker">
      Accent Color
      <input
        aria-label="Accent color"
        type="color"
        value={color}
        onChange={(event) => onChange(event.currentTarget.value)}
      />
      <code>{color}</code>
    </label>
  )
}
