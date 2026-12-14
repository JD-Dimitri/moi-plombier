/**
 * Espace artisan (privé) : connexion, mot de passe oublié, tableau de bord.
 * Ces pages ne sont pas indexées (noindex + robots.txt) et absentes du sitemap.
 */
import { useEffect, useRef, useState } from 'react'
import { site } from '../config/site.js'
import { Link, useRouter } from '../router.jsx'
import Seo from '../components/Seo.jsx'
import Icon from '../components/Icon.jsx'
import { PasswordField, PasswordRules } from '../components/PasswordField.jsx'
import Captcha from '../components/Captcha.jsx'
import { api, formatCode, passwordChecks } from '../lib/api.js'
import { ContentEditor, Accounts } from './EspaceAdmin.jsx'

function EspaceLayout({ title, children, wide = false }) {
  return (
    <>
      <Seo title={`${title} | Espace artisan ${site.brand}`} description="Espace réservé à l’artisan." path="/espace" noindex />
      <section className="espace">
        <div className={`espace__box ${wide ? 'espace__box--wide' : ''}`}>
          <p className="kicker"><Icon name="lock" size={16} /> Espace artisan</p>
          <h1 className="h2">{title}</h1>
          {children}
        </div>
      </section>
    </>
  )
}

const Alert = ({ kind = 'error', children }) => (
  <p className={`espace__alert espace__alert--${kind}`} role={kind === 'error' ? 'alert' : 'status'}>
    <Icon name={kind === 'error' ? 'alert' : 'check'} size={18} /> {children}
  </p>
)

/** Champ « code de vérification » : 16 caractères, casse conservée, tirets ajoutés seuls. */
function CodeInput({ id, label = 'Code de vérification', value, onChange, error }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        className="code-input"
        inputMode="text"
        autoComplete="one-time-code"
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck="false"
        placeholder="XE53-K2eE-X5xc-Cbe8"
        maxLength={19}
        value={value}
        onChange={(e) => onChange(formatCode(e.target.value))}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={`${id}-hint`}
      />
      <span className="field__hint" id={`${id}-hint`}>16 caractères. Respectez les majuscules et les minuscules.</span>
      {error && <span className="field__error">{error}</span>}
    </div>
  )
}

const ForgotBox = () => (
  <div className="forgot-box">
    <Icon name="lock" size={20} />
    <div>
      <strong>Mot de passe oublié ?</strong>
      <span>Recevez un code de vérification par SMS ou email et choisissez un nouveau mot de passe.</span>
      <Link to="/espace/mot-de-passe-oublie" className="btn btn--ghost btn--sm">Réinitialiser mon mot de passe</Link>
    </div>
  </div>
)

