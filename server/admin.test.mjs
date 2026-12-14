// Tests de l'espace connecté (demandes, réponses, contenus, comptes).
// Lancer avec :  npm test   (ou : npm run sync && node server/admin.test.mjs) — Node 22+, node:sqlite en mémoire.
import { DatabaseSync } from 'node:sqlite'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createAuthService } from './auth.js'
import { createAdminService } from './admin.js'
import { site } from './shared/config/site.js'
import { communes, faq } from './shared/data/content.js'

const db = new DatabaseSync(':memory:')
db.exec('PRAGMA foreign_keys = ON')
db.exec(`CREATE TABLE demandes (id INTEGER PRIMARY KEY AUTOINCREMENT, created_at TEXT NOT NULL DEFAULT (datetime('now')), nom TEXT NOT NULL, telephone TEXT NOT NULL, email TEXT, commune TEXT, service TEXT, message TEXT NOT NULL, consent INTEGER NOT NULL DEFAULT 1, email_sent INTEGER NOT NULL DEFAULT 0, email_error TEXT)`)
const ins = db.prepare('INSERT INTO demandes (nom, telephone, email, commune, service, message) VALUES (?, ?, ?, ?, ?, ?)')
const d1 = Number(ins.run('M. Martin', '06 12 34 56 78', 'martin@exemple.fr', 'Cergy', 'Plomberie urgence', 'Fuite sous l’évier').lastInsertRowid)
const d2 = Number(ins.run('Mme Durand', '07 98 76 54 32', '', 'Pontoise', 'Salle de bain', 'WC à changer').lastInsertRowid)

const mails = []
let mailFails = false
const sendMail = async (m) => { if (mailFails) throw new Error('SMTP en panne'); mails.push(m) }
const quiet = { log() {}, error() {} }

// index.html factice avec les repères posés par le build
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mp-'))
const indexPath = path.join(dir, 'index.html')
fs.writeFileSync(indexPath, `<!doctype html><html><head>
<!--SITE_HEAD:START-->
<title>ancien</title>
<!--SITE_HEAD:END-->
</head><body><div id="root"></div>
<!--SITE_DATA:START-->
<noscript>ancien</noscript>
<!--SITE_DATA:END-->
</body></html>`)

const auth = createAuthService({ db, sendMail, adminEmail: 'artisan@moi-plombier.fr', superAdminEmail: 'dev@j3ds.fr', log: quiet })
const admin = createAdminService({ db, sendMail, indexHtmlPath: indexPath, log: quiet })
let n = 0
const ok = (label) => console.log(`✓ ${String(++n).padStart(2)} ${label}`)

// ---------- Rôles ----------
const users = auth.listUsers()
assert.equal(users.find((u) => u.email === 'dev@j3ds.fr').role, 'SUPER_ADMIN')
assert.equal(users.find((u) => u.email === 'artisan@moi-plombier.fr').role, 'ARTISAN')
ok('comptes créés au démarrage : ARTISAN (artisan) + SUPER_ADMIN (développeur)')
assert.ok(users.every((u) => !u.has_password)); ok('aucun mot de passe au départ (défini via « oublié »)')

