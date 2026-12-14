// Tests de l'espace connecté : connexion en 2 étapes (mot de passe + code email/SMS),
// CAPTCHA « Êtes-vous un humain ? » dès le 3e échec, mot de passe oublié par email/SMS.
// Lancer avec :  npm test   (Node 22+, utilise node:sqlite en mémoire)
import { DatabaseSync } from 'node:sqlite'
import assert from 'node:assert/strict'
import * as m from './auth.js'
import { generateCaptcha } from './shared/lib/captcha.js'

const db = new DatabaseSync(':memory:'); db.exec('PRAGMA foreign_keys = ON')
const mails = []; const sms = []
let smsDown = false
const auth = m.createAuthService({
  db, adminEmail: 'contact@moi-plombier.fr', log: { log() {}, error() {} },
  sendMail: async (x) => mails.push(x),
  sendSms: async (x) => { if (smsDown) throw new Error('SMS en panne'); sms.push(x) },
})
let n = 0; const ok = (label) => console.log(`✓ ${String(++n).padStart(2)} ${label}`)
const CODE_RE = /[A-Za-z0-9]{4}(-[A-Za-z0-9]{4}){3}/
const lastCode = (box) => box.at(-1).text.match(CODE_RE)[0]
const IP = '203.0.113.7'

/** Connexion complète : mot de passe → code reçu → session. */
async function fullLogin(email, password, opts = {}) {
  const s1 = await auth.login(email, password, { ip: IP, ...opts })
  if (!s1.ok) return s1
  return auth.verify2fa(s1.challenge, lastCode(opts.viaSms ? sms : mails))
}
// ---------- Codes aléatoires ----------
const c = m.generateResetCode()
assert.match(c, /^[A-HJ-NP-Za-hj-km-np-z2-9]{4}(-[A-HJ-NP-Za-hj-km-np-z2-9]{4}){3}$/); ok(`code aléatoire XXXX-XXXX-XXXX-XXXX (majuscules, minuscules, chiffres) : ${c}`)
assert.ok(!/[0O1lIio]/.test(c)); ok('aucun caractère ambigu (0/O, 1/l/I, i/o)')
assert.equal(m.normalizeCode(c.replace(/-/g, ' ')), c); ok('code saisi avec des espaces → remis en forme')
assert.notEqual(m.normalizeCode(c.toLowerCase()), c.toLowerCase() === c ? null : c); ok('casse conservée (code sensible à la casse)')
assert.equal(m.normalizeCode('ABC'), null); ok('code incomplet refusé')
assert.equal(m.normalizePhone('06 12 34 56 78'), '+33612345678'); assert.equal(m.normalizePhone('+33 6 12 34 56 78'), '+33612345678'); assert.equal(m.normalizePhone('12345'), null); ok('numéro de mobile normalisé au format +33')
assert.equal(m.maskEmail('contact@moi-plombier.fr'), 'c•••••t@moi-plombier.fr'); assert.equal(m.maskPhone('+33612345678'), '•• •• •• 56 78'); ok('destinations masquées (email, téléphone)')

