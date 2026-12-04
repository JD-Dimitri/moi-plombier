import { useState } from 'react'
import { getTheme, setTheme } from '../config/theme.js'
import Icon from './Icon.jsx'

/** Bouton soleil / lune. Libellé visible seulement dans le panneau mobile. */
export default function ThemeToggle() {
  const [theme, setState] = useState(getTheme)
  const dark = theme === 'dark'
  const toggle = () => {
    const next = dark ? 'light' : 'dark'
    setTheme(next)
    setState(next)
  }
  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={toggle}
      aria-pressed={dark}
      aria-label={dark ? 'Passer en mode jour' : 'Passer en mode nuit'}
      title={dark ? 'Mode jour' : 'Mode nuit'}
    >
      <Icon name={dark ? 'sun' : 'moon'} size={20} />
      <span className="theme-toggle__label">{dark ? 'Mode jour' : 'Mode nuit'}</span>
    </button>
  )
}