// ------------------------------------------------------------------
// 1. Connexion  /espace
//    Étape 1 : email + mot de passe (+ « Êtes-vous un humain ? » dès le 3e échec)
//    Étape 2 : code reçu par email et/ou SMS (double authentification)
// ------------------------------------------------------------------
export function Login() {
  const { navigate } = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [needCaptcha, setNeedCaptcha] = useState(false)
  const [showForgot, setShowForgot] = useState(false)
  const [captcha, setCaptcha] = useState(null)
  const captchaRef = useRef(null)
  // Étape 2
  const [challenge, setChallenge] = useState(null) // { id, sentTo, minutes }
  const [code, setCode] = useState('')
  const [info, setInfo] = useState('')

  // Déjà connecté ? → tableau de bord
  useEffect(() => { api('/auth/me').then((r) => r.ok && navigate('/espace/tableau-de-bord')).catch(() => {}) }, [navigate])

  async function submitPassword(e) {
    e.preventDefault()
    setError('')
    if (!email.trim() || !password) return setError('Renseignez votre email et votre mot de passe.')
    if (needCaptcha && !captcha) return setError('Sélectionnez les trois formes demandées.')
    setBusy(true)
    try {
      const r = await api('/auth/login', { email: email.trim(), password, captcha: needCaptcha ? captcha : undefined })
      if (r.ok && r.step === '2fa') {
        setChallenge({ id: r.challenge, sentTo: r.sentTo || [], minutes: r.minutes || 10 })
        setCode(''); setInfo(''); return
      }
      setError(r.error || 'Connexion impossible.')
      if (r.forgotSuggested) setShowForgot(true)
      if (r.captchaRequired) { setNeedCaptcha(true); captchaRef.current?.reload() } // un défi = un essai
    } catch {
      setError('Serveur injoignable. Réessayez dans un instant.')
    } finally { setBusy(false) }
  }

  async function submitCode(e) {
    e.preventDefault()
    setError('')
    if (code.replace(/-/g, '').length !== 16) return setError('Le code comporte 16 caractères.')
    setBusy(true)
    try {
      const r = await api('/auth/2fa', { challenge: challenge.id, code })
      if (r.ok) return navigate('/espace/tableau-de-bord')
      setError(r.error || 'Code incorrect.')
      if (/Reconnectez-vous/.test(r.error || '')) { setChallenge(null); setPassword(''); setCode('') }
    } catch { setError('Serveur injoignable.') } finally { setBusy(false) }
  }

  async function resend() {
    setError(''); setInfo('')
    setBusy(true)
    try {
      const r = await api('/auth/2fa/resend', { challenge: challenge.id })
      if (r.ok) { setChallenge((c) => ({ ...c, sentTo: r.sentTo || c.sentTo })); setCode(''); setInfo('Nouveau code envoyé. L’ancien ne fonctionne plus.') }
      else setError(r.error || 'Envoi impossible.')
    } catch { setError('Serveur injoignable.') } finally { setBusy(false) }
  }

  if (challenge) {
    return (
      <EspaceLayout title="Code de vérification">
        <form className="form" onSubmit={submitCode} noValidate>
          <div className="twofa__intro">
            <Icon name="shield" size={28} />
            <p>
              Double authentification : un code vient d’être envoyé à <strong>{challenge.sentTo.join(' et ')}</strong>.
              Il est valable {challenge.minutes} minutes.
            </p>
          </div>
          <CodeInput id="l-code" value={code} onChange={setCode} />
          {info && <Alert kind="ok">{info}</Alert>}
          {error && <Alert>{error}</Alert>}
          <button className="btn btn--dark btn--block" type="submit" disabled={busy}>{busy ? 'Vérification…' : 'Valider le code'}</button>
          <p className="espace__links">
            <button type="button" className="linklike" onClick={resend} disabled={busy}>Renvoyer un code</button>
            <button type="button" className="linklike" onClick={() => { setChallenge(null); setPassword(''); setError('') }}>← Revenir à la connexion</button>
          </p>
        </form>
      </EspaceLayout>
    )
  }

  return (
    <EspaceLayout title="Connexion">
      <form className="form" onSubmit={submitPassword} noValidate>
        <div className="field">
          <label htmlFor="l-email">Email</label>
          <input id="l-email" type="email" autoComplete="username" inputMode="email" autoCapitalize="none" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <PasswordField label="Mot de passe" value={password} onChange={setPassword} autoComplete="current-password" name="password" />
        {needCaptcha && <Captcha ref={captchaRef} onChange={setCaptcha} />}
        {error && <Alert>{error}</Alert>}
        {showForgot && <ForgotBox />}
        <button className="btn btn--dark btn--block" type="submit" disabled={busy}>{busy ? 'Connexion…' : 'Se connecter'}</button>
        <p className="espace__links">
          {!showForgot && <Link to="/espace/mot-de-passe-oublie">Mot de passe oublié ?</Link>}
          <span className="muted">Premier accès : utilisez « Mot de passe oublié » pour définir votre mot de passe.</span>
          <span className="muted espace__2fa-note"><Icon name="shield" size={14} /> Connexion protégée par un code envoyé par email ou SMS.</span>
        </p>
      </form>
    </EspaceLayout>
  )
}