// ---------- Premier accès et définition du mot de passe ----------
assert.equal((await auth.login('contact@moi-plombier.fr', 'nimportequoi1', { ip: '198.51.100.1' })).ok, false); ok('compte sans mot de passe → connexion impossible')
await auth.forgot('inconnu@x.fr'); assert.equal(mails.length, 0); ok('mot de passe oublié, email inconnu : aucun envoi (réponse identique)')
await auth.forgot('CONTACT@moi-plombier.fr'); const code = lastCode(mails); ok(`code de réinitialisation envoyé par email : ${code}`)
let r = auth.reset('contact@moi-plombier.fr', code, 'court1', 'court1'); assert.ok(r.errors.password); ok('mot de passe < 10 caractères refusé')
r = auth.reset('contact@moi-plombier.fr', code, 'Plomberie2026', 'Plomberie2027'); assert.ok(r.errors.confirm); ok('confirmation différente refusée')
const flipped = code.replace(/[A-Za-z]/, (ch) => (ch === ch.toUpperCase() ? ch.toLowerCase() : ch.toUpperCase()))
r = auth.reset('contact@moi-plombier.fr', flipped, 'Plomberie2026', 'Plomberie2026'); assert.ok(r.errors?.code); ok('même code avec une lettre de casse différente → refusé')
r = auth.reset('contact@moi-plombier.fr', code, 'Plomberie2026', 'Plomberie2026'); assert.equal(r.ok, true); ok('bon code → mot de passe validé')
assert.equal(auth.reset('contact@moi-plombier.fr', code, 'Plomberie2099', 'Plomberie2099').ok, false); ok('code déjà utilisé refusé (usage unique)')

// ---------- Connexion en deux étapes ----------
let s1 = await auth.login('contact@moi-plombier.fr', 'Plomberie2026', { ip: IP })
assert.equal(s1.ok, true); assert.equal(s1.step, '2fa'); assert.ok(!s1.token); ok('bon mot de passe → AUCUNE session, étape « code de vérification »')
assert.deepEqual(s1.sentTo, ['c•••••t@moi-plombier.fr']); ok('code envoyé par email (destination masquée)')
assert.equal(db.prepare('SELECT COUNT(*) AS n FROM sessions').get().n, 0); ok('aucune session ouverte avant le code')
r = auth.verify2fa(s1.challenge, 'AAAA-BBBB-CCCC-DDDD'); assert.equal(r.ok, false); assert.match(r.error, /4 essai/); ok('mauvais code → refus, essais restants indiqués')
r = auth.verify2fa('faux-defi', lastCode(mails)); assert.equal(r.ok, false); ok('défi inventé → refus')
let L = auth.verify2fa(s1.challenge, lastCode(mails)); assert.equal(L.ok, true); ok('bon code → session ouverte')
assert.equal(auth.userFromToken(L.token).email, 'contact@moi-plombier.fr'); ok('session valide')
assert.equal(auth.verify2fa(s1.challenge, lastCode(mails)).ok, false); ok('code de connexion à usage unique')
const row = db.prepare('SELECT token_hash FROM sessions').get(); assert.notEqual(row.token_hash, L.token); ok('jeton de session stocké uniquement sous forme d’empreinte')
assert.ok(!db.prepare('SELECT code_hash FROM login_challenges').all().some((x) => x.code_hash.includes('-'))); ok('codes de connexion stockés uniquement sous forme d’empreinte')

// 5 mauvais codes → défi grillé
s1 = await auth.login('contact@moi-plombier.fr', 'Plomberie2026', { ip: IP })
const good = lastCode(mails)
for (let i = 0; i < 5; i++) auth.verify2fa(s1.challenge, `AAAA-BBBB-CCCC-DDD${'EFGHJ'[i]}`)
assert.equal(auth.verify2fa(s1.challenge, good).ok, false); ok('5 mauvais codes → défi bloqué, même avec le bon code')
// Expiration
s1 = await auth.login('contact@moi-plombier.fr', 'Plomberie2026', { ip: IP })
db.exec(`UPDATE login_challenges SET expires_at = ${Date.now() - 1} WHERE used = 0`)
assert.match(auth.verify2fa(s1.challenge, lastCode(mails)).error, /expiré/); ok('code de connexion expiré (10 min) refusé')
// Renvoi
s1 = await auth.login('contact@moi-plombier.fr', 'Plomberie2026', { ip: IP })
const first = lastCode(mails)
assert.equal((await auth.resend2fa(s1.challenge)).ok, true); const second = lastCode(mails)
assert.notEqual(first, second); assert.equal(auth.verify2fa(s1.challenge, first).ok, false); ok('« Renvoyer le code » : nouveau code, l’ancien ne marche plus')
assert.equal((await auth.resend2fa(s1.challenge)).ok, true); assert.equal((await auth.resend2fa(s1.challenge)).ok, false); ok('2 renvois maximum')
assert.equal(auth.verify2fa(s1.challenge, lastCode(mails)).ok, true); ok('dernier code renvoyé → connexion')

