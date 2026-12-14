/**
 * Codes de vérification aléatoires XXXX-XXXX-XXXX-XXXX (ex. XE53-K2eE-X5xc-Cbe8).
 * Majuscules, minuscules et chiffres, sans les caractères qui se confondent
 * (0/O/o, 1/I/l/L, i) : 52 symboles × 16 caractères ≈ 91 bits d'aléa.
 * Le code est SENSIBLE À LA CASSE.
 *
 * Fichier partagé : site (saisie) + serveur (génération, vérification)
 * via scripts/sync-shared.mjs. Utilise crypto.getRandomValues (navigateur et Node 19+).
 */
export const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789'
export const CODE_LENGTH = 16

/** Entier aléatoire uniforme dans [0, n), pour 1 ≤ n ≤ 2³² — tirage par rejet, sans biais. */
export function randomInt(n) {
  if (!Number.isInteger(n) || n < 1 || n > 2 ** 32) throw new RangeError(`randomInt : n invalide (${n})`)
  const range = 2 ** 32
  const limit = range - (range % n)
  const buf = new Uint32Array(1)
  for (;;) {
    globalThis.crypto.getRandomValues(buf)
    if (buf[0] < limit) return buf[0] % n
  }
}

export function generateCode() {
  let raw = ''
  for (let i = 0; i < CODE_LENGTH; i++) raw += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]
  return raw.match(/.{4}/g).join('-')
}

/** Mise en forme pendant la saisie : garde la casse, retire espaces et symboles, ajoute les tirets. */
export function formatCode(input) {
  const raw = String(input ?? '').replace(/[^A-Za-z0-9]/g, '').slice(0, CODE_LENGTH)
  return raw.match(/.{1,4}/g)?.join('-') ?? ''
}

/** Code complet et bien formé, ou null. */
export function normalizeCode(input) {
  const f = formatCode(input)
  return f.replace(/-/g, '').length === CODE_LENGTH ? f : null
}