// ------------------------------------------------------------------
// 2. Mot de passe oublié  /espace/mot-de-passe-oublie
//    Étape 1 : email + canal (SMS / email) → code   Étape 2 : code + mot de passe + confirmation
//    Fin : « Mot de passe validé » → se reconnecter
// ------------------------------------------------------------------
export function Forgot() {
  const { navigate } = useRouter()
  const [step, setStep] = useState(1)
  const [email, setEmail] = useState('')
  const [channel, setChannel] = useState('email')
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState({})
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)

  async function sendCode(e) {
    e?.preventDefault()
    setErrors({})
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) return setErrors({ email: 'Adresse email invalide.' })
    setBusy(true)
    try {
      const r = await api('/auth/forgot', { email: email.trim(), channel })
      if (!r.ok) return setErrors({ global: r.error || 'Envoi impossible.' })
      setInfo(r.message || 'Si un compte correspond à cette adresse, un code vient d’être envoyé.')
      setStep(2)
    } catch { setErrors({ global: 'Serveur injoignable.' }) } finally { setBusy(false) }
  }

  async function reset(e) {
    e.preventDefault()
    const errs = {}
    if (code.replace(/-/g, '').length !== 16) errs.code = 'Le code comporte 16 caractères.'
    if (!passwordChecks(password, confirm).slice(0, 2).every((c) => c.ok)) errs.password = 'Le mot de passe ne respecte pas les règles.'
    if (password !== confirm) errs.confirm = 'Les deux mots de passe ne correspondent pas.'
    setErrors(errs)
    if (Object.keys(errs).length) return
    setBusy(true)
    try {
      const r = await api('/auth/reset', { email: email.trim(), code, password, confirm })
      if (r.ok) { setDone(true); return }
      setErrors(r.errors || { global: r.error || 'Échec.' })
    } catch { setErrors({ global: 'Serveur injoignable.' }) } finally { setBusy(false) }
  }

  if (done) {
    return (
      <EspaceLayout title="Mot de passe validé">
        <div className="validated" role="status">
          <span className="validated__icon"><Icon name="check" size={34} /></span>
          <p><strong>Votre nouveau mot de passe est enregistré.</strong></p>
          <p className="muted">Par sécurité, vous avez été déconnecté de tous vos appareils. Reconnectez-vous avec votre nouveau mot de passe : un code de vérification vous sera envoyé.</p>
        </div>
        <button className="btn btn--dark btn--block" type="button" onClick={() => navigate('/espace')}>Vous reconnecter</button>
      </EspaceLayout>
    )
  }

  return (
    <EspaceLayout title={step === 1 ? 'Mot de passe oublié' : 'Nouveau mot de passe'}>
      {step === 1 ? (
        <form className="form" onSubmit={sendCode} noValidate>
          <p className="muted">Indiquez l’email de votre compte : vous recevrez un code de vérification à 16 caractères pour choisir un nouveau mot de passe.</p>
          <div className="field">
            <label htmlFor="f-mail">Email du compte</label>
            <input id="f-mail" type="email" autoComplete="username" inputMode="email" autoCapitalize="none" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={errors.email ? 'true' : undefined} />
            {errors.email && <span className="field__error">{errors.email}</span>}
          </div>
          <fieldset className="choice">
            <legend>Recevoir le code par</legend>
            <label className={`choice__item ${channel === 'email' ? 'is-on' : ''}`}>
              <input type="radio" name="channel" value="email" checked={channel === 'email'} onChange={() => setChannel('email')} />
              <Icon name="mail" size={18} /> Email
            </label>
            <label className={`choice__item ${channel === 'sms' ? 'is-on' : ''}`}>
              <input type="radio" name="channel" value="sms" checked={channel === 'sms'} onChange={() => setChannel('sms')} />
              <Icon name="phone" size={18} /> SMS
            </label>
          </fieldset>
          {channel === 'sms' && <p className="field__hint">Par SMS si un numéro de mobile est enregistré sur votre compte, sinon par email.</p>}
          {errors.global && <Alert>{errors.global}</Alert>}
          <button className="btn btn--dark btn--block" type="submit" disabled={busy}>{busy ? 'Envoi…' : 'Recevoir le code'}</button>
          <p className="espace__links">
            <button type="button" className="linklike" onClick={() => { if (email.trim()) { setStep(2); setInfo('') } else setErrors({ email: 'Indiquez d’abord votre email.' }) }}>J’ai déjà un code</button>
            <Link to="/espace">← Retour à la connexion</Link>
          </p>
        </form>
      ) : (
        <form className="form" onSubmit={reset} noValidate>
          {info && <Alert kind="ok">{info} Il est valable 15 minutes. Pensez à vérifier vos spams.</Alert>}
          <CodeInput id="f-code" label="Code alphanumérique reçu" value={code} onChange={setCode} error={errors.code} />
          <PasswordField label="Mot de passe" value={password} onChange={setPassword} autoComplete="new-password" error={errors.password} name="new-password" />
          <PasswordField label="Confirmer le mot de passe" value={confirm} onChange={setConfirm} autoComplete="new-password" error={errors.confirm} name="confirm-password" />
          <PasswordRules password={password} confirm={confirm} />
          {errors.global && <Alert>{errors.global}</Alert>}
          <button className="btn btn--dark btn--block" type="submit" disabled={busy}>{busy ? 'Enregistrement…' : 'Valider le mot de passe'}</button>
          <p className="espace__links">
            <button type="button" className="linklike" onClick={sendCode} disabled={busy}>Renvoyer un code à {email}</button>
            <button type="button" className="linklike" onClick={() => { setStep(1); setErrors({}) }}>Changer d’adresse ou de canal</button>
          </p>
        </form>
      )}
    </EspaceLayout>
  )
}

