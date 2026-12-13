import { useLayoutEffect, useState } from 'react'
import { Monitor, Moon, Sun } from 'lucide-react'
import { readTheme, saveTheme } from '../utils/session'

const themes = [
  ['light', 'Light', Sun],
  ['dark', 'Dark', Moon],
  ['system', 'Use system theme', Monitor],
]

export default function ThemePicker({ onSave }) {
  const [theme, setTheme] = useState(readTheme)
  useLayoutEffect(() => {
    const system = window.matchMedia('(prefers-color-scheme: dark)')
    function apply() {
      document.documentElement.dataset.theme =
        theme === 'system' ? (system.matches ? 'dark' : 'light') : theme
    }
    apply()
    if (theme !== 'system') return
    system.addEventListener('change', apply)
    return () => system.removeEventListener('change', apply)
  }, [theme])

  return (
    <div className="theme-picker" role="group" aria-label="Theme">
      {themes.map(([value, label, Icon]) => (
        <button
          key={value}
          title={label}
          aria-label={label}
          aria-pressed={theme === value}
          onClick={() => {
            setTheme(value)
            onSave(saveTheme(value))
          }}
        >
          <Icon size={18} />
        </button>
      ))}
    </div>
  )
}
