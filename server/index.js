/**
 * MOI PLOMBIER — API du formulaire de contact
 * Express + SQLite (better-sqlite3) + email (nodemailer, SMTP o2switch)
 *
 * À déployer HORS de public_html (ex. ~/moi-plombier-api) et à lancer
 * via « Setup Node.js App » de cPanel. Voir README.md.
 */
import express from 'express'
import Database from 'better-sqlite3'
import nodemailer from 'nodemailer'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createAuthService, mountAuthRoutes } from './auth.js'
import { createAdminService, mountAdminRoutes } from './admin.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// ------------------------------------------------------------
// 1. Variables d'environnement (.env à côté de ce fichier)
// ------------------------------------------------------------
function loadEnv(file) {
  if (!fs.existsSync(file)) return
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
    if (!m || line.trim().startsWith('#')) continue
    const value = m[2].replace(/^(['"])(.*)\1$/, '$2')
    if (process.env[m[1]] === undefined) process.env[m[1]] = value
  }
}
loadEnv(path.join(__dirname, '.env'))

const env = {
  PORT: Number(process.env.PORT) || 3001,
  SMTP_HOST: process.env.SMTP_HOST || '',
  SMTP_PORT: Number(process.env.SMTP_PORT) || 465,
  SMTP_USER: process.env.SMTP_USER || '',
  SMTP_PASS: process.env.SMTP_PASS || '',
  MAIL_FROM: process.env.MAIL_FROM || process.env.SMTP_USER || '',
  MAIL_TO: process.env.MAIL_TO || '',
  RETENTION_DAYS: Number(process.env.RETENTION_DAYS) || 1095, // 3 ans
  RATE_LIMIT_MAX: Number(process.env.RATE_LIMIT_MAX) || 5,
  RATE_LIMIT_WINDOW_MIN: Number(process.env.RATE_LIMIT_WINDOW_MIN) || 15,
  ADMIN_EMAIL: process.env.ADMIN_EMAIL || '',          // compte ARTISAN (Christophe)
  SUPER_ADMIN_EMAIL: process.env.SUPER_ADMIN_EMAIL || '', // compte SUPER_ADMIN (développeur)
  INDEX_HTML_PATH: process.env.INDEX_HTML_PATH || '',  // ex. /home/xxx/public_html/index.html
  SITE_ORIGIN: process.env.SITE_ORIGIN || 'https://www.moi-plombier.fr',
  COOKIE_SECURE: process.env.COOKIE_SECURE !== 'false', // false seulement en local (http)
  // Double authentification par SMS (facultatif) : fournisseur Brevo
  SMS_PROVIDER: process.env.SMS_PROVIDER || '',          // 'brevo' | 'console' (dév.) | vide = pas de SMS
  BREVO_API_KEY: process.env.BREVO_API_KEY || '',
  SMS_SENDER: (process.env.SMS_SENDER || 'MOIPLOMBIER').slice(0, 11), // 11 caractères max
  CAPTCHA_SECRET: process.env.CAPTCHA_SECRET || '',      // clé de signature des CAPTCHA (sinon aléatoire au démarrage)
  DEV_PRINT_CODES: process.env.DEV_PRINT_CODES === 'true', // DÉV. SEULEMENT : codes affichés dans la console si pas de SMTP
}

// ------------------------------------------------------------
// 2. Base SQLite : server/data/moi-plombier.db (créée au démarrage)
// ------------------------------------------------------------
const dataDir = path.join(__dirname, 'data')
fs.mkdirSync(dataDir, { recursive: true })
const db = new Database(path.join(dataDir, 'moi-plombier.db'))
db.pragma('journal_mode = WAL')
db.pragma('foreign_keys = ON')
db.exec(`
  CREATE TABLE IF NOT EXISTS demandes (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    created_at  TEXT    NOT NULL DEFAULT (datetime('now')),
    nom         TEXT    NOT NULL,
    telephone   TEXT    NOT NULL,
    email       TEXT,
    commune     TEXT,
    service     TEXT,
    message     TEXT    NOT NULL,
    consent     INTEGER NOT NULL DEFAULT 1,
    email_sent  INTEGER NOT NULL DEFAULT 0,
    email_error TEXT
  );
`)
const insertDemande = db.prepare(`
  INSERT INTO demandes (nom, telephone, email, commune, service, message, consent)
  VALUES (@nom, @telephone, @email, @commune, @service, @message, 1)
`)
const markEmail = db.prepare('UPDATE demandes SET email_sent = ?, email_error = ? WHERE id = ?')
const purgeOld = db.prepare(`DELETE FROM demandes WHERE created_at < datetime('now', ?)`)

function purge() {
  const { changes } = purgeOld.run(`-${env.RETENTION_DAYS} days`)
  if (changes) console.log(`[purge] ${changes} demande(s) de plus de ${env.RETENTION_DAYS} jours supprimée(s)`)
}
purge()
setInterval(purge, 24 * 60 * 60 * 1000).unref()

// ------------------------------------------------------------
// 3. Email
// ------------------------------------------------------------
const mailer = env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS
  ? nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    })
  : null
