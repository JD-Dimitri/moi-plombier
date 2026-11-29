/**
 * Mini-routeur SPA (History API) — évite une dépendance externe.
 * Gère : liens internes, retour/avance du navigateur, ancres (#devis), remontée en haut de page.
 */
import { createContext, useCallback, useContext, useEffect, useState } from 'react'

const RouterContext = createContext({ path: '/', navigate: () => {} })

const normalize = (p) => (p.length > 1 && p.endsWith('/') ? p.slice(0, -1) : p) || '/'

/**
 * Mode « hash » (#/services/...) : utilisé uniquement par la version autonome
 * (fichier HTML ouvert hors ligne). Le site en production utilise des URL normales.
 */
const HASH = typeof window !== 'undefined' && window.__MP_HASH_ROUTING__ === true

/** Lit le chemin courant et l'éventuelle ancre (#devis). */
function readLocation() {
  if (!HASH) return { path: normalize(window.location.pathname), hash: window.location.hash }
  const raw = window.location.hash.replace(/^#/, '') || '/'
  const [p, anchor] = raw.split('#')
  return { path: normalize(p.startsWith('/') ? p : '/'), hash: anchor ? `#${anchor}` : '' }
}

/**
 * Met à jour l'adresse sans jamais bloquer la navigation : certains contextes
 * (aperçu ouvert dans un cadre isolé, about:srcdoc…) interdisent pushState.
 * Dans ce cas on tente l'ancre, sinon on navigue seulement en mémoire.
 */
function updateUrl(url) {
  try {
    window.history.pushState({}, '', url)
  } catch {
    if (HASH) {
      try { window.location.hash = url.slice(1) } catch { /* navigation en mémoire */ }
    }
  }
}

export const hrefFor =(to) => (HASH && to.startsWith('/') ? `#${to}` : to)

function scrollToHash(hash) {
  if (!hash) return false
  const el = document.getElementById(hash.slice(1))
  if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); return true }
  return false
}

export function Router({ children, initialPath }) {
  const [path, setPath] = useState(() =>
    normalize(initialPath ?? (typeof window !== 'undefined' ? readLocation().path : '/')),
  )

  const navigate = useCallback((to) => {
    const url = new URL(to, 'http://x')
    const next = normalize(url.pathname)
    const samePage = next === readLocation().path
    const target = url.pathname + url.search + url.hash
    updateUrl(HASH ? `#${target}` : target)
    setPath(next)
    if (url.hash) {
      setTimeout(() => scrollToHash(url.hash) || window.scrollTo(0, 0), samePage ? 0 : 60)
    } else {
      window.scrollTo({ top: 0, behavior: samePage ? 'smooth' : 'auto' })
    }
  }, [])

  useEffect(() => {
    const onPop = () => setPath(readLocation().path)
    window.addEventListener('popstate', onPop)
    if (HASH) window.addEventListener('hashchange', onPop)
    const initial = readLocation().hash
    if (initial) setTimeout(() => scrollToHash(initial), 50)

    // Liens internes « bruts » (<a href="/...">) hors composant Link : même traitement
    const onClick = (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const a = e.target.closest?.('a[href^="/"]')
      if (!a || a.target === '_blank') return
      e.preventDefault()
      navigate(a.getAttribute('href'))
    }
    document.addEventListener('click', onClick)
    return () => {
      window.removeEventListener('popstate', onPop)
      window.removeEventListener('hashchange', onPop)
      document.removeEventListener('click', onClick)
    }
  }, [navigate])

  return <RouterContext.Provider value={{ path, navigate }}>{children}</RouterContext.Provider>
}

export const useRouter = () => useContext(RouterContext)

export function Link({ to, onClick, children, ...rest }) {
  const { navigate, path } = useRouter()
  const handle = (e) => {
    onClick?.(e)
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    if (!to.startsWith('/')) return // lien externe, tel:, mailto:…
    e.preventDefault()
    navigate(to)
  }
  const current = to.split('#')[0] === path ? 'page' : undefined
  return (
    <a href={hrefFor(to)} onClick={handle} aria-current={current} {...rest}>
      {children}
    </a>
  )
}
