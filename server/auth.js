/**
 * MOI PLOMBIER — Espace artisan : comptes, sessions, mot de passe oublié.
 *
 * - Mots de passe : scrypt (module crypto de Node, aucune dépendance), sel aléatoire.
 * - Sessions : jeton aléatoire dans un cookie HttpOnly + Secure + SameSite=Strict ;
 *   seule l'empreinte SHA-256 du jeton est stockée en base.
 * - Mot de passe oublié : code alphanumérique XXXX-XXXX-XXXX-XXXX envoyé par email,
 *   valable 15 min, à usage unique, 5 essais max, stocké sous forme d'empreinte.
 * - Premier accès : le compte (ADMIN_EMAIL) existe sans mot de passe ; on le
 *   définit avec « Mot de passe oublié ».
 *
 * Le cœur (createAuthService) ne dépend pas d'Express : il est testable seul.
 */
import crypto from 'node:crypto'
import { generateCode, normalizeCode } from './shared/lib/codes.js'
import { generateCaptcha, sameAnswer } from './shared/lib/captcha.js'

export { normalizeCode }
export const generateResetCode = generateCode

// ------------------------------------------------------------
// Constantes
// ------------------------------------------------------------
export const PASSWORD_MIN = 10
const SESSION_HOURS = 12
const CODE_MINUTES = 15
const CODE_MAX_ATTEMPTS = 5
const LOGIN_MAX_FAILS = 5          // échecs avant blocage temporaire
const LOGIN_BLOCK_MINUTES = 15
const FORGOT_MAX_PER_HOUR = 3       // codes envoyés par compte et par heure
export const CAPTCHA_AFTER_FAILS = 3 // « Êtes-vous un humain ? » à partir du 3e échec
const CAPTCHA_MINUTES = 5
const TWOFA_MINUTES = 10             // validité du code de connexion
const TWOFA_MAX_ATTEMPTS = 5
const TWOFA_MAX_SENDS = 3            // envoi initial + 2 renvois
export const TWOFA_CHANNELS = ['email', 'sms', 'both']
const SCRYPT = { N: 16384, r: 8, p: 1, keylen: 64 }

const sha256 = (s) => crypto.createHash('sha256').update(String(s)).digest('hex')
const now = () => Date.now()

// ------------------------------------------------------------
// Mots de passe
// ------------------------------------------------------------
export function hashPassword(password) {
  const salt = crypto.randomBytes(16)
  const hash = crypto.scryptSync(password, salt, SCRYPT.keylen, { N: SCRYPT.N, r: SCRYPT.r, p: SCRYPT.p, maxmem: 64 * 1024 * 1024 })
  return `scrypt$${SCRYPT.N}$${SCRYPT.r}$${SCRYPT.p}$${salt.toString('base64')}$${hash.toString('base64')}`
}

export function verifyPassword(password, stored) {
  if (!stored || typeof password !== 'string') return false
  const [algo, N, r, p, saltB64, hashB64] = stored.split('$')
  if (algo !== 'scrypt') return false
  const expected = Buffer.from(hashB64, 'base64')
  const actual = crypto.scryptSync(password, Buffer.from(saltB64, 'base64'), expected.length, { N: +N, r: +r, p: +p, maxmem: 64 * 1024 * 1024 })
  return crypto.timingSafeEqual(actual, expected)
}

/** Règles : 10 caractères min., au moins une lettre et un chiffre, pas l'email. */
export function checkPasswordRules(password, email = '') {
  if (typeof password !== 'string' || password.length < PASSWORD_MIN) return `Au moins ${PASSWORD_MIN} caractères.`
  if (password.length > 200) return 'Mot de passe trop long.'
  if (!/[A-Za-zÀ-ÿ]/.test(password) || !/\d/.test(password)) return 'Au moins une lettre et un chiffre.'
  if (email && password.toLowerCase().includes(email.split('@')[0].toLowerCase())) return 'Ne doit pas contenir votre identifiant.'
  return null
}

// ------------------------------------------------------------
// Téléphone et masquage
// ------------------------------------------------------------
/** Numéro français → format international +33XXXXXXXXX, ou null. */
export function normalizePhone(input) {
  const raw = String(input || '').replace(/[\s.\-()]/g, '')
  if (/^0[1-9]\d{8}$/.test(raw)) return `+33${raw.slice(1)}`
  if (/^(\+33|0033)[1-9]\d{8}$/.test(raw)) return `+33${raw.slice(-9)}`
  return null
}
export const maskEmail = (e) => {
  const [local, domain] = String(e).split('@')
  return `${local.slice(0, 1)}${'•'.repeat(Math.max(2, local.length - 2))}${local.length > 1 ? local.slice(-1) : ''}@${domain}`
}
export const maskPhone = (p) => (p ? `•• •• •• ${p.slice(-4, -2)} ${p.slice(-2)}` : '')