// ------------------------------------------------------------------
// 3. Tableau de bord  /espace/tableau-de-bord
// ------------------------------------------------------------------
function ChangePassword({ open: initiallyOpen = false }) {
  const [open, setOpen] = useState(initiallyOpen)
  const [current, setCurrent] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState({})
  const [ok, setOk] = useState(false)
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setOk(false)
    const errs = {}
    if (!current) errs.current = 'Indiquez votre mot de passe actuel.'
    if (!passwordChecks(password, confirm).slice(0, 2).every((c) => c.ok)) errs.password = 'Le mot de passe ne respecte pas les règles.'
    if (password !== confirm) errs.confirm = 'Les deux mots de passe ne correspondent pas.'
    setErrors(errs)
    if (Object.keys(errs).length) return
    setBusy(true)
    try {
      const r = await api('/auth/change-password', { current, password, confirm })
      if (r.ok) { setOk(true); setCurrent(''); setPassword(''); setConfirm(''); return }
      setErrors(r.errors || { global: r.error || 'Échec.' })
    } catch { setErrors({ global: 'Serveur injoignable.' }) } finally { setBusy(false) }
  }

  return (
    <div className="espace__panel">
      <button type="button" className="espace__panel-toggle" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <span><Icon name="lock" size={18} /> Modifier mon mot de passe</span>
        <Icon name="chevron" size={18} />
      </button>
      {open && (
        <form className="form" onSubmit={submit} noValidate>
          <PasswordField label="Mot de passe actuel" value={current} onChange={setCurrent} autoComplete="current-password" error={errors.current} name="current-password" />
          <PasswordField label="Nouveau mot de passe" value={password} onChange={setPassword} autoComplete="new-password" error={errors.password} name="new-password" />
          <PasswordField label="Confirmer" value={confirm} onChange={setConfirm} autoComplete="new-password" error={errors.confirm} name="confirm-password" />
          <PasswordRules password={password} confirm={confirm} />
          {errors.global && <Alert>{errors.global}</Alert>}
          {ok && <Alert kind="ok">Mot de passe modifié. Vos autres appareils ont été déconnectés.</Alert>}
          <button className="btn btn--dark btn--block" type="submit" disabled={busy}>{busy ? 'Enregistrement…' : 'Modifier le mot de passe'}</button>
        </form>
      )}
    </div>
  )
}