if (!mailer) console.warn('[mail] SMTP non configuré : les demandes seront enregistrées mais AUCUN email ne partira.')

const oneLine = (s) => String(s || '').replace(/[\r\n]+/g, ' ').trim()

async function sendNotification(d, id) {
  if (!mailer || !env.MAIL_TO) throw new Error('SMTP ou MAIL_TO non configuré')
  const text = [
    `Nouvelle demande n°${id} depuis www.moi-plombier.fr`,
    '',
    `Nom        : ${d.nom}`,
    `Téléphone  : ${d.telephone}`,
    `Email      : ${d.email || '—'}`,
    `Commune    : ${d.commune || '—'}`,
    `Service    : ${d.service || '—'}`,
    '',
    'Message :',
    d.message,
    '',
    `Reçue le ${new Date().toLocaleString('fr-FR', { timeZone: 'Europe/Paris' })}`,
  ].join('\n')
  await mailer.sendMail({
    from: `"Site MOI PLOMBIER" <${env.MAIL_FROM}>`,
    to: env.MAIL_TO,
    replyTo: d.email || undefined,
    subject: oneLine(`Nouvelle demande — ${d.service || 'Contact'} — ${d.nom}`).slice(0, 150),
    text,
  })
}

// ------------------------------------------------------------
// 4. Validation et anti-spam
// ------------------------------------------------------------
const PHONE_RE = /^(?:\+33\s?|0033\s?|0)[1-9](?:[\s.-]?\d{2}){4}$/
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const SERVICES = ['Plomberie urgence', 'Chauffage & chauffe-eau', 'Canalisation & débouchage', 'Salle de bain', 'Autre', '']

const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

function validate(body) {
  const d = {
    nom: str(body.nom, 60),
    prenom: str(body.prenom, 60),
    telephone: str(body.telephone, 20),
    email: str(body.email, 120),
    commune: str(body.commune, 80),
    service: str(body.service, 60),
    message: str(body.message, 2000),
  }
  const errors = {}
  if (d.nom.length < 2) errors.nom = 'Indiquez votre nom.'
  if (d.prenom.length < 2) errors.prenom = 'Indiquez votre prénom.'
  // Une seule colonne « nom » en base : on enregistre « Prénom Nom »
  d.nom = `${d.prenom} ${d.nom}`.trim().slice(0, 121)
  delete d.prenom
  if (!PHONE_RE.test(d.telephone)) errors.telephone = 'Numéro de téléphone invalide.'
  if (d.email && !EMAIL_RE.test(d.email)) errors.email = 'Adresse email invalide.'
  if (!SERVICES.includes(d.service)) d.service = 'Autre'
  if (d.message.length < 10) errors.message = 'Message trop court.'
  if (body.consent !== true) errors.consent = 'Consentement requis.'
  return { d, errors }
}

