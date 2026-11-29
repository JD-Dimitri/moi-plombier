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
// Alphabet sans caractères ambigus (pas de 0/O, 1/I/L) : 31 symboles → 16 car. ≈ 79 bits
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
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
// Code de réinitialisation XXXX-XXXX-XXXX-XXXX
// ------------------------------------------------------------
export function generateResetCode() {
  const bytes = crypto.randomBytes(16)
  let raw = ''
  for (let i = 0; i < 16; i++) raw += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length]
  return raw.match(/.{4}/g).join('-')
}

/** Accepte minuscules, espaces, tirets manquants ; corrige O→0 et I/L→1 n'est pas utile (absents). */
export function normalizeCode(input) {
  const raw = String(input || '').toUpperCase().replace(/[^A-Z0-9]/g, '')
  if (raw.length !== 16) return null
  return raw.match(/.{4}/g).join('-')
}

// ------------------------------------------------------------
// Service (sans Express)
// ------------------------------------------------------------
export const ROLES = ['ARTISAN', 'SUPER_ADMIN']

export function createAuthService({ db, sendMail, adminEmail, superAdminEmail, siteName = 'MOI PLOMBIER', log = console }) {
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

  const purge = () => { q.purgeSessions.run(now()); q.purgeCodes.run(now() - 24 * 3600e3) }
  purge()

  function createSession(userId) {
    const token = crypto.randomBytes(32).toString('base64url')
    q.insertSession.run(sha256(token), userId, now() + SESSION_HOURS * 3600e3, now())
    return { token, maxAgeSec: SESSION_HOURS * 3600 }
  }

  const publicUser = (u) => ({ email: u.email, role: u.role, passwordChangedAt: u.password_changed_at })

  return {
    purge,

    /** Connexion. Renvoie { ok, token?, user?, error? } — message d'erreur volontairement générique. */
    login(email, password) {
      const generic = { ok: false, error: 'Identifiant ou mot de passe incorrect.' }
      const u = q.userByEmail.get(String(email || '').trim())
      if (!u) { verifyPassword('x', hashPassword('y')); return generic } // temps de réponse similaire
      if (u.locked_until > now()) {
        return { ok: false, error: `Trop de tentatives. Réessayez dans ${Math.ceil((u.locked_until - now()) / 60000)} min ou réinitialisez le mot de passe.` }
      }
      if (!u.password_hash || !verifyPassword(String(password || ''), u.password_hash)) {
        const fails = u.failed_logins + 1
        q.setFails.run(fails >= LOGIN_MAX_FAILS ? 0 : fails, fails >= LOGIN_MAX_FAILS ? now() + LOGIN_BLOCK_MINUTES * 60e3 : 0, u.id)
        return generic
      }
      q.setFails.run(0, 0, u.id)
      if (!u.active) return { ok: false, error: 'Ce compte est désactivé. Contactez l’administrateur.' }
      const s = createSession(u.id)
      return { ok: true, token: s.token, maxAgeSec: s.maxAgeSec, user: publicUser(u) }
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
     * Mot de passe oublié : envoie un code si le compte existe.
     * Réponse toujours identique (on ne révèle pas si l'email est connu).
     */
    async forgot(email) {
      const u = q.userByEmail.get(String(email || '').trim())
      if (!u) return { ok: true }
      if (q.countRecentCodes.get(u.id, now() - 3600e3).n >= FORGOT_MAX_PER_HOUR) return { ok: true }
      q.invalidateCodes.run(u.id)
      const code = generateResetCode()
      q.insertCode.run(u.id, sha256(code), now() + CODE_MINUTES * 60e3, now())
      await sendMail({
        to: u.email,
        subject: `${siteName} — votre code de réinitialisation`,
        text: [
          'Bonjour,',
          '',
          'Voici votre code pour définir un nouveau mot de passe de l’espace artisan :',
          '',
          `    ${code}`,
          '',
          `Il est valable ${CODE_MINUTES} minutes et ne peut servir qu’une fois.`,
          'Si vous n’êtes pas à l’origine de cette demande, ignorez ce message : votre mot de passe actuel reste valable.',
        ].join('\n'),
      })
      return { ok: true }
    },

    /** Définition du mot de passe avec le code reçu par email. */
    reset(email, codeInput, password, confirm) {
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
      q.setPassword.run(hashPassword(password), now(), u.id)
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

  app.post(r('/login'), guard, limit(10, 15), (req, res) => {
    const out = auth.login(req.body?.email, req.body?.password)
    if (!out.ok) return res.status(401).json(out)
    setCookie(res, out.token, out.maxAgeSec)
    res.json({ ok: true, user: out.user })
  })

  app.post(r('/logout'), guard, (req, res) => {
    auth.logout(readCookie(req, COOKIE))
    setCookie(res, '', 0)
    res.json({ ok: true })
  })

  app.get(r('/me'), requireUser, (req, res) => res.json({ ok: true, user: { email: req.user.email, role: req.user.role, passwordChangedAt: req.user.passwordChangedAt } }))

  app.post(r('/forgot'), guard, limit(5, 60), async (req, res) => {
    try { await auth.forgot(req.body?.email) } catch (e) { console.error('[auth] envoi du code impossible :', e.message) }
    res.json({ ok: true, message: 'Si un compte correspond à cette adresse, un code vient d’être envoyé.' })
  })

  app.post(r('/reset'), guard, limit(10, 15), (req, res) => {
    const out = auth.reset(req.body?.email, req.body?.code, req.body?.password, req.body?.confirm)
    res.status(out.ok ? 200 : 400).json(out)
  })

  app.post(r('/change-password'), guard, requireUser, limit(10, 15), (req, res) => {
    const out = auth.changePassword(req.user.id, req.token, req.body?.current, req.body?.password, req.body?.confirm)
    res.status(out.ok ? 200 : 400).json(out)
  })

  return { guard, limit, requireUser }
}