/** Réglages de la double authentification : mobile + canal de réception des codes. */
function TwoFactorSettings({ user, smsAvailable, onSaved }) {
  const [current, setCurrent] = useState('')
  const [phone, setPhone] = useState('')
  const [channel, setChannel] = useState(user.twofaChannel || 'email')
  const [errors, setErrors] = useState({})
  const [ok, setOk] = useState(false)
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setOk(false)
    const errs = {}
    if (!current) errs.current = 'Indiquez votre mot de passe actuel.'
    if (channel !== 'email' && !phone.trim()) errs.phone = 'Indiquez votre numéro de mobile.'
    setErrors(errs)
    if (Object.keys(errs).length) return
    setBusy(true)
    try {
      const r = await api('/auth/2fa-settings', { current, phone, channel })
      if (r.ok) { setOk(true); setCurrent(''); setPhone(''); onSaved?.(r.user); return }
      setErrors(r.errors || { global: r.error || 'Échec.' })
    } catch { setErrors({ global: 'Serveur injoignable.' }) } finally { setBusy(false) }
  }

  const options = [['email', 'mail', 'Email'], ['sms', 'phone', 'SMS'], ['both', 'shield', 'Email + SMS']]
  return (
    <div className="espace__panel twofa-settings">
      <h2 className="espace__panel-title"><Icon name="shield" size={18} /> Double authentification</h2>
      <p className="muted">
        À chaque connexion, un code à 16 caractères est envoyé à : <strong>{user.twofaChannel === 'email' ? user.email : user.twofaChannel === 'sms' ? user.phoneMasked : `${user.email} et ${user.phoneMasked}`}</strong>.
        {user.phoneMasked ? ` Mobile enregistré : ${user.phoneMasked}.` : ' Aucun mobile enregistré.'}
      </p>
      {!smsAvailable && <p className="field__hint">L’envoi de SMS n’est pas encore activé sur le serveur : les codes partent par email en attendant.</p>}
      <form className="form" onSubmit={submit} noValidate>
        <fieldset className="choice">
          <legend>Recevoir mes codes par</legend>
          {options.map(([k, icon, label]) => (
            <label key={k} className={`choice__item ${channel === k ? 'is-on' : ''}`}>
              <input type="radio" name="twofa" value={k} checked={channel === k} onChange={() => setChannel(k)} />
              <Icon name={icon} size={18} /> {label}
            </label>
          ))}
          {errors.channel && <span className="field__error">{errors.channel}</span>}
        </fieldset>
        <div className="field">
          <label htmlFor="tf-phone">Numéro de mobile {channel === 'email' ? '(facultatif, laisser vide pour le retirer)' : ''}</label>
          <input id="tf-phone" type="tel" inputMode="tel" autoComplete="tel" placeholder={user.phoneMasked || '06 12 34 56 78'} value={phone} onChange={(e) => setPhone(e.target.value)} aria-invalid={errors.phone ? 'true' : undefined} />
          {errors.phone && <span className="field__error">{errors.phone}</span>}
        </div>
        <PasswordField label="Mot de passe actuel (pour confirmer)" value={current} onChange={setCurrent} autoComplete="current-password" error={errors.current} name="tf-current" />
        {errors.global && <Alert>{errors.global}</Alert>}
        {ok && <Alert kind="ok">Réglages enregistrés. Ils s’appliquent dès la prochaine connexion.</Alert>}
        <button className="btn btn--dark btn--block" type="submit" disabled={busy}>{busy ? 'Enregistrement…' : 'Enregistrer'}</button>
      </form>
    </div>
  )
}

const fmtDate = (s) => {
  const d = new Date(String(s).replace(' ', 'T') + (String(s).includes('Z') ? '' : 'Z'))
  return isNaN(d) ? s : d.toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })
}