function isSpam(body) {
  if (typeof body.website === 'string' && body.website.trim() !== '') return true // honeypot rempli
  const elapsed = Number(body.elapsed)
  if (Number.isFinite(elapsed) && elapsed < 3000) return true // formulaire envoyé en moins de 3 s
  const links = (String(body.message || '').match(/https?:\/\//gi) || []).length
  return links > 2
}

/** Limite de requêtes en mémoire, par IP (aucune IP n'est enregistrée en base). */
const hits = new Map()
function rateLimit(req, res, next) {
  const now = Date.now()
  const windowMs = env.RATE_LIMIT_WINDOW_MIN * 60 * 1000
  const key = req.ip || 'inconnue'
  const list = (hits.get(key) || []).filter((t) => now - t < windowMs)
  if (list.length >= env.RATE_LIMIT_MAX) {
    res.set('Retry-After', String(Math.ceil(windowMs / 1000)))
    return res.status(429).json({ ok: false, error: 'Trop de demandes. Réessayez plus tard ou appelez-nous.' })
  }
  list.push(now)
  hits.set(key, list)
  next()
}
setInterval(() => {
  const limit = Date.now() - env.RATE_LIMIT_WINDOW_MIN * 60 * 1000
  for (const [k, list] of hits) if (!list.some((t) => t > limit)) hits.delete(k)
}, 10 * 60 * 1000).unref()

// ------------------------------------------------------------
// 5. Application Express
// ------------------------------------------------------------
const app = express()
app.disable('x-powered-by')
app.set('trust proxy', 1) // derrière le proxy Apache/Passenger d'o2switch
app.use(express.json({ limit: '20kb' }))

app.use((req, res, next) => {
  res.set({ 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store' })
  next()
})

// cPanel peut monter l'application sur /api : on accepte les deux formes d'URL.
app.get(['/api/health', '/health'], (req, res) => res.json({ ok: true, mail: Boolean(mailer && env.MAIL_TO) }))

app.post(['/api/contact', '/contact'], rateLimit, async (req, res) => {
  const body = req.body && typeof req.body === 'object' ? req.body : {}

  if (isSpam(body)) {
    // Réponse identique à un succès pour ne pas renseigner les robots
    return res.json({ ok: true })
  }

  const { d, errors } = validate(body)
  if (Object.keys(errors).length) return res.status(400).json({ ok: false, errors })

  let id
  try {
    id = insertDemande.run(d).lastInsertRowid
  } catch (err) {
    console.error('[db] échec enregistrement :', err.message)
    return res.status(500).json({ ok: false, error: 'Erreur serveur.' })
  }

  try {
    await sendNotification(d, id)
    markEmail.run(1, null, id)
  } catch (err) {
    // La demande est enregistrée : on répond quand même OK, mais on trace l'échec.
    markEmail.run(0, String(err.message).slice(0, 300), id)
    console.error(`[mail] demande ${id} enregistrée mais email NON envoyé :`, err.message)
  }

  res.json({ ok: true })
})

// Espace connecté : comptes (ARTISAN / SUPER_ADMIN), demandes, réponses, contenus
const sendMail = async ({ to, subject, text }) => {
  if (!mailer && env.DEV_PRINT_CODES && process.env.NODE_ENV !== 'production') {
    console.log(`\n[DÉV] email pour ${to} — ${subject}\n${text}\n`)
    return
  }
  if (!mailer) throw new Error('SMTP non configuré')
  // Les réponses du client arrivent dans la boîte de l'artisan
  await mailer.sendMail({ from: `"MOI PLOMBIER" <${env.MAIL_FROM}>`, replyTo: env.MAIL_TO || env.MAIL_FROM, to, subject, text })
}
// SMS (double authentification et mot de passe oublié) — Brevo, API transactionnelle.
// Sans STOP dans le texte : le SMS reste « transactionnel » (envoyé à toute heure).
function createSmsSender() {
  if (env.SMS_PROVIDER === 'brevo' && env.BREVO_API_KEY) {
    return async ({ to, text }) => {
      const res = await fetch('https://api.brevo.com/v3/transactionalSMS/send', {
        method: 'POST',
        headers: { 'api-key': env.BREVO_API_KEY, 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ sender: env.SMS_SENDER, recipient: to.replace(/^\+/, ''), content: text }),
        signal: AbortSignal.timeout(10000),
      })
      if (!res.ok) throw new Error(`Brevo SMS ${res.status} : ${(await res.text()).slice(0, 200)}`)
    }
  }
  if (env.SMS_PROVIDER === 'console' && process.env.NODE_ENV !== 'production') {
    return async ({ to, text }) => console.log(`\n[DÉV] SMS pour ${to} : ${text}\n`)
  }
  if (env.SMS_PROVIDER) console.warn(`[sms] SMS_PROVIDER=${env.SMS_PROVIDER} incomplet : SMS désactivés, codes envoyés par email.`)
  return null
}
const sendSms = createSmsSender()
const auth = createAuthService({ db, sendMail, sendSms, adminEmail: env.ADMIN_EMAIL, superAdminEmail: env.SUPER_ADMIN_EMAIL, captchaSecret: env.CAPTCHA_SECRET })
setInterval(() => auth.purge(), 60 * 60 * 1000).unref()
const gates = mountAuthRoutes(app, { auth, cookieSecure: env.COOKIE_SECURE, allowedOrigin: env.SITE_ORIGIN })
const admin = createAdminService({ db, sendMail, indexHtmlPath: env.INDEX_HTML_PATH })
mountAdminRoutes(app, { admin, auth, ...gates })
const sync = admin.syncIndexHtml()
if (!sync.updated) console.warn(`[contenus] index.html non synchronisé (${sync.reason}) : le site lira /api/site.`)
if (!env.ADMIN_EMAIL) console.warn('[auth] ADMIN_EMAIL vide : aucun compte ARTISAN.')
if (!env.SUPER_ADMIN_EMAIL) console.warn('[auth] SUPER_ADMIN_EMAIL vide : aucun compte SUPER_ADMIN.')

app.use((req, res) => res.status(404).json({ ok: false, error: 'Introuvable' }))
app.use((err, req, res, _next) => {
  if (err.type === 'entity.parse.failed' || err.type === 'entity.too.large') {
    return res.status(400).json({ ok: false, error: 'Requête invalide.' })
  }
  console.error(err)
  res.status(500).json({ ok: false, error: 'Erreur serveur.' })
})

app.listen(env.PORT, () => console.log(`[moi-plombier] API prête sur le port ${env.PORT}`))