// ---------- Demandes et réponses ----------
assert.equal(admin.listDemandes().length, 2); ok('liste des demandes')
let r = await admin.reply(d1, 'artisan@moi-plombier.fr', 'Bonjour, je passe à 14 h. Le déplacement est à 0 €.')
assert.equal(r.ok, true)
const mail = mails.at(-1)
assert.equal(mail.to, 'martin@exemple.fr'); ok('réponse envoyée à l’email du client (lu en base, pas dans la requête)')
assert.match(mail.subject, /réponse à votre demande \(Plomberie urgence\)/); ok(`objet : « ${mail.subject} »`)
assert.match(mail.text, /^Bonjour M\. Martin,/); assert.match(mail.text, /> Fuite sous l’évier/); ok('email : salutation + rappel de la demande du client')
let d = admin.listDemandes().find((x) => x.id === d1)
assert.equal(d.reponses.length, 1); assert.equal(d.reponses[0].envoye, 1); ok('réponse enregistrée dans l’historique')
assert.equal(d.statut, 'traitee'); ok('demande passée automatiquement en « traitée »')
r = await admin.reply(d2, 'artisan@moi-plombier.fr', 'Bonjour'); assert.equal(r.ok, false); assert.match(r.error, /pas laissé d’email/); ok('client sans email → refus clair (appeler / WhatsApp)')
r = await admin.reply(d1, 'x', ' '); assert.equal(r.ok, false); ok('message vide refusé')
r = await admin.reply(d1, 'x', 'a'.repeat(5001)); assert.equal(r.ok, false); ok('message > 5000 caractères refusé')
mailFails = true
r = await admin.reply(d1, 'artisan@moi-plombier.fr', 'Deuxième message'); assert.equal(r.ok, false)
d = admin.listDemandes().find((x) => x.id === d1)
assert.equal(d.reponses.at(-1).envoye, 0); assert.match(d.reponses.at(-1).erreur, /SMTP/); ok('panne SMTP → erreur affichée et tracée, message conservé')
mailFails = false
assert.equal(admin.setStatut(d1, 'nouvelle').ok, true); assert.equal(admin.setStatut(d1, 'piratee').ok, false); ok('statut : valeurs autorisées seulement')