// ---------- SMS ----------
const uid = auth.userFromToken(L.token).id
r = auth.updateTwoFactor(uid, 'mauvais', '06 12 34 56 78', 'sms'); assert.ok(r.errors.current); ok('réglages 2FA : mot de passe actuel exigé')
r = auth.updateTwoFactor(uid, 'Plomberie2026', '', 'sms'); assert.ok(r.errors.channel); ok('SMS sans numéro → refusé')
r = auth.updateTwoFactor(uid, 'Plomberie2026', '12', 'email'); assert.ok(r.errors.phone); ok('numéro invalide → refusé')
r = auth.updateTwoFactor(uid, 'Plomberie2026', '06 12 34 56 78', 'sms'); assert.equal(r.ok, true); assert.equal(r.user.phoneMasked, '•• •• •• 56 78'); ok('canal SMS enregistré (numéro masqué à l’écran)')
s1 = await auth.login('contact@moi-plombier.fr', 'Plomberie2026', { ip: IP })
assert.deepEqual(s1.sentTo, ['•• •• •• 56 78']); assert.equal(sms.at(-1).to, '+33612345678'); assert.match(sms.at(-1).text, CODE_RE); ok('code de connexion envoyé par SMS')
assert.ok(!/stop/i.test(sms.at(-1).text)); ok('SMS sans mention STOP (reste transactionnel)')
assert.equal(auth.verify2fa(s1.challenge, lastCode(sms)).ok, true); ok('code reçu par SMS → connexion')
auth.updateTwoFactor(uid, 'Plomberie2026', '06 12 34 56 78', 'both')
const before = [mails.length, sms.length]
s1 = await auth.login('contact@moi-plombier.fr', 'Plomberie2026', { ip: IP })
assert.equal(s1.sentTo.length, 2); assert.equal(mails.length - before[0], 1); assert.equal(sms.length - before[1], 1); ok('canal « les deux » : même code par email ET par SMS')
assert.equal(lastCode(mails), lastCode(sms)); ok('email et SMS portent le même code')
smsDown = true
s1 = await auth.login('contact@moi-plombier.fr', 'Plomberie2026', { ip: IP })
auth.updateTwoFactor(uid, 'Plomberie2026', '06 12 34 56 78', 'sms')
s1 = await auth.login('contact@moi-plombier.fr', 'Plomberie2026', { ip: IP })
assert.equal(s1.ok, true); assert.deepEqual(s1.sentTo, ['c•••••t@moi-plombier.fr']); ok('panne SMS → repli automatique sur l’email')
smsDown = false
db.exec('DELETE FROM reset_codes')
await auth.forgot('contact@moi-plombier.fr', 'sms'); assert.match(sms.at(-1).text, /réinitialisation/); ok('mot de passe oublié : code envoyé par SMS')
auth.updateTwoFactor(uid, 'Plomberie2026', '', 'email')

