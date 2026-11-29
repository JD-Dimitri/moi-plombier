import { useEffect } from 'react'
import { site } from '../config/site.js'

function setMeta(selector, attr, value) {
  let el = document.head.querySelector(selector)
  if (!el) {
    el = document.createElement(selector.startsWith('link') ? 'link' : 'meta')
    const m = selector.match(/\[(\w+(?::\w+)?)="([^"]+)"\]/)
    if (m) el.setAttribute(m[1], m[2])
    document.head.appendChild(el)
  }
  el.setAttribute(attr, value)
}

/** Met à jour title, description, canonical et Open Graph à chaque changement de page. */
export default function Seo({ title, description, path = '/', noindex = false, keywords }) {
  useEffect(() => {
    const url = `${site.url}${path === '/' ? '/' : path}`
    document.title = title
    setMeta('meta[name="description"]', 'content', description)
    setMeta('link[rel="canonical"]', 'href', url)
    setMeta('meta[property="og:title"]', 'content', title)
    setMeta('meta[property="og:description"]', 'content', description)
    setMeta('meta[property="og:url"]', 'content', url)
    setMeta('meta[name="robots"]', 'content', noindex ? 'noindex, follow' : 'index, follow')
    if (keywords) setMeta('meta[name="keywords"]', 'content', keywords.join(', '))
  }, [title, description, path, noindex, keywords])
  return null
}