function ReplyBox({ demande, onSent }) {
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  if (!demande.email) {
    return <p className="reply__none muted">Pas d’email laissé par le client : répondez par téléphone ou WhatsApp.</p>
  }
  if (!open) {
    return <button type="button" className="btn btn--dark btn--sm" onClick={() => setOpen(true)}><Icon name="mail" size={16} /> Répondre par email</button>
  }
  async function send(e) {
    e.preventDefault()
    setErr('')
    if (text.trim().length < 2) return setErr('Écrivez votre message.')
    setBusy(true)
    try {
      const r = await api(`/admin/demandes/${demande.id}/repondre`, { message: text })
      if (!r.ok) return setErr(r.error || 'Envoi impossible.')
      setText(''); setOpen(false); onSent()
    } catch { setErr('Serveur injoignable.') } finally { setBusy(false) }
  }
  return (
    <form className="reply" onSubmit={send} noValidate>
      <label htmlFor={`r-${demande.id}`}>Réponse à {demande.nom} <span className="muted">({demande.email})</span></label>
      <textarea id={`r-${demande.id}`} rows={5} maxLength={5000} value={text} onChange={(e) => setText(e.target.value)} placeholder="Bonjour, je peux passer aujourd’hui à…" autoFocus />
      <p className="muted reply__hint">« Bonjour {demande.nom}, » et votre signature sont ajoutés automatiquement, avec le rappel de sa demande.</p>
      {err && <Alert>{err}</Alert>}
      <div className="reply__actions">
        <button type="submit" className="btn btn--call btn--sm" disabled={busy}>{busy ? 'Envoi…' : 'Envoyer la réponse'}</button>
        <button type="button" className="linklike" onClick={() => setOpen(false)}>Annuler</button>
      </div>
    </form>
  )
}

