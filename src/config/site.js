/**
 * ============================================================
 *  MOI PLOMBIER — FICHIER DE CONFIGURATION UNIQUE
 * ============================================================
 *  Toutes les informations de l'entreprise sont ici, et nulle
 *  part ailleurs. index.html (meta, Open Graph, geo, Schema.org),
 *  sitemap.xml et robots.txt sont générés à partir de ce fichier
 *  au moment du build (voir vite.config.js + src/config/head.js).
 *
 *  Toute valeur qui commence par « [ » est un marqueur à remplacer.
 *  En développement, la console liste les champs encore vides.
 * ============================================================
 */

export const site = {
  // --- Marque -------------------------------------------------
  brand: 'MOI PLOMBIER',
  brandParts: ['MOI', 'PLOMBIER'], // « MOI » sur pastille jaune dans le logo
  domain: 'www.moi-plombier.fr',
  url: 'https://www.moi-plombier.fr',
  tagline: 'Plombier d’intervention rapide 24h/24',
  promise: 'Prix annoncé avant travaux',

  // --- Entreprise ---------------------------------------------
  legalName: '[À FOURNIR : raison sociale]',
  legalForm: '[À FOURNIR : forme juridique, ex. EI / SASU]',
  owner: {
    firstName: 'Christophe',
    lastName: '[NOM]',
  },
  siren: '[À FOURNIR]',
  siret: '[À FOURNIR]',
  vat: '[À FOURNIR]', // n° de TVA intracommunautaire, ou « TVA non applicable, art. 293 B du CGI »
  rcsOrRm: '[À FOURNIR : RCS ou Répertoire des Métiers + ville]',
  ape: '[À FOURNIR : code APE, ex. 4322A — Travaux d’installation d’eau et de gaz en tous locaux]',
  activity: 'Travaux d’installation, d’entretien et de dépannage en plomberie, chauffage, sanitaires et équipements liés.',
  // Obligatoire pour un artisan qui travaille pour des particuliers (art. L612-1 Code de la consommation)
  mediator: {
    name: '[À FOURNIR : médiateur de la consommation]',
    url: '[À FOURNIR]',
  },
  insurance: {
    company: '[À FOURNIR : assureur décennale]',
    policyNumber: '[À FOURNIR]',
    coverage: '[À FOURNIR : zone géographique couverte]',
  },

  // --- Contact ------------------------------------------------
  phone: {
    display: '[À FOURNIR]', // ex. « 06 00 00 00 00 »
    e164: '',               // ex. « +33600000000 » (sert aux liens tel: et au Schema.org)
  },
  whatsapp: {
    number: '',             // format international sans « + » ni espaces, ex. « 33600000000 »
    message: 'Bonjour, j’ai besoin d’un plombier. Voici mon problème : ',
  },
  email: 'contact@moi-plombier.fr',

  // --- Localisation (UNE seule zone, UNE seule adresse) --------
  // Ces valeurs alimentent geo.*, Schema.org, Open Graph ET les textes.
  address: {
    street: '[À FOURNIR]',
    postalCode: '[À FOURNIR]',
    city: '[À FOURNIR]',
    region: 'Île-de-France',
    regionCode: 'FR-95', // code ISO 3166-2 du département (geo.region)
    country: 'FR',
  },
  geo: {
    lat: null, // ex. 49.0364 — coordonnées de l'adresse ci-dessus
    lng: null, // ex. 2.0761
  },
  zone: {
    name: 'Val d’Oise',
    code: '95',
    label: 'Val d’Oise (95)',
    // Couverture affichée sur la page Zones (sans liste de communes)
    coverage: 'Île-de-France, dont le Val d’Oise',
    region: 'Île-de-France',
  },

  // --- Activité -----------------------------------------------
  hours: '24h/24 — 7j/7',
  // null = « indiqué au téléphone selon votre commune ». Sinon ex. « 30 à 60 min ».
  interventionDelay: null,
  paymentMethods: [], // ex. ['Carte bancaire', 'Espèces', 'Virement', 'Chèque']

  // --- Avis & Google -----------------------------------------
  // Ne JAMAIS inventer d'avis. Tant que ces champs sont vides, la
  // section « Avis » affiche seulement un message neutre.
  googleBusinessUrl: '', // lien vers la fiche Google Business
  googleReviewsUrl: '',  // lien « laisser / voir les avis »
  reviews: [],           // vrais avis recopiés : { author, rating, date, text }

  // --- Publicité ----------------------------------------------
  googleAdsId: '', // ex. 'AW-XXXXXXXXX' — vide = aucun script chargé

  // --- Données personnelles ----------------------------------
  dataRetention: '3 ans à compter du dernier contact',
  publicationDirector: null, // null = l'entrepreneur

  // --- Prestataires ------------------------------------------
  hosting: {
    name: 'o2switch',
    address: 'Chemin des Pardiaux, 63000 Clermont-Ferrand',
    phone: '04 44 44 60 40',
    url: 'https://www.o2switch.fr',
  },
  developer: {
    name: 'j3ds',
    company: 'J3DS Digital Solutions',
    url: 'https://www.j3ds.fr',
    email: 'damourdimitri@hotmail.com',
  },

  lastLegalUpdate: '04/12/2026',
}

// ------------------------------------------------------------
//  Aides (pas de valeurs ici, seulement des calculs)
// ------------------------------------------------------------

export const isPlaceholder = (v) =>
  v == null || v === '' || (typeof v === 'string' && v.trim().startsWith('['))

export const ownerName = () => `${site.owner.firstName} ${site.owner.lastName}`.trim()

export const telHref = () => (site.phone.e164 ? `tel:${site.phone.e164}` : '/contact')

export const waHref = (extra = '') =>
  site.whatsapp.number
    ? `https://wa.me/${site.whatsapp.number}?text=${encodeURIComponent(site.whatsapp.message + extra)}`
    : '/contact'

export const mailHref = (subject = 'Demande de devis') =>
  `mailto:${site.email}?subject=${encodeURIComponent(subject)}`

export const fullAddress = () => {
  const a = site.address
  return `${a.street}, ${a.postalCode} ${a.city}`
}

export const delayText = () =>
  site.interventionDelay
    ? `Délai d’intervention : ${site.interventionDelay}`
    : 'Délai d’intervention indiqué au téléphone selon votre commune'

/** Liste des champs encore à remplir (affichée en console en dev). */
export function missingFields() {
  const out = []
  const walk = (obj, prefix) => {
    for (const [k, v] of Object.entries(obj)) {
      const key = prefix ? `${prefix}.${k}` : k
      if (v && typeof v === 'object' && !Array.isArray(v)) walk(v, key)
      else if (typeof v === 'string' && v.trim().startsWith('[')) out.push(key)
    }
  }
  walk(site, '')
  if (!site.phone.e164) out.push('phone.e164')
  if (!site.whatsapp.number) out.push('whatsapp.number')
  if (site.geo.lat == null || site.geo.lng == null) out.push('geo.lat / geo.lng')
  return out
}
