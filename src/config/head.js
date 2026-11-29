/**
 * Génère, au moment du build, le <head> d'index.html, le sitemap et le robots.txt
 * à partir de site.js et content.js. Utilisé par vite.config.js (Node), pas par le navigateur.
 */
import { site, isPlaceholder, fullAddress } from './site.js'
import { services, communes, siteKeywords } from '../data/content.js'

const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

export const homeTitle = `Plombier ${site.zone.name} 24h/24 — Urgence Fuite, Chauffe-eau, WC | ${site.brand}`
export const homeDescription = `Plombier d’urgence dans le ${site.zone.label}, ${site.hours} : fuite d’eau, chauffe-eau, WC bouché, salle de bain. ${site.promise}. Appel direct à l’artisan.`

export const routes = [
  { path: '/', priority: '1.0', changefreq: 'weekly' },
  { path: '/services', priority: '0.8', changefreq: 'monthly' },
  ...services.map((s) => ({ path: `/services/${s.slug}`, priority: '0.8', changefreq: 'monthly' })),
  { path: '/zones', priority: '0.7', changefreq: 'monthly' },
  { path: '/contact', priority: '0.7', changefreq: 'yearly' },
  { path: '/mentions-legales', priority: '0.2', changefreq: 'yearly' },
  { path: '/politique-de-confidentialite', priority: '0.2', changefreq: 'yearly' },
  { path: '/conditions-utilisation', priority: '0.2', changefreq: 'yearly' },
]

export function buildJsonLd() {
  const a = site.address
  const data = {
    '@context': 'https://schema.org',
    '@type': 'Plumber',
    '@id': `${site.url}/#entreprise`,
    name: site.brand,
    url: site.url,
    email: site.email,
    image: `${site.url}/og-image.jpg`,
    logo: `${site.url}/favicon.svg`,
    description: homeDescription,
    slogan: site.promise,
    openingHoursSpecification: [{
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
      opens: '00:00',
      closes: '23:59',
    }],
    areaServed: [
      { '@type': 'AdministrativeArea', name: site.zone.label },
      ...communes.map((c) => ({ '@type': 'City', name: c })),
    ],
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'Services de plomberie',
      itemListElement: services.map((s) => ({
        '@type': 'Offer',
        itemOffered: { '@type': 'Service', name: s.title, url: `${site.url}/services/${s.slug}` },
      })),
    },
  }
  if (site.phone.e164) data.telephone = site.phone.e164
  if (!isPlaceholder(site.legalName)) data.legalName = site.legalName
  if (!isPlaceholder(a.street)) {
    data.address = {
      '@type': 'PostalAddress',
      streetAddress: a.street,
      postalCode: a.postalCode,
      addressLocality: a.city,
      addressRegion: a.region,
      addressCountry: a.country,
    }
  }
  if (site.geo.lat != null && site.geo.lng != null) {
    data.geo = { '@type': 'GeoCoordinates', latitude: site.geo.lat, longitude: site.geo.lng }
  }
  if (site.paymentMethods.length) data.paymentAccepted = site.paymentMethods.join(', ')
  if (site.googleBusinessUrl) data.sameAs = [site.googleBusinessUrl]
  return JSON.stringify(data, null, 2).replace(/</g, '\\u003c')
}

export function buildHead() {
  const placename = isPlaceholder(site.address.city) ? site.zone.name : site.address.city
  const ogAlt = `${site.brand} — plombier d’urgence 24h/24 dans le ${site.zone.label}`
  const lines = [
    `<title>${esc(homeTitle)}</title>`,
    `<meta name="description" content="${esc(homeDescription)}" />`,
    `<link rel="canonical" href="${site.url}/" />`,
    `<meta name="robots" content="index, follow" />`,
    `<meta name="keywords" content="${esc(siteKeywords.join(', '))}" />`,
    `<meta name="theme-color" content="#1B1D21" />`,
    `<meta name="author" content="${esc(site.brand)}" />`,
    '',
    `<!-- Géolocalisation : une seule zone, identique partout -->`,
    `<meta name="geo.region" content="${site.address.regionCode}" />`,
    `<meta name="geo.placename" content="${esc(placename)}" />`,
  ]
  if (site.geo.lat != null && site.geo.lng != null) {
    lines.push(`<meta name="geo.position" content="${site.geo.lat};${site.geo.lng}" />`)
    lines.push(`<meta name="ICBM" content="${site.geo.lat}, ${site.geo.lng}" />`)
  }
  lines.push(
    '',
    `<!-- Open Graph -->`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:locale" content="fr_FR" />`,
    `<meta property="og:site_name" content="${esc(site.brand)}" />`,
    `<meta property="og:title" content="${esc(homeTitle)}" />`,
    `<meta property="og:description" content="${esc(homeDescription)}" />`,
    `<meta property="og:url" content="${site.url}/" />`,
    `<meta property="og:image" content="${site.url}/og-image.jpg" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="${esc(ogAlt)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    '',
    `<!-- Polices hébergées sur le serveur (pas de Google Fonts, RGPD) -->`,
    `<link rel="preload" href="/fonts/barlow-condensed-800.woff2" as="font" type="font/woff2" crossorigin />`,
    `<link rel="preload" href="/fonts/inter-400.woff2" as="font" type="font/woff2" crossorigin />`,
    '',
    `<!-- Données structurées Schema.org -->`,
    `<script type="application/ld+json">\n${buildJsonLd()}\n</script>`,
  )
  if (site.googleAdsId) {
    const id = esc(site.googleAdsId)
    lines.push(
      '',
      `<!-- Google Ads (ID dans site.js) -->`,
      `<script async src="https://www.googletagmanager.com/gtag/js?id=${id}"></script>`,
      `<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${id}');</script>`,
    )
  }
  return lines.map((l) => (l ? `    ${l}` : '')).join('\n')
}

export function buildNoscript() {
  return `<noscript><p style="padding:2rem;font-family:sans-serif">${esc(site.brand)} — plombier ${esc(site.hours)} dans le ${esc(site.zone.label)}. Téléphone : ${esc(site.phone.display)} — ${esc(site.email)}</p></noscript>`
}

export function buildSitemap(lastmod = new Date().toISOString().slice(0, 10)) {
  const urls = routes
    .map((r) => `  <url>\n    <loc>${site.url}${r.path}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>${r.changefreq}</changefreq>\n    <priority>${r.priority}</priority>\n  </url>`)
    .join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
}

export function buildRobots() {
  return `User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /espace\n\nSitemap: ${site.url}/sitemap.xml\n`
}

export { fullAddress }