function Demandes() {
  const { navigate } = useRouter()
  const [demandes, setDemandes] = useState(null)
  const [filter, setFilter] = useState('nouvelle')
  const [error, setError] = useState('')

  const load = async () => {
    try {
      const r = await api('/admin/demandes')
      if (r.status === 401) return navigate('/espace')
      if (!r.ok) return setError(r.error || 'Chargement impossible.')
      setDemandes(r.demandes)
    } catch { setError('Serveur injoignable.') }
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load() }, [])

  async function setStatut(id, statut) {
    const r = await api(`/admin/demandes/${id}/statut`, { statut })
    if (r.ok) setDemandes((list) => list.map((d) => (d.id === id ? { ...d, statut } : d)))
  }
  async function remove(id) {
    if (!window.confirm('Supprimer définitivement cette demande et ses réponses ?')) return
    const r = await api(`/admin/demandes/${id}/supprimer`, {})
    if (r.ok) setDemandes((list) => list.filter((d) => d.id !== id))
  }

  const counts = { nouvelle: 0, traitee: 0 }
  demandes?.forEach((d) => { counts[d.statut] = (counts[d.statut] || 0) + 1 })
  const shown = demandes?.filter((d) => filter === 'toutes' || d.statut === filter) ?? []

  return (
    <>
      <div className="tabs tabs--sub" role="tablist" aria-label="Filtrer les demandes">
        {[['nouvelle', `Nouvelles (${counts.nouvelle})`], ['traitee', `Traitées (${counts.traitee})`], ['toutes', `Toutes (${demandes?.length ?? 0})`]].map(([k, l]) => (
          <button key={k} type="button" role="tab" aria-selected={filter === k} className={`tab ${filter === k ? 'is-active' : ''}`} onClick={() => setFilter(k)}>{l}</button>
        ))}
      </div>
      {error && <Alert>{error}</Alert>}
      {demandes === null ? <p className="muted center">Chargement…</p> : shown.length === 0 ? (
        <p className="muted center espace__empty">Aucune demande ici pour le moment.</p>
      ) : (
        <ul className="demandes">
          {shown.map((d) => (
            <li key={d.id} className={`demande ${d.statut === 'traitee' ? 'is-done' : ''}`}>
              <div className="demande__head">
                <strong>{d.nom}</strong>
                <span className="demande__date">{fmtDate(d.created_at)}</span>
              </div>
              <p className="demande__meta">
                {d.service && <span className="tag">{d.service}</span>}
                {d.commune && <span><Icon name="pin" size={14} /> {d.commune}</span>}
                {d.email && <span><Icon name="mail" size={14} /> {d.email}</span>}
              </p>
              <p className="demande__msg">{d.message}</p>

              {d.reponses?.length > 0 && (
                <ul className="thread" aria-label="Réponses envoyées">
                  {d.reponses.map((r) => (
                    <li key={r.id} className={`thread__item ${r.envoye ? '' : 'is-failed'}`}>
                      <span className="thread__meta">
                        {r.envoye ? '✓ Envoyée' : '✗ Non envoyée'} · {new Date(r.created_at).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })} · {r.auteur}
                      </span>
                      <span className="thread__msg">{r.message}</span>
                    </li>
                  ))}
                </ul>
              )}

              <div className="demande__actions">
                <ReplyBox demande={d} onSent={load} />
                <a className="btn btn--call btn--sm" href={`tel:${d.telephone.replace(/[^\d+]/g, '')}`}><Icon name="phone" size={16} /> {d.telephone}</a>
                {d.statut === 'traitee'
                  ? <button type="button" className="btn btn--ghost btn--sm" onClick={() => setStatut(d.id, 'nouvelle')}>Remettre en nouvelle</button>
                  : <button type="button" className="btn btn--ghost btn--sm" onClick={() => setStatut(d.id, 'traitee')}><Icon name="check" size={16} /> Marquer traitée</button>}
                <button type="button" className="btn btn--sm btn--danger-link" onClick={() => remove(d.id)}>Supprimer</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

export function Dashboard() {
  const { navigate } = useRouter()
  const [user, setUser] = useState(null)
  const [tab, setTab] = useState('demandes')
  const [smsAvailable, setSmsAvailable] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    api('/auth/me')
      .then((r) => { if (!r.ok) return navigate('/espace'); setUser(r.user); setSmsAvailable(Boolean(r.smsAvailable)) })
      .catch(() => setError('Serveur injoignable.'))
  }, [navigate])

  async function logout() {
    await api('/auth/logout', {}).catch(() => {})
    navigate('/espace')
  }

  if (!user) return <EspaceLayout title="Chargement…">{error && <Alert>{error}</Alert>}</EspaceLayout>

  const isSuper = user.role === 'SUPER_ADMIN'
  const tabs = [['demandes', 'Demandes'], ...(isSuper ? [['contenus', 'Contenus du site'], ['comptes', 'Comptes']] : []), ['securite', 'Mot de passe']]

  return (
    <EspaceLayout title="Tableau de bord" wide>
      <div className="espace__bar">
        <span className="muted">
          Connecté : <strong>{user.email}</strong> <span className={`role role--${user.role}`}>{user.role}</span>
        </span>
        <button type="button" className="btn btn--ghost btn--sm" onClick={logout}><Icon name="logout" size={16} /> Déconnexion</button>
      </div>

      <div className="tabs tabs--main" role="tablist" aria-label="Sections de l’espace">
        {tabs.map(([k, l]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} className={`tab ${tab === k ? 'is-active' : ''}`} onClick={() => setTab(k)}>{l}</button>
        ))}
      </div>

      {tab === 'demandes' && <Demandes />}
      {tab === 'contenus' && isSuper && <ContentEditor />}
      {tab === 'comptes' && isSuper && <Accounts />}
      {tab === 'securite' && (
        <>
          <ChangePassword open />
          <TwoFactorSettings user={user} smsAvailable={smsAvailable} onSaved={(u) => setUser((prev) => ({ ...prev, ...u }))} />
        </>
      )}
    </EspaceLayout>
  )
}