// ---------- CAPTCHA « Êtes-vous un humain ? » après 3 échecs ----------
const ip2 = '198.51.100.20'
r = await auth.login('contact@moi-plombier.fr', 'faux-1', { ip: ip2 }); assert.equal(r.captchaRequired, false); ok('1er échec : pas de CAPTCHA')
r = await auth.login('contact@moi-plombier.fr', 'faux-2', { ip: ip2 }); assert.equal(r.captchaRequired, false); ok('2e échec : pas de CAPTCHA')
r = await auth.login('contact@moi-plombier.fr', 'faux-3', { ip: ip2 }); assert.equal(r.captchaRequired, true); assert.equal(r.forgotSuggested, true); ok('3e échec : CAPTCHA demandé + lien de réinitialisation proposé')
r = await auth.login('contact@moi-plombier.fr', 'Plomberie2026', { ip: ip2 }); assert.equal(r.ok, false); assert.equal(r.captchaRequired, true); ok('ensuite, même le BON mot de passe exige le CAPTCHA')
const ch = auth.createCaptcha()
assert.match(ch.prompt, /^Sélectionnez les TROIS /); assert.match(ch.svg, /^<svg/); assert.equal(ch.count, 3); ok(`défi généré : « ${ch.prompt} »`)
r = await auth.login('contact@moi-plombier.fr', 'Plomberie2026', { ip: ip2, captcha: { token: ch.token, answer: [0, 1] } }) // réponse forcément fausse (2 cases)
const wrongOnce = r.ok === false
// On retrouve la bonne réponse en relisant le jeton : seul le serveur connaît la clé, on teste donc toutes les combinaisons sur DES jetons neufs
let solved = null
for (let attempt = 0; attempt < 400 && !solved; attempt++) {
  const t = auth.createCaptcha()
  const combo = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 4, 8], [2, 4, 6]][attempt % 5]
  if (auth.checkCaptcha({ token: t.token, answer: combo })) solved = true
}
assert.ok(solved); ok('une réponse juste est acceptée (vérifiée sur des défis aléatoires)')
const t1 = auth.createCaptcha()
assert.equal(auth.checkCaptcha({ token: t1.token, answer: [0, 1] }), false); ok('réponse incomplète refusée')
assert.equal(auth.checkCaptcha({ token: t1.token.slice(0, -2) + 'xx', answer: [0, 1, 2] }), false); ok('jeton falsifié refusé (signature)')
// usage unique : on rejoue un jeton déjà soumis
let replayOk = false
for (let i = 0; i < 400; i++) {
  const t = auth.createCaptcha(); const combo = [0, 4, 8]
  if (auth.checkCaptcha({ token: t.token, answer: combo })) { replayOk = auth.checkCaptcha({ token: t.token, answer: combo }); break }
}
assert.equal(replayOk, false); ok('un CAPTCHA réussi ne sert qu’une fois (rejeu refusé)')
// Un CAPTCHA juste + bon mot de passe → étape 2
let pass = null
for (let i = 0; i < 600 && !pass; i++) {
  const t = auth.createCaptcha(); const combo = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 4, 8], [2, 4, 6], [1, 4, 7]][i % 6]
  // on ne consomme le jeton qu'une fois, via login
  const out = await auth.login('contact@moi-plombier.fr', 'Plomberie2026', { ip: ip2, captcha: { token: t.token, answer: combo } })
  if (out.ok) pass = out
}
assert.equal(pass?.step, '2fa'); ok('CAPTCHA juste + bon mot de passe → code de vérification envoyé')
assert.equal(auth.verify2fa(pass.challenge, lastCode(mails)).ok, true); ok('connexion réussie → compteur d’échecs remis à zéro')
r = await auth.login('contact@moi-plombier.fr', 'faux', { ip: '192.0.2.99' }); assert.equal(r.captchaRequired, false); ok('après une connexion réussie, plus de CAPTCHA au 1er échec')
assert.ok(wrongOnce); ok('mauvaise réponse au CAPTCHA → connexion refusée')

// Échecs sur un email inexistant : CAPTCHA aussi (par adresse IP)
const ip3 = '192.0.2.50'
for (let i = 0; i < 2; i++) await auth.login('personne@x.fr', 'x', { ip: ip3 })
r = await auth.login('personne@x.fr', 'x', { ip: ip3 }); assert.equal(r.captchaRequired, true); ok('3 échecs sur des comptes inexistants depuis la même IP → CAPTCHA')

