import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Router } from './router.jsx'
import App from './App.jsx'
import { missingFields } from './config/site.js'
import './styles.css'

if (import.meta.env.DEV) {
  const missing = missingFields()
  if (missing.length) {
    console.warn(`[moi-plombier] ${missing.length} champ(s) à compléter dans src/config/site.js :\n- ${missing.join('\n- ')}`)
  }
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Router>
      <App />
    </Router>
  </StrictMode>,
)
