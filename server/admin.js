/**
 * MOI PLOMBIER — routes de l'espace connecté.
 *
 *  ARTISAN et SUPER_ADMIN : demandes reçues, réponses aux clients par email.
 *  SUPER_ADMIN seulement   : contenus du site (téléphone, adresse, FAQ…) et comptes.
 *
 * Les contenus sont stockés en base (table settings) puis :
 *  1. appliqués en mémoire (overrides partagés avec le front) ;
 *  2. réécrits dans public_html/index.html (balises SEO + JSON des contenus),
 *     pour que Google et le site les voient sans rebuild.
 */
import fs from 'node:fs'
import path from 'node:path'
import { validateOverrides, applyOverrides } from './shared/config/overrides.js'
import { buildHead, buildNoscript } from './shared/config/head.js'
import { site } from './shared/config/site.js'

export const REPLY_MIN = 2
export const REPLY_MAX = 5000

// ------------------------------------------------------------------
// Service (sans Express) : testable seul
// ------------------------------------------------------------------
export function createAdminService({ db, sendMail, indexHtmlPath = '', log = console }) {
  // Migrations
  const cols = db.prepare('PRAGMA table_info(demandes)').all().map((c) => c.name)
  if (!cols.includes('statut')) db.exec("ALTER TABLE demandes ADD COLUMN statut TEXT NOT NULL DEFAULT 'nouvelle'")
  db.exec(`
    CREATE TABLE IF NOT EXISTS reponses (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      demande_id  INTEGER NOT NULL REFERENCES demandes(id) ON DELETE CASCADE,
      auteur      TEXT    NOT NULL,
      message     TEXT    NOT NULL,
      envoye      INTEGER NOT NULL DEFAULT 0,
      erreur      TEXT,
      created_at  INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS settings (
      key         TEXT PRIMARY KEY,
      value       TEXT NOT NULL,
      updated_at  INTEGER NOT NULL,
      updated_by  TEXT
    );
  `)

  const q = {
    list: db.prepare('SELECT id, created_at, nom, telephone, email, commune, service, message, statut, email_sent FROM demandes ORDER BY id DESC LIMIT 200'),
    replies: db.prepare('SELECT id, demande_id, auteur, message, envoye, erreur, created_at FROM reponses WHERE demande_id IN (SELECT id FROM demandes ORDER BY id DESC LIMIT 200) ORDER BY id'),
    one: db.prepare('SELECT * FROM demandes WHERE id = ?'),
    setStatut: db.prepare('UPDATE demandes SET statut = ? WHERE id = ?'),
    del: db.prepare('DELETE FROM demandes WHERE id = ?'),
    delReplies: db.prepare('DELETE FROM reponses WHERE demande_id = ?'),
    insertReply: db.prepare('INSERT INTO reponses (demande_id, auteur, message, envoye, erreur, created_at) VALUES (?, ?, ?, ?, ?, ?)'),
    getSetting: db.prepare('SELECT value, updated_at, updated_by FROM settings WHERE key = ?'),
    putSetting: db.prepare('INSERT INTO settings (key, value, updated_at, updated_by) VALUES (?, ?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at, updated_by = excluded.updated_by'),
  }

  // ---------------- Contenus ----------------
  function readOverrides() {
    const row = q.getSetting.get('site')
    if (!row) return { overrides: {}, updatedAt: null, updatedBy: null }
    try { return { overrides: JSON.parse(row.value), updatedAt: row.updated_at, updatedBy: row.updated_by } } catch { return { overrides: {}, updatedAt: null, updatedBy: null } }
  }

  /** Réécrit le <head> SEO et le JSON des contenus dans public_html/index.html. */
  function writeIndexHtml(overrides) {
    if (!indexHtmlPath) return { updated: false, reason: 'INDEX_HTML_PATH non configuré' }
    try {
      let html = fs.readFileSync(indexHtmlPath, 'utf8')
      const swap = (start, end, content) => {
        const i = html.indexOf(start); const j = html.indexOf(end)
        if (i === -1 || j === -1 || j < i) throw new Error(`marqueurs ${start} absents`)
        html = html.slice(0, i + start.length) + '\n' + content + '\n' + html.slice(j)
      }
      swap('<!--SITE_HEAD:START-->', '<!--SITE_HEAD:END-->', buildHead())
      swap('<!--SITE_DATA:START-->', '<!--SITE_DATA:END-->',
        `<script type="application/json" id="site-overrides">${JSON.stringify(overrides).replace(/</g, '\\u003c')}</script>\n${buildNoscript()}`)
      const tmp = path.join(path.dirname(indexHtmlPath), `.index.html.${process.pid}.tmp`)
      fs.writeFileSync(tmp, html)
      fs.renameSync(tmp, indexHtmlPath) // remplacement atomique
      return { updated: true }
    } catch (e) {
      log.error('[contenus] index.html non mis à jour :', e.message)
      return { updated: false, reason: e.message }
    }
  }

  // Au démarrage : contenus enregistrés appliqués en mémoire
  applyOverrides(readOverrides().overrides)

  return {
    // ---------------- Demandes ----------------
    listDemandes() {
      const replies = q.replies.all()
      return q.list.all().map((d) => ({ ...d, reponses: replies.filter((r) => r.demande_id === d.id) }))
    },

    setStatut(id, statut) {
      if (!['nouvelle', 'traitee'].includes(statut)) return { ok: false, error: 'Statut invalide.' }
      return q.setStatut.run(statut, id).changes ? { ok: true } : { ok: false, error: 'Demande introuvable.' }
    },

    deleteDemande(id) {
      q.delReplies.run(id)
      return q.del.run(id).changes ? { ok: true } : { ok: false, error: 'Demande introuvable.' }
    },

    /** Répond au client par email (l'adresse vient de sa demande, jamais du navigateur). */
    async reply(id, author, messageInput) {
      const d = q.one.get(id)
      if (!d) return { ok: false, error: 'Demande introuvable.' }
      if (!d.email) return { ok: false, error: 'Ce client n’a pas laissé d’email : appelez-le ou écrivez-lui sur WhatsApp.' }
      const message = String(messageInput || '').replace(/\r\n/g, '\n').trim()
      if (message.length < REPLY_MIN) return { ok: false, error: 'Message vide.' }
      if (message.length > REPLY_MAX) return { ok: false, error: `${REPLY_MAX} caractères maximum.` }

      const signature = [`${site.owner.firstName} — ${site.brand}`, site.tagline, site.phone.display, site.url].filter((x) => x && !String(x).startsWith('[')).join('\n')
      const quoted = d.message.split('\n').map((l) => `> ${l}`).join('\n')
      const text = `Bonjour ${d.nom},\n\n${message}\n\n--\n${signature}\n\n----- Votre demande du ${new Date(String(d.created_at).replace(' ', 'T') + 'Z').toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris' })} -----\n${quoted}\n`

      try {
        await sendMail({ to: d.email, subject: `${site.brand} — réponse à votre demande${d.service ? ` (${d.service})` : ''}`, text })
        q.insertReply.run(id, author, message, 1, null, Date.now())
        if (d.statut === 'nouvelle') q.setStatut.run('traitee', id)
        return { ok: true }
      } catch (e) {
        q.insertReply.run(id, author, message, 0, String(e.message).slice(0, 300), Date.now())
        log.error(`[reponse] demande ${id} : envoi impossible —`, e.message)
        return { ok: false, error: 'L’email n’a pas pu partir. Réessayez ou appelez le client.' }
      }
    },

    // ---------------- Contenus (SUPER_ADMIN) ----------------
    getContent: readOverrides,

    saveContent(input, author) {
      const v = validateOverrides(input)
      if (!v.ok) return { ok: false, errors: v.errors }
      q.putSetting.run('site', JSON.stringify(v.value), Date.now(), author)
      applyOverrides(v.value)
      const index = writeIndexHtml(v.value)
      return { ok: true, overrides: v.value, indexUpdated: index.updated, indexReason: index.reason }
    },

    /** À appeler au démarrage : index.html reflète la base (utile après un nouveau déploiement). */
    syncIndexHtml() { return writeIndexHtml(readOverrides().overrides) },
  }
}

