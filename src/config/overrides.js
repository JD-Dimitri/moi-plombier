/**
 * Contenus modifiables par le SUPER_ADMIN depuis l'espace (sans toucher au code).
 *
 * Fichier partagé : utilisé par le front (src/) ET copié pour le serveur
 * (server/shared/, via scripts/sync-shared.mjs). Les mêmes règles de
 * validation s'appliquent donc des deux côtés.
 *
 * Seuls les champs listés dans FIELDS peuvent être modifiés. La structure du
 * site (pages, URL, marque, zone principale) reste dans le code (GitHub).
 */
import { site } from './site.js'
import { communes, faq } from '../data/content.js'

const TEXT = /^[^\u0000-\u001F\u007F<>]*$/ // pas de caractères de contrôle ni de balises

export const GROUPS = ['Contact', 'Entreprise', 'Adresse', 'Activité', 'Avis & publicité']

/** path = chemin dans `site`. type : text | tel | email | url | number | list */
export const FIELDS = [
  { group: 'Contact', path: 'phone.display', label: 'Téléphone affiché', type: 'text', max: 20, placeholder: '06 00 00 00 00' },
  { group: 'Contact', path: 'phone.e164', label: 'Téléphone (format international, liens d’appel)', type: 'tel', pattern: /^\+33[1-9]\d{8}$/, hint: 'Ex. +33600000000' },
  { group: 'Contact', path: 'whatsapp.number', label: 'WhatsApp (international, sans +)', type: 'text', pattern: /^33[1-9]\d{8}$/, hint: 'Ex. 33600000000' },
  { group: 'Contact', path: 'email', label: 'Email affiché', type: 'email', max: 120 },

  { group: 'Entreprise', path: 'owner.lastName', label: 'Nom de l’entrepreneur', type: 'text', max: 60 },
  { group: 'Entreprise', path: 'legalName', label: 'Raison sociale', type: 'text', max: 120 },
  { group: 'Entreprise', path: 'legalForm', label: 'Forme juridique', type: 'text', max: 60 },
  { group: 'Entreprise', path: 'siren', label: 'SIREN', type: 'text', pattern: /^\d{3} ?\d{3} ?\d{3}$/ },
  { group: 'Entreprise', path: 'siret', label: 'SIRET', type: 'text', pattern: /^\d{3} ?\d{3} ?\d{3} ?\d{5}$/ },
  { group: 'Entreprise', path: 'vat', label: 'TVA intracommunautaire (ou mention 293 B)', type: 'text', max: 120 },
  { group: 'Entreprise', path: 'rcsOrRm', label: 'RCS / Répertoire des Métiers', type: 'text', max: 120 },
  { group: 'Entreprise', path: 'insurance.company', label: 'Assureur décennale', type: 'text', max: 120 },
  { group: 'Entreprise', path: 'insurance.policyNumber', label: 'N° de contrat décennale', type: 'text', max: 60 },
  { group: 'Entreprise', path: 'insurance.coverage', label: 'Couverture géographique', type: 'text', max: 120 },
  { group: 'Entreprise', path: 'mediator.name', label: 'Médiateur de la consommation', type: 'text', max: 160 },
  { group: 'Entreprise', path: 'mediator.url', label: 'Site du médiateur', type: 'url' },

  { group: 'Adresse', path: 'address.street', label: 'Rue', type: 'text', max: 160 },
  { group: 'Adresse', path: 'address.postalCode', label: 'Code postal', type: 'text', pattern: /^\d{5}$/ },
  { group: 'Adresse', path: 'address.city', label: 'Ville', type: 'text', max: 80 },
  { group: 'Adresse', path: 'geo.lat', label: 'Latitude', type: 'number', min: 41, max: 51.5, hint: 'Ex. 49.0364' },
  { group: 'Adresse', path: 'geo.lng', label: 'Longitude', type: 'number', min: -5.5, max: 9.6, hint: 'Ex. 2.0761' },

  { group: 'Activité', path: 'interventionDelay', label: 'Délai d’intervention annoncé (vide = « indiqué au téléphone »)', type: 'text', max: 40, hint: 'Ex. 30 à 60 min' },
  { group: 'Activité', path: 'paymentMethods', label: 'Moyens de paiement (un par ligne)', type: 'list', maxItems: 8, max: 40 },
  { group: 'Activité', path: 'communes', label: 'Communes desservies (une par ligne)', type: 'list', maxItems: 80, max: 60 },

  { group: 'Avis & publicité', path: 'googleBusinessUrl', label: 'Lien fiche Google Business', type: 'url' },
  { group: 'Avis & publicité', path: 'googleReviewsUrl', label: 'Lien « avis Google »', type: 'url' },
  { group: 'Avis & publicité', path: 'googleAdsId', label: 'ID Google Ads', type: 'text', pattern: /^AW-\d{6,12}$/, hint: 'Ex. AW-123456789' },
]

