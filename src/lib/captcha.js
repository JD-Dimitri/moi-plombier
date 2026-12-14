/**
 * CAPTCHA visuel « Êtes-vous un humain ? » — sans service externe (RGPD).
 *
 * Une image 300×300 découpée en 9 cases contient des formes tournées, agrandies,
 * colorées et légèrement déformées au hasard, sur un fond brouillé. Il faut
 * sélectionner les TROIS formes du type demandé (ex. « les trois clés »).
 *
 * Fichier partagé (site + serveur). Ce module ne fait que DESSINER le défi :
 * le serveur garde la réponse (signée, à usage unique, 5 min) — server/auth.js.
 *
 * Limite honnête : un CAPTCHA ralentit les robots, il ne les arrête pas tous.
 * La vraie protection reste la double authentification, la limite d'essais et
 * le blocage temporaire du compte.
 */
import { randomInt } from './codes.js'

// Formes dessinées dans un carré 24×24, uniquement avec M L H C Z (pas d'arc :
// on peut ainsi déformer chaque coordonnée sans casser le dessin).
const SHAPES = {
  cle: { plural: 'clés', d: 'M7 2 L10 2 L10 6 L14 6 L14 2 L17 2 C18 4 19 6 17 9 L14.5 11 L14.5 21 C14.5 22.5 9.5 22.5 9.5 21 L9.5 11 L7 9 C5 6 6 4 7 2 Z' },
  goutte: { plural: 'gouttes', d: 'M12 2 C12 2 5 10 5 15 C5 19 8 22 12 22 C16 22 19 19 19 15 C19 10 12 2 12 2 Z' },
  maison: { plural: 'maisons', d: 'M3 11 L12 3 L21 11 L19 11 L19 21 L14 21 L14 15 L10 15 L10 21 L5 21 L5 11 Z' },
  etoile: { plural: 'étoiles', d: 'M12 2 L14.9 8.6 L22 9.2 L16.6 13.9 L18.2 21 L12 17.3 L5.8 21 L7.4 13.9 L2 9.2 L9.1 8.6 Z' },
  eclair: { plural: 'éclairs', d: 'M13 2 L4 14 L11 14 L10 22 L20 9 L13 9 Z' },
  coeur: { plural: 'cœurs', d: 'M12 21 C5 15 2 11.5 2 8 C2 5 4.5 3 7 3 C9 3 11 4.5 12 6 C13 4.5 15 3 17 3 C19.5 3 22 5 22 8 C22 11.5 19 15 12 21 Z' },
}
export const SHAPE_TYPES = Object.keys(SHAPES)
export const CAPTCHA_SIZE = 300
export const CAPTCHA_GRID = 3
export const CAPTCHA_TARGETS = 3

const rnd = (min, max) => min + (randomInt(10000) / 10000) * (max - min)
const pick = (list) => list[randomInt(list.length)]
const shuffle = (list) => {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) { const j = randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]] }
  return a
}
const jitter = (d, amount) => d.replace(/-?\d+(\.\d+)?/g, (n) => (Number(n) + rnd(-amount, amount)).toFixed(2))
const hsl = (h, s, l) => `hsl(${Math.round(h)},${Math.round(s)}%,${Math.round(l)}%)`

/**
 * Nouveau défi. Renvoie { svg, prompt, target, answer } — `answer` = indices
 * des cases (0 à 8, de gauche à droite puis de haut en bas) à sélectionner.
 */
export function generateCaptcha() {
  const target = pick(SHAPE_TYPES)
  const others = SHAPE_TYPES.filter((t) => t !== target)
  const cells = CAPTCHA_GRID * CAPTCHA_GRID
  const answer = shuffle([...Array(cells).keys()]).slice(0, CAPTCHA_TARGETS).sort((a, b) => a - b)
  const tile = CAPTCHA_SIZE / CAPTCHA_GRID
  const hue = rnd(0, 360)

  const parts = []
  // Fond : dégradé, quadrillage décalé et traits parasites
  parts.push(`<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${hsl(hue, 45, 42)}"/><stop offset="1" stop-color="${hsl(hue + rnd(40, 120), 50, 55)}"/></linearGradient></defs>`)
  parts.push(`<rect width="${CAPTCHA_SIZE}" height="${CAPTCHA_SIZE}" fill="url(#g)"/>`)
  for (let i = 0; i < 14; i++) {
    const s = rnd(18, 60); const x = rnd(-20, CAPTCHA_SIZE); const y = rnd(-20, CAPTCHA_SIZE)
    parts.push(`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${s.toFixed(1)}" height="${s.toFixed(1)}" fill="none" stroke="${hsl(hue + rnd(-30, 30), 40, rnd(55, 80))}" stroke-opacity="${rnd(0.15, 0.4).toFixed(2)}" stroke-width="${rnd(1, 3).toFixed(1)}" transform="rotate(${rnd(0, 90).toFixed(0)} ${x.toFixed(0)} ${y.toFixed(0)})"/>`)
  }

  // Formes : 3 du type demandé, les autres d'au moins 2 types différents
  const decoys = shuffle(others)
  for (let i = 0; i < cells; i++) {
    const type = answer.includes(i) ? target : decoys[randomInt(Math.min(4, decoys.length))]
    const cx = (i % CAPTCHA_GRID) * tile + tile / 2 + rnd(-12, 12)
    const cy = Math.floor(i / CAPTCHA_GRID) * tile + tile / 2 + rnd(-12, 12)
    const scale = rnd(2.4, 3.3)
    const rot = rnd(0, 360)
    const d = jitter(SHAPES[type].d, 0.45)
    const light = rnd(78, 94)
    const tr = `translate(${cx.toFixed(1)} ${cy.toFixed(1)}) rotate(${rot.toFixed(0)}) scale(${scale.toFixed(2)}) translate(-12 -12)`
    parts.push(`<g transform="${tr}"><path d="${d}" fill="#000" fill-opacity=".35" transform="translate(1.1 1.3)"/><path d="${d}" fill="${hsl(hue + rnd(-20, 20), 10, light)}" stroke="${hsl(hue, 15, light - 30)}" stroke-width="${rnd(0.5, 1).toFixed(2)}" stroke-linejoin="round"/></g>`)
  }
  // Traits parasites par-dessus les formes
  for (let i = 0; i < 6; i++) {
    parts.push(`<path d="M${rnd(0, 300).toFixed(0)} ${rnd(0, 300).toFixed(0)} C${rnd(0, 300).toFixed(0)} ${rnd(0, 300).toFixed(0)} ${rnd(0, 300).toFixed(0)} ${rnd(0, 300).toFixed(0)} ${rnd(0, 300).toFixed(0)} ${rnd(0, 300).toFixed(0)}" fill="none" stroke="${hsl(hue + 180, 30, 85)}" stroke-opacity=".35" stroke-width="${rnd(1, 2.5).toFixed(1)}"/>`)
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${CAPTCHA_SIZE} ${CAPTCHA_SIZE}" width="${CAPTCHA_SIZE}" height="${CAPTCHA_SIZE}">${parts.join('')}</svg>`
  return { svg, prompt: `Sélectionnez les TROIS ${SHAPES[target].plural}`, target, answer }
}

/** Réponse attendue : exactement les bons indices, dans n'importe quel ordre. */
export function sameAnswer(expected, given) {
  if (!Array.isArray(given) || given.length !== expected.length) return false
  const g = [...new Set(given.map(Number))].sort((a, b) => a - b)
  return g.length === expected.length && g.every((v, i) => v === expected[i])
}
