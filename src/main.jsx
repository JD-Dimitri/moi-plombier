import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Router } from './router.jsx'
import App from './App.jsx'
import { missingFields } from './config/site.js'
import { applyOverrides, readInlineOverrides } from './config/overrides.js'
import './styles.css'
import { initTheme } from './config/theme.js'

initTheme()

if (import.meta.env.DEV) {
  const missing = missingFields()
  if (missing.length) {
    console.warn(`[moi-plombier] ${missing.length} champ(s) à compléter dans src/config/site.js :\n- ${missing.join('\n- ')}`)
  }
}

/**
 * Contenus modifiés par le SUPER_ADMIN : lus dans index.html (injectés par le
 * serveur, aucune attente) ou, à défaut, demandés à l'API (1,5 s max).
 */
async function loadOverrides() {
  const inline = readInlineOverrides()
  if (inline) return inline
  try {
    const ctrl = new AbortController()
    const t = setTimeout(() => ctrl.abort(), 1500)
    const res = await fetch('/api/site', { signal: ctrl.signal })
    clearTimeout(t)
    const data = await res.json()
    return data?.overrides ?? {}
  } catch {
    return {} // API injoignable : valeurs du code
  }
}

loadOverrides().then((o) => {
  applyOverrides(o)
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <Router>
        <App />
      </Router>
    </StrictMode>,
  )
})