// ---------- Blocage après 5 échecs ----------
db.exec('UPDATE users SET failed_logins = 4, locked_until = 0')
const t5 = auth.createCaptcha()
// 5e échec (CAPTCHA requis car ≥ 3) : on force la vérification en passant par un CAPTCHA juste
let blocked = null
for (let i = 0; i < 600 && !blocked; i++) {
  const t = auth.createCaptcha(); const combo = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 4, 8], [2, 4, 6], [1, 4, 7]][i % 6]
  const out = await auth.login('contact@moi-plombier.fr', 'encore-faux', { ip: '192.0.2.77', captcha: { token: t.token, answer: combo } })
  if (/bloqué/.test(out.error || '')) blocked = out
}
assert.ok(blocked); ok('5e échec → compte bloqué 15 min, réinitialisation proposée')
r = await auth.login('contact@moi-plombier.fr', 'Plomberie2026', { ip: '192.0.2.78' }); assert.match(r.error, /Trop de tentatives/); ok('compte bloqué : même le bon mot de passe est refusé')
void t5

// ---------- Réinitialisation → « Mot de passe validé » → se reconnecter ----------
db.exec('DELETE FROM reset_codes')
const sessBefore = auth.verify2fa((await (async () => { db.exec('UPDATE users SET locked_until = 0, failed_logins = 0'); return auth.login('contact@moi-plombier.fr', 'Plomberie2026', { ip: '192.0.2.1' }) })()).challenge, lastCode(mails))
db.exec('UPDATE users SET failed_logins = 4, locked_until = ' + (Date.now() + 9e5))
await auth.forgot('contact@moi-plombier.fr'); const rc = lastCode(mails)
const ipLocked = '192.0.2.77' // l'adresse qui vient d'accumuler les échecs
assert.equal((await auth.login('contact@moi-plombier.fr', 'x', { ip: ipLocked })).captchaRequired, true)
assert.equal(auth.reset('contact@moi-plombier.fr', rc, 'Robinet2027ok', 'Robinet2027ok', { ip: ipLocked }).ok, true); ok('réinitialisation par code → mot de passe validé')
assert.equal(auth.userFromToken(sessBefore.token), null); ok('toutes les anciennes sessions fermées')
r = await fullLogin('contact@moi-plombier.fr', 'Robinet2027ok', { ip: ipLocked }); assert.equal(r.ok, true); ok('depuis le MÊME appareil : blocage et CAPTCHA levés, reconnexion directe (+ code)')

// ---------- Modification du mot de passe connecté ----------
L = r
const L2 = await fullLogin('contact@moi-plombier.fr', 'Robinet2027ok', { ip: '192.0.2.201' })
r = auth.changePassword(uid, L.token, 'mauvais', 'Nouveau2026x', 'Nouveau2026x'); assert.ok(r.errors.current); ok('modification : mot de passe actuel faux refusé')
r = auth.changePassword(uid, L.token, 'Robinet2027ok', 'Nouveau2026x', 'Nouveau2026y'); assert.ok(r.errors.confirm); ok('modification : confirmation différente refusée')
r = auth.changePassword(uid, L.token, 'Robinet2027ok', 'Nouveau2026x', 'Nouveau2026x'); assert.equal(r.ok, true); ok('modification acceptée')
assert.ok(auth.userFromToken(L.token)); assert.equal(auth.userFromToken(L2.token), null); ok('session courante gardée, autres appareils déconnectés')

// ---------- Mots de passe ----------
const ph = db.prepare('SELECT password_hash FROM users').get().password_hash
assert.ok(ph.startsWith('scrypt$') && !ph.includes('Nouveau2026x')); ok('mot de passe haché (scrypt), jamais en clair')

// Le module de dessin est utilisable seul (aperçu, tests visuels)
assert.equal(generateCaptcha().answer.length, 3); ok('générateur de CAPTCHA autonome : 3 bonnes cases sur 9')

console.log(`\n${n} tests OK — authentification`)
