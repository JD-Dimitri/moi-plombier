// Tests de l’espace artisan — lancer avec :  node server/auth.test.mjs   (Node 22+, utilise node:sqlite en mémoire)
import { DatabaseSync } from 'node:sqlite'
import assert from 'node:assert/strict'
const m = await import('./auth.js')
const db = new DatabaseSync(':memory:'); db.exec('PRAGMA foreign_keys = ON')
const mails = []
const auth = m.createAuthService({ db, adminEmail: 'contact@moi-plombier.fr', sendMail: async (x) => mails.push(x), log: { log() {} } })
let n = 0; const ok = (label) => console.log(`✓ ${String(++n).padStart(2)} ${label}`)

// Format du code
const c = m.generateResetCode()
assert.match(c, /^[A-HJKMNP-Z2-9]{4}(-[A-HJKMNP-Z2-9]{4}){3}$/); ok(`code au format XXXX-XXXX-XXXX-XXXX : ${c}`)
assert.equal(m.normalizeCode(c.toLowerCase().replace(/-/g, ' ')), c); ok('code saisi en minuscules / avec espaces accepté')
assert.equal(m.normalizeCode('ABC'), null); ok('code trop court refusé')

// Premier accès : pas de mot de passe
assert.equal(auth.login('contact@moi-plombier.fr', 'nimportequoi1').ok, false); ok('compte créé sans mot de passe → connexion impossible')

// Mot de passe oublié → code par email
await auth.forgot('inconnu@x.fr'); assert.equal(mails.length, 0); ok('email inconnu : aucun envoi (réponse identique)')
await auth.forgot('CONTACT@moi-plombier.fr'); assert.equal(mails.length, 1)
const code = mails[0].text.match(/[A-Z0-9]{4}(-[A-Z0-9]{4}){3}/)[0]; ok(`code envoyé à ${mails[0].to} (insensible à la casse)`)

// Validation du formulaire de définition
let r = auth.reset('contact@moi-plombier.fr', code, 'court1', 'court1'); assert.ok(r.errors.password); ok('mot de passe < 10 caractères refusé')
r = auth.reset('contact@moi-plombier.fr', code, 'Plomberie2026', 'Plomberie2027'); assert.ok(r.errors.confirm); ok('confirmation différente refusée')
r = auth.reset('contact@moi-plombier.fr', 'AAAA-AAAA-AAAA-AAAA', 'Plomberie2026', 'Plomberie2026'); assert.ok(r.errors.code); ok('mauvais code refusé')
r = auth.reset('contact@moi-plombier.fr', code, 'Plomberie2026', 'Plomberie2026'); assert.equal(r.ok, true); ok('bon code → mot de passe défini')
r = auth.reset('contact@moi-plombier.fr', code, 'Plomberie2099', 'Plomberie2099'); assert.equal(r.ok, false); ok('code déjà utilisé refusé (usage unique)')

// Connexion
let L = auth.login('contact@moi-plombier.fr', 'Plomberie2026'); assert.equal(L.ok, true); ok('connexion OK')
assert.equal(auth.userFromToken(L.token).email, 'contact@moi-plombier.fr'); ok('session valide')
assert.equal(auth.userFromToken('faux-jeton'), null); ok('jeton inventé refusé')
const row = db.prepare('SELECT token_hash FROM sessions').get(); assert.notEqual(row.token_hash, L.token); ok('jeton stocké uniquement sous forme d’empreinte')
const ph = db.prepare('SELECT password_hash FROM users').get().password_hash; assert.ok(ph.startsWith('scrypt$') && !ph.includes('Plomberie2026')); ok('mot de passe haché (scrypt), jamais en clair')

// Modification depuis l'espace
const L2 = auth.login('contact@moi-plombier.fr', 'Plomberie2026') // 2e appareil
r = auth.changePassword(auth.userFromToken(L.token).id, L.token, 'mauvais', 'Nouveau2026x', 'Nouveau2026x'); assert.ok(r.errors.current); ok('modification : mot de passe actuel faux refusé')
r = auth.changePassword(auth.userFromToken(L.token).id, L.token, 'Plomberie2026', 'Nouveau2026x', 'Nouveau2026y'); assert.ok(r.errors.confirm); ok('modification : confirmation différente refusée')
r = auth.changePassword(auth.userFromToken(L.token).id, L.token, 'Plomberie2026', 'Nouveau2026x', 'Nouveau2026x'); assert.equal(r.ok, true); ok('modification acceptée')
assert.ok(auth.userFromToken(L.token)); assert.equal(auth.userFromToken(L2.token), null); ok('session courante gardée, autres appareils déconnectés')
assert.equal(auth.login('contact@moi-plombier.fr', 'Plomberie2026').ok, false); assert.equal(auth.login('contact@moi-plombier.fr', 'Nouveau2026x').ok, true); ok('ancien mot de passe refusé, nouveau accepté')

// Blocage après 5 échecs
for (let i = 0; i < 5; i++) auth.login('contact@moi-plombier.fr', 'faux' + i)
r = auth.login('contact@moi-plombier.fr', 'Nouveau2026x'); assert.equal(r.ok, false); assert.match(r.error, /Trop de tentatives/); ok('5 échecs → compte bloqué 15 min, même avec le bon mot de passe')

// Codes : 5 essais max, 3 envois max par heure
db.exec('UPDATE users SET locked_until = 0')
await auth.forgot('contact@moi-plombier.fr'); const code2 = mails.at(-1).text.match(/[A-Z0-9]{4}(-[A-Z0-9]{4}){3}/)[0]
for (let i = 0; i < 5; i++) auth.reset('contact@moi-plombier.fr', 'BBBB-BBBB-BBBB-BBB' + 'CDEFG'[i], 'Encore2026xx', 'Encore2026xx')
assert.equal(auth.reset('contact@moi-plombier.fr', code2, 'Encore2026xx', 'Encore2026xx').ok, false); ok('5 mauvais essais → code bloqué même s’il est bon')
const before = mails.length; for (let i = 0; i < 4; i++) await auth.forgot('contact@moi-plombier.fr')
assert.ok(mails.length - before <= 1); ok(`limite de 3 codes par heure (${mails.length - before} envoyé de plus sur 4 demandes)`)
// Reset → déconnexion partout
db.exec('DELETE FROM reset_codes'); const L3 = auth.login('contact@moi-plombier.fr', 'Nouveau2026x'); db.exec('UPDATE users SET locked_until = 0')
await auth.forgot('contact@moi-plombier.fr'); const code3 = mails.at(-1).text.match(/[A-Z0-9]{4}(-[A-Z0-9]{4}){3}/)[0]
assert.equal(auth.reset('contact@moi-plombier.fr', code3, 'Final2026abc', 'Final2026abc').ok, true); assert.equal(auth.userFromToken(L3.token), null); ok('réinitialisation par code → toutes les sessions fermées')
// Expiration
db.exec('DELETE FROM reset_codes'); await auth.forgot('contact@moi-plombier.fr'); const code4 = mails.at(-1).text.match(/[A-Z0-9]{4}(-[A-Z0-9]{4}){3}/)[0]
db.exec(`UPDATE reset_codes SET expires_at = ${Date.now() - 1}`); assert.equal(auth.reset('contact@moi-plombier.fr', code4, 'Expire2026ab', 'Expire2026ab').ok, false); ok('code expiré (15 min) refusé')
console.log('\nTous les tests passent. Exemple d’email :\n---\n' + mails[0].subject + '\n' + mails[0].text + '\n---')