// ------------------------------------------------------------
// Service (sans Express)
// ------------------------------------------------------------
export const ROLES = ['ARTISAN', 'SUPER_ADMIN']

export function createAuthService({ db, sendMail, sendSms = null, adminEmail, superAdminEmail, captchaSecret, siteName = 'MOI PLOMBIER', log = console }) {
  const CAPTCHA_KEY = captchaSecret || crypto.randomBytes(32).toString('hex')
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id             INTEGER PRIMARY KEY AUTOINCREMENT,
      email          TEXT NOT NULL UNIQUE COLLATE NOCASE,
      password_hash  TEXT,
      failed_logins  INTEGER NOT NULL DEFAULT 0,
      locked_until   INTEGER NOT NULL DEFAULT 0,
      created_at     INTEGER NOT NULL,
      password_changed_at INTEGER
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash  TEXT PRIMARY KEY,
      user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at  INTEGER NOT NULL,
      created_at  INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS reset_codes (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      code_hash   TEXT NOT NULL,
      expires_at  INTEGER NOT NULL,
      attempts    INTEGER NOT NULL DEFAULT 0,
      used        INTEGER NOT NULL DEFAULT 0,
      created_at  INTEGER NOT NULL
    );
  `)

  // Migration : rôles et activation des comptes
  const userCols = db.prepare('PRAGMA table_info(users)').all().map((c) => c.name)
  if (!userCols.includes('role')) db.exec("ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'ARTISAN'")
  if (!userCols.includes('active')) db.exec('ALTER TABLE users ADD COLUMN active INTEGER NOT NULL DEFAULT 1')
  if (!userCols.includes('phone')) db.exec('ALTER TABLE users ADD COLUMN phone TEXT')
  if (!userCols.includes('twofa_channel')) db.exec("ALTER TABLE users ADD COLUMN twofa_channel TEXT NOT NULL DEFAULT 'email'")
  // Double authentification : un défi par connexion (code envoyé par email et/ou SMS)
  db.exec(`
    CREATE TABLE IF NOT EXISTS login_challenges (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      token_hash  TEXT NOT NULL UNIQUE,
      user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      code_hash   TEXT NOT NULL,
      expires_at  INTEGER NOT NULL,
      attempts    INTEGER NOT NULL DEFAULT 0,
      sends       INTEGER NOT NULL DEFAULT 1,
      used        INTEGER NOT NULL DEFAULT 0,
      created_at  INTEGER NOT NULL
    );
  `)

  const q = {
    userByEmail: db.prepare('SELECT * FROM users WHERE email = ?'),
    userById: db.prepare('SELECT * FROM users WHERE id = ?'),
    insertUser: db.prepare('INSERT INTO users (email, created_at, role) VALUES (?, ?, ?)'),
    setRole: db.prepare('UPDATE users SET role = ? WHERE id = ?'),
    setActive: db.prepare('UPDATE users SET active = ? WHERE id = ?'),
    deleteUser: db.prepare('DELETE FROM users WHERE id = ?'),
    listUsers: db.prepare('SELECT id, email, role, active, created_at, password_changed_at, password_hash IS NOT NULL AS has_password, (SELECT COUNT(*) FROM sessions s WHERE s.user_id = users.id AND s.expires_at > ?) AS sessions FROM users ORDER BY role DESC, email'),
    countSuperAdmins: db.prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'SUPER_ADMIN' AND active = 1"),
    setPassword: db.prepare('UPDATE users SET password_hash = ?, password_changed_at = ?, failed_logins = 0, locked_until = 0 WHERE id = ?'),
    setFails: db.prepare('UPDATE users SET failed_logins = ?, locked_until = ? WHERE id = ?'),
    insertSession: db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)'),
    sessionByHash: db.prepare('SELECT * FROM sessions WHERE token_hash = ? AND expires_at > ?'),
    deleteSession: db.prepare('DELETE FROM sessions WHERE token_hash = ?'),
    deleteUserSessions: db.prepare('DELETE FROM sessions WHERE user_id = ?'),
    deleteOtherSessions: db.prepare('DELETE FROM sessions WHERE user_id = ? AND token_hash <> ?'),
    purgeSessions: db.prepare('DELETE FROM sessions WHERE expires_at <= ?'),
    insertCode: db.prepare('INSERT INTO reset_codes (user_id, code_hash, expires_at, created_at) VALUES (?, ?, ?, ?)'),
    countRecentCodes: db.prepare('SELECT COUNT(*) AS n FROM reset_codes WHERE user_id = ? AND created_at > ?'),
    activeCode: db.prepare('SELECT * FROM reset_codes WHERE user_id = ? AND used = 0 AND expires_at > ? ORDER BY id DESC LIMIT 1'),
    bumpAttempts: db.prepare('UPDATE reset_codes SET attempts = attempts + 1 WHERE id = ?'),
    useCode: db.prepare('UPDATE reset_codes SET used = 1 WHERE id = ?'),
    invalidateCodes: db.prepare('UPDATE reset_codes SET used = 1 WHERE user_id = ? AND used = 0'),
    purgeCodes: db.prepare('DELETE FROM reset_codes WHERE expires_at <= ?'),
    insertChallenge: db.prepare('INSERT INTO login_challenges (token_hash, user_id, code_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?)'),
    challengeByHash: db.prepare('SELECT * FROM login_challenges WHERE token_hash = ?'),
    bumpChallenge: db.prepare('UPDATE login_challenges SET attempts = attempts + 1 WHERE id = ?'),
    resendChallenge: db.prepare('UPDATE login_challenges SET code_hash = ?, expires_at = ?, sends = sends + 1, attempts = 0 WHERE id = ?'),
    useChallenge: db.prepare('UPDATE login_challenges SET used = 1 WHERE id = ?'),
    dropUserChallenges: db.prepare('UPDATE login_challenges SET used = 1 WHERE user_id = ? AND used = 0'),
    purgeChallenges: db.prepare('DELETE FROM login_challenges WHERE expires_at <= ?'),
    setTwoFactor: db.prepare('UPDATE users SET phone = ?, twofa_channel = ? WHERE id = ?'),
  }

  // Comptes créés au démarrage (sans mot de passe : à définir via « Mot de passe oublié »)
  //  - ADMIN_EMAIL       → ARTISAN     (Christophe : demandes + réponses)
  //  - SUPER_ADMIN_EMAIL → SUPER_ADMIN (développeur : + contenus + comptes)
  for (const [email, role] of [[adminEmail, 'ARTISAN'], [superAdminEmail, 'SUPER_ADMIN']]) {
    if (!email) continue
    const existing = q.userByEmail.get(email.trim())
    if (!existing) {
      q.insertUser.run(email.trim().toLowerCase(), now(), role)
      log.log(`[auth] compte ${role} ${email} créé — définir le mot de passe via « Mot de passe oublié ».`)
    } else if (role === 'SUPER_ADMIN' && existing.role !== 'SUPER_ADMIN') {
      q.setRole.run('SUPER_ADMIN', existing.id)
    }
  }

  const purge = () => { q.purgeSessions.run(now()); q.purgeCodes.run(now() - 24 * 3600e3); q.purgeChallenges.run(now() - 24 * 3600e3) }
  purge()

  function createSession(userId) {
    const token = crypto.randomBytes(32).toString('base64url')
    q.insertSession.run(sha256(token), userId, now() + SESSION_HOURS * 3600e3, now())
    return { token, maxAgeSec: SESSION_HOURS * 3600 }
  }

  const publicUser = (u) => ({
    email: u.email, role: u.role, passwordChangedAt: u.password_changed_at,
    phoneMasked: maskPhone(u.phone), twofaChannel: u.twofa_channel || 'email',
  })

  /**
   * Envoie un code par email et/ou SMS. Le SMS n'est utilisé que si le compte a
   * un numéro ET qu'un fournisseur SMS est configuré ; sinon repli sur l'email.
   * Renvoie la liste masquée des destinations (« c•••t@j3ds.fr », « •• •• •• 56 78 »).
   */
  async function deliverCode(u, channel, code, purpose) {
    const canSms = Boolean(u.phone && sendSms)
    const wantSms = (channel === 'sms' || channel === 'both') && canSms
    const wantMail = channel === 'email' || channel === 'both' || !wantSms
    const minutes = purpose === 'login' ? TWOFA_MINUTES : CODE_MINUTES
    const what = purpose === 'login' ? 'votre code de connexion' : 'votre code de réinitialisation du mot de passe'
    const sent = []
    const errors = []
    if (wantSms) {
      try {
        await sendSms({ to: u.phone, text: `${siteName} : ${what} est ${code} (valable ${minutes} min, usage unique). Ne le communiquez à personne.` })
        sent.push(maskPhone(u.phone))
      } catch (e) { errors.push(e); log.error('[auth] SMS non envoyé :', e.message) }
    }
    if (wantMail || (wantSms && !sent.length)) {
      try {
        await sendMail({
          to: u.email,
          subject: `${siteName} — ${what}`,
          text: [
            'Bonjour,', '',
            purpose === 'login' ? 'Voici votre code pour terminer la connexion à l’espace artisan :' : 'Voici votre code pour définir un nouveau mot de passe de l’espace artisan :',
            '', `    ${code}`, '',
            `Il est valable ${minutes} minutes et ne peut servir qu’une fois. Attention aux majuscules et minuscules.`,
            purpose === 'login'
              ? 'Si vous n’êtes pas à l’origine de cette connexion, changez votre mot de passe : quelqu’un le connaît.'
              : 'Si vous n’êtes pas à l’origine de cette demande, ignorez ce message : votre mot de passe actuel reste valable.',
          ].join('\n'),
        })
        sent.push(maskEmail(u.email))
      } catch (e) { errors.push(e); log.error('[auth] email non envoyé :', e.message) }
    }
    if (!sent.length) throw errors[0] || new Error('Aucun moyen d’envoi disponible')
    return sent
  }

  // --- CAPTCHA « Êtes-vous un humain ? » : réponse signée (HMAC), 5 min, usage unique ---
  const usedCaptchas = new Map() // nonce → expiration
  const ipFails = new Map()       // ip → { n, until } : échecs récents depuis cette adresse
  const hmac = (s) => crypto.createHmac('sha256', CAPTCHA_KEY).update(s).digest('base64url')
  const ipFailCount = (ip) => { const f = ip && ipFails.get(ip); return f && f.until > now() ? f.n : 0 }
  const addIpFail = (ip) => { if (ip) ipFails.set(ip, { n: ipFailCount(ip) + 1, until: now() + 60 * 60e3 }) }

  function createCaptcha() {
    const c = generateCaptcha()
    const nonce = crypto.randomBytes(16).toString('base64url')
    const payload = Buffer.from(JSON.stringify({ n: nonce, e: now() + CAPTCHA_MINUTES * 60e3, h: hmac(`${nonce}|${c.answer.join(',')}`) })).toString('base64url')
    return { token: `${payload}.${hmac(payload)}`, svg: c.svg, prompt: c.prompt, count: c.answer.length }
  }

  /** true si le CAPTCHA est résolu. Chaque jeton ne sert qu'une fois, réussi ou non. */
  function checkCaptcha(captcha) {
    try {
      const [payload, sig] = String(captcha?.token || '').split('.')
      if (!payload || !sig || !crypto.timingSafeEqual(Buffer.from(hmac(payload)), Buffer.from(sig))) return false
      const { n, e, h } = JSON.parse(Buffer.from(payload, 'base64url').toString())
      if (e < now() || usedCaptchas.has(n)) return false
      usedCaptchas.set(n, e)
      for (const [k, exp] of usedCaptchas) if (exp < now()) usedCaptchas.delete(k)
      const given = Array.isArray(captcha.answer) ? [...new Set(captcha.answer.map(Number))].sort((a, b) => a - b) : []
      return h === hmac(`${n}|${given.join(',')}`)
    } catch { return false }
  }

  return {
    purge,
    smsAvailable: Boolean(sendSms),

    createCaptcha,
    checkCaptcha,

    /**
     * Étape 1 de la connexion : email + mot de passe (+ CAPTCHA dès le 3e échec).
     * Si c'est bon, AUCUNE session n'est ouverte : un code est envoyé par email
     * et/ou SMS et on renvoie { ok, step: '2fa', challenge, sentTo }.
     * Erreurs : { ok:false, error, captchaRequired?, forgotSuggested? } — génériques.
     */
    async login(email, password, { ip = '', captcha = null } = {}) {
      const generic = 'Identifiant ou mot de passe incorrect.'
      const u = q.userByEmail.get(String(email || '').trim())
      const fails = Math.max(u ? u.failed_logins : 0, ipFailCount(ip))
      const needCaptcha = fails >= CAPTCHA_AFTER_FAILS

      if (u && u.locked_until > now()) {
        return { ok: false, captchaRequired: true, forgotSuggested: true, error: `Trop de tentatives. Réessayez dans ${Math.ceil((u.locked_until - now()) / 60000)} min ou réinitialisez votre mot de passe.` }
      }
      if (needCaptcha && !checkCaptcha(captcha)) {
        return { ok: false, captchaRequired: true, forgotSuggested: true, error: captcha ? 'Vérification « Êtes-vous un humain ? » incorrecte. Réessayez.' : 'Pour continuer, confirmez que vous êtes un humain.' }
      }
      if (!u) {
        verifyPassword('x', hashPassword('y')) // temps de réponse similaire
        addIpFail(ip)
        const n = ipFailCount(ip)
        return { ok: false, error: generic, captchaRequired: n >= CAPTCHA_AFTER_FAILS, forgotSuggested: n >= CAPTCHA_AFTER_FAILS }
      }
      if (!u.password_hash || !verifyPassword(String(password || ''), u.password_hash)) {
        const n = u.failed_logins + 1
        addIpFail(ip)
        if (n >= LOGIN_MAX_FAILS) {
          // Blocage 15 min ; le compteur reste à 3 → CAPTCHA toujours demandé ensuite
          q.setFails.run(CAPTCHA_AFTER_FAILS, now() + LOGIN_BLOCK_MINUTES * 60e3, u.id)
          return { ok: false, captchaRequired: true, forgotSuggested: true, error: `Trop de tentatives : compte bloqué ${LOGIN_BLOCK_MINUTES} min. Vous pouvez réinitialiser votre mot de passe.` }
        }
        q.setFails.run(n, 0, u.id)
        return { ok: false, error: generic, captchaRequired: n >= CAPTCHA_AFTER_FAILS, forgotSuggested: n >= CAPTCHA_AFTER_FAILS }
      }
      if (!u.active) return { ok: false, error: 'Ce compte est désactivé. Contactez l’administrateur.' }

      // Mot de passe correct → étape 2 : code à usage unique
      q.dropUserChallenges.run(u.id)
      const challenge = crypto.randomBytes(32).toString('base64url')
      const code = generateCode()
      q.insertChallenge.run(sha256(challenge), u.id, sha256(code), now() + TWOFA_MINUTES * 60e3, now())
      let sentTo
      try { sentTo = await deliverCode(u, u.twofa_channel || 'email', code, 'login') } catch {
        return { ok: false, error: 'Le code de vérification n’a pas pu être envoyé. Réessayez dans un instant.' }
      }
      return { ok: true, step: '2fa', challenge, sentTo, minutes: TWOFA_MINUTES }
    },

    /** Étape 2 : code reçu par email/SMS → session ouverte. */
    verify2fa(challenge, codeInput, { ip = '' } = {}) {
      const invalid = (msg = 'Code incorrect.') => ({ ok: false, error: msg })
      const ch = challenge && q.challengeByHash.get(sha256(challenge))
      if (!ch || ch.used || ch.expires_at < now()) return invalid('Code expiré. Reconnectez-vous pour en recevoir un nouveau.')
      if (ch.attempts >= TWOFA_MAX_ATTEMPTS) return invalid('Trop d’essais. Reconnectez-vous pour recevoir un nouveau code.')
      const code = normalizeCode(codeInput)
      if (!code || !crypto.timingSafeEqual(Buffer.from(sha256(code)), Buffer.from(ch.code_hash))) {
        q.bumpChallenge.run(ch.id)
        const left = TWOFA_MAX_ATTEMPTS - ch.attempts - 1
        return invalid(left > 0 ? `Code incorrect (majuscules et minuscules comptent). ${left} essai(s) restant(s).` : 'Trop d’essais. Reconnectez-vous pour recevoir un nouveau code.')
      }
      const u = q.userById.get(ch.user_id)
      if (!u || !u.active) return invalid('Compte indisponible.')
      q.useChallenge.run(ch.id)
      q.setFails.run(0, 0, u.id)
      if (ip) ipFails.delete(ip)
      const s = createSession(u.id)
      return { ok: true, token: s.token, maxAgeSec: s.maxAgeSec, user: publicUser(u) }
    },

    /** Renvoi d'un NOUVEAU code (l'ancien ne marche plus). 2 renvois maximum. */
    async resend2fa(challenge) {
      const ch = challenge && q.challengeByHash.get(sha256(challenge))
      if (!ch || ch.used || ch.created_at < now() - 30 * 60e3) return { ok: false, error: 'Session de connexion expirée. Reconnectez-vous.' }
      if (ch.sends >= TWOFA_MAX_SENDS) return { ok: false, error: 'Nombre maximal d’envois atteint. Reconnectez-vous.' }
      const u = q.userById.get(ch.user_id)
      if (!u || !u.active) return { ok: false, error: 'Compte indisponible.' }
      const code = generateCode()
      q.resendChallenge.run(sha256(code), now() + TWOFA_MINUTES * 60e3, ch.id)
      try { return { ok: true, sentTo: await deliverCode(u, u.twofa_channel || 'email', code, 'login') } } catch {
        return { ok: false, error: 'Le code n’a pas pu être envoyé. Réessayez dans un instant.' }
      }
    },

    /** Réglages de la double authentification (mot de passe actuel exigé). */
    updateTwoFactor(userId, current, phoneInput, channel) {
      const u = q.userById.get(userId)
      if (!u) return { ok: false, errors: { current: 'Session expirée.' } }
      const errors = {}
      if (!verifyPassword(String(current || ''), u.password_hash)) errors.current = 'Mot de passe actuel incorrect.'
      const phone = String(phoneInput || '').trim() ? normalizePhone(phoneInput) : null
      if (String(phoneInput || '').trim() && !phone) errors.phone = 'Numéro de mobile français attendu (ex. 06 12 34 56 78).'
      if (!TWOFA_CHANNELS.includes(channel)) errors.channel = 'Choix invalide.'
      else if (channel !== 'email' && !phone) errors.channel = 'Indiquez un numéro de mobile pour recevoir les codes par SMS.'
      if (Object.keys(errors).length) return { ok: false, errors }
      q.setTwoFactor.run(phone, channel, u.id)
      return { ok: true, user: publicUser(q.userById.get(u.id)), smsAvailable: Boolean(sendSms) }
    },

    logout(token) { if (token) q.deleteSession.run(sha256(token)) },

    /** Utilisateur de la session, ou null. */
    userFromToken(token) {
      if (!token) return null
      const s = q.sessionByHash.get(sha256(token), now())
      if (!s) return null
      const u = q.userById.get(s.user_id)
      if (!u || !u.active) return null
      return { ...publicUser(u), id: u.id }
    },

    // ---------------- Gestion des comptes (SUPER_ADMIN) ----------------
    listUsers() {
      return q.listUsers.all(now()).map((u) => ({ ...u, active: Boolean(u.active), has_password: Boolean(u.has_password) }))
    },

    /** Nouveau compte ARTISAN, sans mot de passe (défini par la personne via « oublié »). */
    createUser(email) {
      const e = String(email || '').trim().toLowerCase()
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e) || e.length > 120) return { ok: false, error: 'Adresse email invalide.' }
      if (q.userByEmail.get(e)) return { ok: false, error: 'Ce compte existe déjà.' }
      q.insertUser.run(e, now(), 'ARTISAN')
      return { ok: true }
    },

    /** Activer / désactiver (désactiver ferme ses sessions). Interdit sur soi-même. */
    setActive(actorId, userId, active) {
      const u = q.userById.get(userId)
      if (!u) return { ok: false, error: 'Compte introuvable.' }
      if (u.id === actorId) return { ok: false, error: 'Vous ne pouvez pas désactiver votre propre compte.' }
      if (!active && u.role === 'SUPER_ADMIN' && q.countSuperAdmins.get().n <= 1) return { ok: false, error: 'Il doit rester au moins un SUPER_ADMIN actif.' }
      q.setActive.run(active ? 1 : 0, u.id)
      if (!active) q.deleteUserSessions.run(u.id)
      return { ok: true }
    },

    /** Déconnecter un compte de tous ses appareils. */
    logoutUser(userId) {
      if (!q.userById.get(userId)) return { ok: false, error: 'Compte introuvable.' }
      q.deleteUserSessions.run(userId)
      return { ok: true }
    },

    deleteUser(actorId, userId) {
      const u = q.userById.get(userId)
      if (!u) return { ok: false, error: 'Compte introuvable.' }
      if (u.id === actorId) return { ok: false, error: 'Vous ne pouvez pas supprimer votre propre compte.' }
      if (u.role === 'SUPER_ADMIN') return { ok: false, error: 'Un compte SUPER_ADMIN ne se supprime pas depuis le site.' }
      q.deleteUserSessions.run(u.id)
      q.deleteUser.run(u.id)
      return { ok: true }
    },

    /**
     * Mot de passe oublié : envoie un code par email ou SMS si le compte existe.
     * SMS seulement si un numéro est enregistré, sinon email. Réponse toujours
     * identique (on ne révèle ni si l'email est connu, ni s'il a un numéro).
     */
    async forgot(email, channel = 'email') {
      const u = q.userByEmail.get(String(email || '').trim())
      if (!u) return { ok: true }
      if (q.countRecentCodes.get(u.id, now() - 3600e3).n >= FORGOT_MAX_PER_HOUR) return { ok: true }
      q.invalidateCodes.run(u.id)
      const code = generateCode()
      q.insertCode.run(u.id, sha256(code), now() + CODE_MINUTES * 60e3, now())
      await deliverCode(u, TWOFA_CHANNELS.includes(channel) ? channel : 'email', code, 'reset')
      return { ok: true }
    },

    /** Définition du mot de passe avec le code reçu (email ou SMS). Le code est sensible à la casse. */
    reset(email, codeInput, password, confirm, { ip = '' } = {}) {
      const errors = {}
      const code = normalizeCode(codeInput)
      if (!code) errors.code = 'Le code comporte 16 caractères (XXXX-XXXX-XXXX-XXXX).'
      const rule = checkPasswordRules(password, email)
      if (rule) errors.password = rule
      if (password !== confirm) errors.confirm = 'Les deux mots de passe ne correspondent pas.'
      if (Object.keys(errors).length) return { ok: false, errors }

      const invalid = { ok: false, errors: { code: 'Code invalide ou expiré. Demandez-en un nouveau.' } }
      const u = q.userByEmail.get(String(email || '').trim())
      if (!u) return invalid
      const rc = q.activeCode.get(u.id, now())
      if (!rc || rc.attempts >= CODE_MAX_ATTEMPTS) return invalid
      const ok = crypto.timingSafeEqual(Buffer.from(sha256(code)), Buffer.from(rc.code_hash))
      if (!ok) {
        q.bumpAttempts.run(rc.id)
        return invalid
      }
      q.useCode.run(rc.id)
      q.setPassword.run(hashPassword(password), now(), u.id) // remet aussi échecs et blocage à zéro
      if (ip) ipFails.delete(ip) // « Mot de passe validé » : reconnexion directe, sans CAPTCHA
      q.deleteUserSessions.run(u.id) // déconnecte partout
      return { ok: true }
    },

    /** Modification depuis l'espace connecté. */
    changePassword(userId, currentToken, current, password, confirm) {
      const u = q.userById.get(userId)
      if (!u) return { ok: false, errors: { current: 'Session expirée.' } }
      const errors = {}
      if (!verifyPassword(String(current || ''), u.password_hash)) errors.current = 'Mot de passe actuel incorrect.'
      const rule = checkPasswordRules(password, u.email)
      if (rule) errors.password = rule
      else if (current && password === current) errors.password = 'Le nouveau mot de passe doit être différent.'
      if (password !== confirm) errors.confirm = 'Les deux mots de passe ne correspondent pas.'
      if (Object.keys(errors).length) return { ok: false, errors }
      q.setPassword.run(hashPassword(password), now(), u.id)
      q.deleteOtherSessions.run(u.id, sha256(currentToken)) // garde la session courante
      return { ok: true }
    },
  }
}

// ------------------------------------------------------------
// Routes Express
// ------------------------------------------------------------
export const COOKIE = 'mp_session'

export function readCookie(req, name) {
  const header = req.headers.cookie || ''
  for (const part of header.split(';')) {
    const i = part.indexOf('=')
    if (i > -1 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim())
  }
  return null
}

export function mountAuthRoutes(app, { auth, db, cookieSecure = true, allowedOrigin = '' }) {
  const setCookie = (res, token, maxAge) => {
    res.append('Set-Cookie', [
      `${COOKIE}=${token}`, 'Path=/api', 'HttpOnly', 'SameSite=Strict', `Max-Age=${maxAge}`, cookieSecure ? 'Secure' : '',
    ].filter(Boolean).join('; '))
  }

  // Anti-CSRF : JSON obligatoire + origine vérifiée (en plus de SameSite=Strict)
  const guard = (req, res, next) => {
    if (!req.is('application/json')) return res.status(415).json({ ok: false, error: 'JSON attendu.' })
    const origin = req.get('origin')
    if (allowedOrigin && origin && origin !== allowedOrigin) return res.status(403).json({ ok: false, error: 'Origine refusée.' })
    next()
  }

  // Limite par IP sur les routes sensibles (en plus des limites par compte)
  const hits = new Map()
  const limit = (max, windowMin) => (req, res, next) => {
    const key = `${req.path}|${req.ip}`
    const t = Date.now()
    const list = (hits.get(key) || []).filter((x) => t - x < windowMin * 60e3)
    if (list.length >= max) return res.status(429).json({ ok: false, error: 'Trop de tentatives. Réessayez plus tard.' })
    list.push(t); hits.set(key, list); next()
  }

  const requireUser = (req, res, next) => {
    req.token = readCookie(req, COOKIE)
    req.user = auth.userFromToken(req.token)
    if (!req.user) return res.status(401).json({ ok: false, error: 'Non connecté.' })
    next()
  }

  const r = (p) => [`/api/auth${p}`, `/auth${p}`] // cPanel peut monter l'app sur /api

  // « Êtes-vous un humain ? » : nouveau défi (image SVG + consigne)
  app.get(r('/captcha'), limit(40, 15), (req, res) => {
    res.set('Cache-Control', 'no-store')
    const c = auth.createCaptcha()
    res.json({ ok: true, token: c.token, svg: c.svg, prompt: c.prompt, count: c.count })
  })

  // Étape 1 : mot de passe (+ CAPTCHA) → code envoyé par email/SMS
  app.post(r('/login'), guard, limit(15, 15), async (req, res) => {
    const out = await auth.login(req.body?.email, req.body?.password, { ip: req.ip, captcha: req.body?.captcha })
    res.status(out.ok ? 200 : 401).json(out)
  })

  // Étape 2 : code de vérification → session
  app.post(r('/2fa'), guard, limit(20, 15), (req, res) => {
    const out = auth.verify2fa(req.body?.challenge, req.body?.code, { ip: req.ip })
    if (!out.ok) return res.status(401).json(out)
    setCookie(res, out.token, out.maxAgeSec)
    res.json({ ok: true, user: out.user })
  })

  app.post(r('/2fa/resend'), guard, limit(6, 15), async (req, res) => {
    const out = await auth.resend2fa(req.body?.challenge)
    res.status(out.ok ? 200 : 400).json(out)
  })

  app.post(r('/2fa-settings'), guard, requireUser, limit(10, 15), (req, res) => {
    const out = auth.updateTwoFactor(req.user.id, req.body?.current, req.body?.phone, req.body?.channel)
    res.status(out.ok ? 200 : 400).json(out)
  })

  app.post(r('/logout'), guard, (req, res) => {
    auth.logout(readCookie(req, COOKIE))
    setCookie(res, '', 0)
    res.json({ ok: true })
  })

  app.get(r('/me'), requireUser, (req, res) => {
    const { email, role, passwordChangedAt, phoneMasked, twofaChannel } = req.user
    res.json({ ok: true, user: { email, role, passwordChangedAt, phoneMasked, twofaChannel }, smsAvailable: auth.smsAvailable })
  })

  app.post(r('/forgot'), guard, limit(5, 60), async (req, res) => {
    try { await auth.forgot(req.body?.email, req.body?.channel) } catch (e) { console.error('[auth] envoi du code impossible :', e.message) }
    res.json({ ok: true, message: req.body?.channel === 'sms'
      ? 'Si un compte correspond à cette adresse, un code vient d’être envoyé par SMS (ou par email si aucun numéro n’est enregistré).'
      : 'Si un compte correspond à cette adresse, un code vient d’être envoyé.' })
  })

  app.post(r('/reset'), guard, limit(10, 15), (req, res) => {
    const out = auth.reset(req.body?.email, req.body?.code, req.body?.password, req.body?.confirm, { ip: req.ip })
    res.status(out.ok ? 200 : 400).json(out)
  })

  app.post(r('/change-password'), guard, requireUser, limit(10, 15), (req, res) => {
    const out = auth.changePassword(req.user.id, req.token, req.body?.current, req.body?.password, req.body?.confirm)
    res.status(out.ok ? 200 : 400).json(out)
  })

  return { guard, limit, requireUser }
}
