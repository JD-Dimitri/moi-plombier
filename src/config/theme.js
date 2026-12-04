import { useEffect, useState } from 'react'

/** Mode jour / nuit : attribut data-theme sur <html>, choix mémorisé sur l'appareil. */
const KEY = 'mp-theme'

export function getTheme() {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'
}

export function setTheme(theme, save = true) {
  document.documentElement.dataset.theme = theme
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', theme === 'dark' ? '#0E1117' : '#1B1D21')
  if (save) { try { localStorage.setItem(KEY, theme) } catch { /* stockage indisponible */ } }
}

/** Au démarrage : choix enregistré, sinon réglage du système. */
export function initTheme() {
  let saved = null
  try { saved = localStorage.getItem(KEY) } catch { /* stockage indisponible */ }
  const system = window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  setTheme(saved === 'dark' || saved === 'light' ? saved : system, false)
}

/** Hook React : thème courant, mis à jour quand le bouton jour / nuit change. */
export function useTheme() {
  const [theme, set] = useState(getTheme)
  useEffect(() => {
    const obs = new MutationObserver(() => set(getTheme()))
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => obs.disconnect()
  }, [])
  return theme
}