// ------------------------------------------------------------------
// Routes Express
// ------------------------------------------------------------------
export function mountAdminRoutes(app, { admin, auth, guard, limit, requireUser }) {
  const ra = (p) => [`/api/admin${p}`, `/admin${p}`]
  const superAdmin = (req, res, next) =>
    req.user?.role === 'SUPER_ADMIN' ? next() : res.status(403).json({ ok: false, error: 'Réservé au SUPER_ADMIN.' })
  const id = (req) => Number.parseInt(req.params.id, 10)
  const send = (res, out) => res.status(out.ok ? 200 : 400).json(out)

  // Contenus publics (le site les lit si index.html n'a pas pu être réécrit)
  app.get(['/api/site', '/site'], (req, res) => {
    res.set('Cache-Control', 'public, max-age=60')
    res.json({ ok: true, overrides: admin.getContent().overrides })
  })

  // Demandes + réponses (ARTISAN et SUPER_ADMIN)
  app.get(ra('/demandes'), requireUser, (req, res) => res.json({ ok: true, demandes: admin.listDemandes() }))
  app.post(ra('/demandes/:id/statut'), guard, requireUser, (req, res) => send(res, admin.setStatut(id(req), req.body?.statut)))
  app.post(ra('/demandes/:id/supprimer'), guard, requireUser, (req, res) => send(res, admin.deleteDemande(id(req))))
  app.post(ra('/demandes/:id/repondre'), guard, requireUser, limit(30, 60), async (req, res) => send(res, await admin.reply(id(req), req.user.email, req.body?.message)))

  // Contenus (SUPER_ADMIN)
  app.get(ra('/contenus'), requireUser, superAdmin, (req, res) => res.json({ ok: true, ...admin.getContent() }))
  app.post(ra('/contenus'), guard, requireUser, superAdmin, (req, res) => send(res, admin.saveContent(req.body?.overrides, req.user.email)))

  // Comptes (SUPER_ADMIN)
  app.get(ra('/comptes'), requireUser, superAdmin, (req, res) => res.json({ ok: true, comptes: auth.listUsers(), moi: req.user.id }))
  app.post(ra('/comptes'), guard, requireUser, superAdmin, (req, res) => send(res, auth.createUser(req.body?.email)))
  app.post(ra('/comptes/:id/actif'), guard, requireUser, superAdmin, (req, res) => send(res, auth.setActive(req.user.id, id(req), req.body?.active === true)))
  app.post(ra('/comptes/:id/deconnecter'), guard, requireUser, superAdmin, (req, res) => send(res, auth.logoutUser(id(req))))
  app.post(ra('/comptes/:id/supprimer'), guard, requireUser, superAdmin, (req, res) => send(res, auth.deleteUser(req.user.id, id(req))))
}