// ---------- Contenus (SUPER_ADMIN) ----------
r = admin.saveContent({ 'phone.e164': '0612' }, 'dev@j3ds.fr'); assert.equal(r.ok, false); assert.ok(r.errors['phone.e164']); ok('téléphone au mauvais format refusé')
r = admin.saveContent({ 'legalName': '<script>alert(1)</script>' }, 'dev@j3ds.fr'); assert.equal(r.ok, false); ok('balises HTML refusées dans les contenus')
r = admin.saveContent({ 'brand': 'PIRATE' }, 'dev@j3ds.fr'); assert.equal(r.ok, false); ok('champ hors liste (marque, structure) non modifiable')
r = admin.saveContent({ 'googleBusinessUrl': 'javascript:alert(1)' }, 'dev@j3ds.fr'); assert.equal(r.ok, false); ok('lien non https refusé')
r = admin.saveContent({
  'phone.display': '06 12 34 56 78', 'phone.e164': '+33612345678', 'whatsapp.number': '33612345678',
  'address.street': '12 rue des Artisans', 'address.postalCode': '95000', 'address.city': 'Cergy', 'geo.lat': '49,0364', 'geo.lng': 2.0761,
  'interventionDelay': '30 à 60 min', 'communes': ['Cergy', 'Pontoise', ' ', 'Osny'],
}, 'dev@j3ds.fr')
assert.equal(r.ok, true); ok('contenus valides enregistrés')
assert.equal(site.phone.e164, '+33612345678'); assert.equal(site.geo.lat, 49.0364); assert.deepEqual(communes, ['Cergy', 'Pontoise', 'Osny']); ok('appliqués en mémoire (virgule décimale acceptée, lignes vides ignorées)')
assert.match(faq.find((f) => f.q.includes('combien de temps')).a, /30 à 60 min/); ok('FAQ dynamique mise à jour (délai)')
assert.equal(r.indexUpdated, true)
const html = fs.readFileSync(indexPath, 'utf8')
assert.match(html, /"telephone": "\+33612345678"/); assert.match(html, /"addressLocality": "Cergy"/); ok('index.html : Schema.org réécrit (téléphone, adresse)')
assert.match(html, /<meta name="geo.position" content="49.0364;2.0761"/); assert.match(html, /<meta name="geo.placename" content="Cergy"/); ok('index.html : balises geo.* réécrites')
assert.match(html, /id="site-overrides">\{.*"phone.e164":"\+33612345678"/); ok('index.html : contenus injectés pour le site (sans requête réseau)')
assert.doesNotMatch(html, /ancien/); assert.match(html, /<div id="root"><\/div>/); ok('index.html : anciens blocs remplacés, reste du fichier intact')
assert.equal(admin.getContent().updatedBy, 'dev@j3ds.fr'); ok('auteur et date de la modification enregistrés')
r = admin.saveContent({}, 'dev@j3ds.fr'); assert.equal(r.ok, true)
assert.equal(site.phone.e164, ''); assert.ok(communes.length > 20); ok('tout vider → retour aux valeurs du code')

// ---------- Comptes (SUPER_ADMIN) ----------
const sa = auth.listUsers().find((u) => u.role === 'SUPER_ADMIN')
assert.equal(auth.createUser('pas-un-email').ok, false); ok('création : email invalide refusé')
assert.equal(auth.createUser('apprenti@moi-plombier.fr').ok, true); assert.equal(auth.createUser('APPRENTI@moi-plombier.fr').ok, false); ok('création d’un compte ARTISAN, pas de doublon')
const app = auth.listUsers().find((u) => u.email === 'apprenti@moi-plombier.fr')
assert.equal(app.role, 'ARTISAN'); ok('un compte créé depuis le site est toujours ARTISAN')
assert.equal(auth.setActive(sa.id, sa.id, false).ok, false); ok('impossible de se désactiver soi-même')
assert.equal(auth.deleteUser(sa.id, sa.id).ok, false); ok('impossible de se supprimer soi-même')
// L'artisan désactivé ne peut plus se connecter
await auth.forgot('artisan@moi-plombier.fr'); const code = mails.at(-1).text.match(/[A-Za-z0-9]{4}(-[A-Za-z0-9]{4}){3}/)[0]
assert.equal(auth.reset('artisan@moi-plombier.fr', code, 'Robinet2026x', 'Robinet2026x').ok, true)
const art = auth.listUsers().find((u) => u.email === 'artisan@moi-plombier.fr')
const lastCode = () => mails.at(-1).text.match(/[A-Za-z0-9]{4}(-[A-Za-z0-9]{4}){3}/)[0]
const fullLogin = async (email, pwd) => { const s1 = await auth.login(email, pwd, { ip: '203.0.113.1' }); return s1.ok ? auth.verify2fa(s1.challenge, lastCode()) : s1 }
const L = await fullLogin('artisan@moi-plombier.fr', 'Robinet2026x'); assert.equal(L.ok, true); assert.equal(L.user.role, 'ARTISAN')
assert.equal(auth.setActive(sa.id, art.id, false).ok, true)
assert.equal(auth.userFromToken(L.token), null); ok('désactivation → sessions de l’artisan fermées')
r = await auth.login('artisan@moi-plombier.fr', 'Robinet2026x', { ip: '203.0.113.1' }); assert.equal(r.ok, false); assert.match(r.error, /désactivé/); ok('compte désactivé → connexion refusée')
assert.equal(auth.setActive(sa.id, art.id, true).ok, true); assert.equal((await fullLogin('artisan@moi-plombier.fr', 'Robinet2026x')).ok, true); ok('réactivation → connexion à nouveau possible')
assert.equal(auth.deleteUser(sa.id, app.id).ok, true); assert.ok(!auth.listUsers().some((u) => u.id === app.id)); ok('suppression d’un compte ARTISAN')

// ---------- Suppression d'une demande (RGPD) ----------
assert.equal(admin.deleteDemande(d1).ok, true)
assert.equal(db.prepare('SELECT COUNT(*) AS n FROM reponses WHERE demande_id = ?').get(d1).n, 0); ok('supprimer une demande supprime aussi ses réponses')

fs.rmSync(dir, { recursive: true, force: true })
console.log(`\n${n} tests OK — espace connecté`)