// FAQ éditable : liste de { q, a }
export const FAQ_LIMITS = { maxItems: 15, q: 160, a: 800 }

const getPath = (obj, path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), obj)
const setPath = (obj, path, value) => {
  const keys = path.split('.')
  const last = keys.pop()
  const target = keys.reduce((o, k) => o[k], obj)
  target[last] = value
}

// Valeurs d'origine (code), pour pouvoir revenir en arrière en vidant un champ
const DEFAULTS = Object.fromEntries(
  FIELDS.map((f) => [f.path, f.path === 'communes' ? [...communes] : structuredClone(getPath(site, f.path))]),
)
const DEFAULT_FAQ = faq.map((f) => ({ q: f.q, get a() { return f.a } }))

/** Valeur actuelle d'un champ (pour pré-remplir le formulaire). */
export const currentValue = (path) => (path === 'communes' ? [...communes] : getPath(site, path))

/**
 * Valide un objet { 'phone.display': '...', ..., faq: [...] }.
 * Champ vide ou null → retour à la valeur d'origine (clé supprimée).
 */
export function validateOverrides(input) {
  const errors = {}
  const value = {}
  if (!input || typeof input !== 'object' || Array.isArray(input)) return { ok: false, errors: { _: 'Format invalide.' } }

  for (const key of Object.keys(input)) {
    if (key !== 'faq' && !FIELDS.some((f) => f.path === key)) errors[key] = 'Champ non modifiable.'
  }

  for (const f of FIELDS) {
    if (!(f.path in input)) continue
    let v = input[f.path]
    if (v === null || v === '' || (Array.isArray(v) && v.length === 0)) continue // retour à l'origine

    if (f.type === 'list') {
      if (!Array.isArray(v)) { errors[f.path] = 'Liste attendue.'; continue }
      v = v.map((x) => String(x).trim()).filter(Boolean)
      if (v.length > f.maxItems) { errors[f.path] = `${f.maxItems} éléments maximum.`; continue }
      const bad = v.find((x) => x.length > f.max || !TEXT.test(x))
      if (bad) { errors[f.path] = `Élément invalide : « ${bad.slice(0, 30)} ».`; continue }
      if (v.length) value[f.path] = v
      continue
    }

    if (f.type === 'number') {
      const n = Number(String(v).replace(',', '.'))
      if (!Number.isFinite(n) || n < f.min || n > f.max) { errors[f.path] = `Nombre entre ${f.min} et ${f.max}.`; continue }
      value[f.path] = n
      continue
    }

    v = String(v).trim()
    if (!TEXT.test(v)) { errors[f.path] = 'Caractères non autorisés.'; continue }
    if (v.length > (f.max ?? 200)) { errors[f.path] = `${f.max ?? 200} caractères maximum.`; continue }
    if (f.pattern && !f.pattern.test(v)) { errors[f.path] = `Format invalide.${f.hint ? ' ' + f.hint : ''}`; continue }
    if (f.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) { errors[f.path] = 'Email invalide.'; continue }
    if (f.type === 'url') {
      try { if (new URL(v).protocol !== 'https:') throw new Error() } catch { errors[f.path] = 'Lien https:// complet attendu.'; continue }
    }
    value[f.path] = v
  }

  if ('faq' in input && input.faq != null && !(Array.isArray(input.faq) && input.faq.length === 0)) {
    const list = input.faq
    if (!Array.isArray(list) || list.length > FAQ_LIMITS.maxItems) errors.faq = `${FAQ_LIMITS.maxItems} questions maximum.`
    else {
      const items = list.map((x) => ({ q: String(x?.q ?? '').trim(), a: String(x?.a ?? '').trim() })).filter((x) => x.q || x.a)
      const bad = items.find((x) => !x.q || !x.a || x.q.length > FAQ_LIMITS.q || x.a.length > FAQ_LIMITS.a || !TEXT.test(x.q) || !TEXT.test(x.a))
      if (bad) errors.faq = 'Chaque question a besoin d’une réponse (questions : 160 car. max, réponses : 800).'
      else if (items.length) value.faq = items
    }
  }

  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, value }
}

/** Applique des contenus (déjà validés) à `site`, `communes` et `faq`. Idempotent. */
export function applyOverrides(o = {}) {
  for (const f of FIELDS) {
    const v = f.path in o ? o[f.path] : DEFAULTS[f.path]
    if (f.path === 'communes') communes.splice(0, communes.length, ...v)
    else setPath(site, f.path, structuredClone(v))
  }
  faq.splice(0, faq.length, ...(o.faq ?? DEFAULT_FAQ))
}

/** Lit les contenus injectés dans index.html par le serveur (pas de requête réseau). */
export function readInlineOverrides() {
  try {
    const el = typeof document !== 'undefined' && document.getElementById('site-overrides')
    return el ? JSON.parse(el.textContent || '{}') : null
  } catch { return null }
}
