/**
 * Espace artisan (privé) : connexion, mot de passe oublié, tableau de bord.
 * Ces pages ne sont pas indexées (noindex + robots.txt) et absentes du sitemap.
 */
import { useEffect, useState } from 'react'
import { site } from '../config/site.js'
import { Link, useRouter } from '../router.jsx'
import Seo from '../components/Seo.jsx'
import Icon from '../components/Icon.jsx'
import { PasswordField, PasswordRules } from '../components/PasswordField.jsx'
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

// ------------------------------------------------------------------
// 1. Connexion  /espace
// ------------------------------------------------------------------
export function Login() {
  const { navigate } = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  // Déjà connecté ? → tableau de bord
  useEffect(() => { api('/auth/me').then((r) => r.ok && navigate('/espace/tableau-de-bord')).catch(() => {}) }, [navigate])

  async function submit(e) {
    e.preventDefault()
    setError('')
    if (!email.trim() || !password) return setError('Renseignez votre email et votre mot de passe.')
    setBusy(true)
    try {
      const r = await api('/auth/login', { email: email.trim(), password })
      if (r.ok) return navigate('/espace/tableau-de-bord')
      setError(r.error || 'Connexion impossible.')
    } catch {
      setError('Serveur injoignable. Réessayez dans un instant.')
    } finally { setBusy(false) }
  }

  return (
    <EspaceLayout title="Connexion">
      <form className="form" onSubmit={submit} noValidate>
        <div className="field">
          <label htmlFor="l-email">Email</label>
          <input id="l-email" type="email" autoComplete="username" inputMode="email" autoCapitalize="none" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <PasswordField label="Mot de passe" value={password} onChange={setPassword} autoComplete="current-password" name="password" />
        {error && <Alert>{error}</Alert>}
        <button className="btn btn--dark btn--block" type="submit" disabled={busy}>{busy ? 'Connexion…' : 'Se connecter'}</button>
        <p className="espace__links">
          <Link to="/espace/mot-de-passe-oublie">Mot de passe oublié ?</Link>
          <span className="muted">Premier accès : utilisez aussi ce lien pour définir votre mot de passe.</span>
        </p>
      </form>
    </EspaceLayout>
  )
}

// ------------------------------------------------------------------
// 2. Mot de passe oublié  /espace/mot-de-passe-oublie
//    Étape 1 : email → envoi du code    Étape 2 : code + mot de passe + confirmation
// ------------------------------------------------------------------
export function Forgot() {
  const { navigate } = useRouter()
  const [step, setStep] = useState(1)
  const [email, setEmail] = useState('')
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
      const r = await api('/auth/forgot', { email: email.trim() })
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
      <EspaceLayout title="Mot de passe enregistré">
        <Alert kind="ok">Votre mot de passe est défini. Vous pouvez vous connecter.</Alert>
        <button className="btn btn--dark btn--block" type="button" onClick={() => navigate('/espace')}>Se connecter</button>
      </EspaceLayout>
    )
  }

  return (
    <EspaceLayout title={step === 1 ? 'Mot de passe oublié' : 'Définir le mot de passe'}>
      {step === 1 ? (
        <form className="form" onSubmit={sendCode} noValidate>
          <p className="muted">Indiquez l’email de votre compte : vous recevrez un code à 16 caractères pour définir un nouveau mot de passe.</p>
          <div className="field">
            <label htmlFor="f-mail">Email</label>
            <input id="f-mail" type="email" autoComplete="username" inputMode="email" autoCapitalize="none" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={errors.email ? 'true' : undefined} />
            {errors.email && <span className="field__error">{errors.email}</span>}
          </div>
          {errors.global && <Alert>{errors.global}</Alert>}
          <button className="btn btn--dark btn--block" type="submit" disabled={busy}>{busy ? 'Envoi…' : 'Recevoir un code'}</button>
          <p className="espace__links">
            <button type="button" className="linklike" onClick={() => { if (email.trim()) { setStep(2); setInfo('') } else setErrors({ email: 'Indiquez d’abord votre email.' }) }}>J’ai déjà un code</button>
            <Link to="/espace">← Retour à la connexion</Link>
          </p>
        </form>
      ) : (
        <form className="form" onSubmit={reset} noValidate>
          {info && <Alert kind="ok">{info} Il est valable 15 minutes. Pensez à vérifier vos spams.</Alert>}
          <div className="field">
            <label htmlFor="f-code">Code alphanumérique</label>
            <input
              id="f-code"
              className="code-input"
              inputMode="text"
              autoComplete="one-time-code"
              autoCapitalize="characters"
              spellCheck="false"
              placeholder="XXXX-XXXX-XXXX-XXXX"
              maxLength={19}
              value={code}
              onChange={(e) => setCode(formatCode(e.target.value))}
              aria-invalid={errors.code ? 'true' : undefined}
            />
            {errors.code && <span className="field__error">{errors.code}</span>}
          </div>
          <PasswordField label="Mot de passe" value={password} onChange={setPassword} autoComplete="new-password" error={errors.password} name="new-password" />
          <PasswordField label="Confirmer le mot de passe" value={confirm} onChange={setConfirm} autoComplete="new-password" error={errors.confirm} name="confirm-password" />
          <PasswordRules password={password} confirm={confirm} />
          {errors.global && <Alert>{errors.global}</Alert>}
          <button className="btn btn--dark btn--block" type="submit" disabled={busy}>{busy ? 'Enregistrement…' : 'Enregistrer le mot de passe'}</button>
          <p className="espace__links">
            <button type="button" className="linklike" onClick={sendCode} disabled={busy}>Renvoyer un code à {email}</button>
            <button type="button" className="linklike" onClick={() => { setStep(1); setErrors({}) }}>Changer d’adresse</button>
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
  const [error, setError] = useState('')

  useEffect(() => {
    api('/auth/me')
      .then((r) => { if (!r.ok) return navigate('/espace'); setUser(r.user) })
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
      {tab === 'securite' && <ChangePassword open />}
    </EspaceLayout>
  )
}
