/**
 * Onglets réservés au SUPER_ADMIN : Contenus du site et Comptes.
 */
import { useEffect, useState } from 'react'
import Icon from '../components/Icon.jsx'
import { api } from '../lib/api.js'
import { FIELDS, GROUPS, FAQ_LIMITS, currentValue } from '../config/overrides.js'
import { faq as currentFaq } from '../data/content.js'

const Alert = ({ kind = 'error', children }) => (
  <p className={`espace__alert espace__alert--${kind}`} role={kind === 'error' ? 'alert' : 'status'}>
    <Icon name={kind === 'error' ? 'alert' : 'check'} size={18} /> {children}
  </p>
)

const toInput = (f, v) => (f.type === 'list' ? (v ?? []).join('\n') : v == null ? '' : String(v).startsWith('[') ? '' : String(v))

// ------------------------------------------------------------------
// Contenus
// ------------------------------------------------------------------
export function ContentEditor() {
  const [values, setValues] = useState(null)
  const [faqItems, setFaqItems] = useState([])
  const [meta, setMeta] = useState(null)
  const [errors, setErrors] = useState({})
  const [msg, setMsg] = useState(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api('/admin/contenus').then((r) => {
      if (!r.ok) return setMsg({ kind: 'error', text: r.error || 'Chargement impossible.' })
      const o = r.overrides || {}
      setValues(Object.fromEntries(FIELDS.map((f) => [f.path, toInput(f, f.path in o ? o[f.path] : currentValue(f.path))])))
      setFaqItems((o.faq ?? currentFaq).map((x) => ({ q: x.q, a: x.a })))
      setMeta({ updatedAt: r.updatedAt, updatedBy: r.updatedBy })
    })
  }, [])

  async function save(e) {
    e.preventDefault()
    setMsg(null)
    setBusy(true)
    const overrides = {}
    for (const f of FIELDS) {
      const v = values[f.path].trim()
      overrides[f.path] = f.type === 'list' ? v.split('\n').map((x) => x.trim()).filter(Boolean) : v
    }
    overrides.faq = faqItems.filter((x) => x.q.trim() || x.a.trim())
    try {
      const r = await api('/admin/contenus', { overrides })
      if (!r.ok) {
        setErrors(r.errors || {})
        return setMsg({ kind: 'error', text: 'Certains champs sont invalides (voir en rouge).' })
      }
      setErrors({})
      setMeta({ updatedAt: Date.now(), updatedBy: 'vous' })
      setMsg({
        kind: 'ok',
        text: r.indexUpdated
          ? 'Enregistré. Le site et les balises SEO sont à jour (rechargez la page pour voir le résultat).'
          : 'Enregistré. Le site est à jour ; les balises SEO d’index.html n’ont pas pu être réécrites (vérifier INDEX_HTML_PATH).',
      })
    } catch { setMsg({ kind: 'error', text: 'Serveur injoignable.' }) } finally { setBusy(false) }
  }

  if (!values) return msg ? <Alert>{msg.text}</Alert> : <p className="muted center">Chargement…</p>

  const setFaq = (i, k, v) => setFaqItems((list) => list.map((x, j) => (j === i ? { ...x, [k]: v } : x)))

  return (
    <form className="form admin-form" onSubmit={save} noValidate>
      <p className="muted">
        Ces informations remplacent celles du code. Un champ vidé reprend la valeur d’origine.
        {meta?.updatedAt && <> Dernière modification : {new Date(meta.updatedAt).toLocaleString('fr-FR')}{meta.updatedBy ? ` par ${meta.updatedBy}` : ''}.</>}
      </p>
      {GROUPS.map((g) => (
        <fieldset key={g} className="admin-group">
          <legend>{g}</legend>
          {FIELDS.filter((f) => f.group === g).map((f) => (
            <div className="field" key={f.path}>
              <label htmlFor={`c-${f.path}`}>{f.label}</label>
              {f.type === 'list' ? (
                <textarea id={`c-${f.path}`} rows={f.path === 'communes' ? 8 : 4} value={values[f.path]} onChange={(e) => setValues((v) => ({ ...v, [f.path]: e.target.value }))} aria-invalid={errors[f.path] ? 'true' : undefined} />
              ) : (
                <input
                  id={`c-${f.path}`}
                  inputMode={f.type === 'number' ? 'decimal' : f.type === 'tel' ? 'tel' : undefined}
                  type={f.type === 'email' ? 'email' : f.type === 'url' ? 'url' : 'text'}
                  placeholder={f.placeholder || f.hint || ''}
                  value={values[f.path]}
                  onChange={(e) => setValues((v) => ({ ...v, [f.path]: e.target.value }))}
                  aria-invalid={errors[f.path] ? 'true' : undefined}
                />
              )}
              {errors[f.path] && <span className="field__error">{errors[f.path]}</span>}
            </div>
          ))}
        </fieldset>
      ))}

      <fieldset className="admin-group">
        <legend>FAQ ({faqItems.length}/{FAQ_LIMITS.maxItems})</legend>
        {faqItems.map((x, i) => (
          <div className="faq-edit" key={i}>
            <div className="field">
              <label htmlFor={`fq-${i}`}>Question {i + 1}</label>
              <input id={`fq-${i}`} maxLength={FAQ_LIMITS.q} value={x.q} onChange={(e) => setFaq(i, 'q', e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor={`fa-${i}`}>Réponse</label>
              <textarea id={`fa-${i}`} rows={3} maxLength={FAQ_LIMITS.a} value={x.a} onChange={(e) => setFaq(i, 'a', e.target.value)} />
            </div>
            <div className="faq-edit__actions">
              <button type="button" className="linklike" disabled={i === 0} onClick={() => setFaqItems((l) => { const c = [...l]; [c[i - 1], c[i]] = [c[i], c[i - 1]]; return c })}>↑ Monter</button>
              <button type="button" className="linklike linklike--danger" onClick={() => setFaqItems((l) => l.filter((_, j) => j !== i))}>Retirer</button>
            </div>
          </div>
        ))}
        {errors.faq && <span className="field__error">{errors.faq}</span>}
        {faqItems.length < FAQ_LIMITS.maxItems && (
          <button type="button" className="btn btn--ghost btn--sm admin-add" onClick={() => setFaqItems((l) => [...l, { q: '', a: '' }])}>+ Ajouter une question</button>
        )}
      </fieldset>

      {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
      <button className="btn btn--dark btn--block admin-save" type="submit" disabled={busy}>{busy ? 'Enregistrement…' : 'Enregistrer les contenus'}</button>
    </form>
  )
}

// ------------------------------------------------------------------
// Comptes
// ------------------------------------------------------------------
export function Accounts() {
  const [list, setList] = useState(null)
  const [me, setMe] = useState(null)
  const [email, setEmail] = useState('')
  const [msg, setMsg] = useState(null)

  const load = () => api('/admin/comptes').then((r) => { if (r.ok) { setList(r.comptes); setMe(r.moi) } else setMsg({ kind: 'error', text: r.error }) })
  useEffect(() => { load() }, [])

  async function act(path, body, confirmText) {
    if (confirmText && !window.confirm(confirmText)) return
    const r = await api(path, body)
    setMsg(r.ok ? { kind: 'ok', text: 'Fait.' } : { kind: 'error', text: r.error || 'Échec.' })
    load()
  }

  async function create(e) {
    e.preventDefault()
    const r = await api('/admin/comptes', { email: email.trim() })
    if (r.ok) { setEmail(''); setMsg({ kind: 'ok', text: 'Compte ARTISAN créé. La personne définit son mot de passe avec « Mot de passe oublié ».' }) }
    else setMsg({ kind: 'error', text: r.error || 'Échec.' })
    load()
  }

  if (!list) return msg ? <Alert>{msg.text}</Alert> : <p className="muted center">Chargement…</p>

  return (
    <div className="accounts">
      <ul className="accounts__list">
        {list.map((u) => (
          <li key={u.id} className={`account ${u.active ? '' : 'is-off'}`}>
            <div className="account__head">
              <strong>{u.email}</strong>
              <span className={`role role--${u.role}`}>{u.role}</span>
            </div>
            <p className="account__meta">
              {u.active ? 'Actif' : 'Désactivé'} · {u.has_password ? 'mot de passe défini' : 'mot de passe à définir'} · {u.sessions} session(s) ouverte(s)
              {u.id === me && ' · vous'}
            </p>
            {u.id !== me && (
              <div className="account__actions">
                <button type="button" className="btn btn--ghost btn--sm" onClick={() => act(`/admin/comptes/${u.id}/actif`, { active: !u.active })}>{u.active ? 'Désactiver' : 'Réactiver'}</button>
                <button type="button" className="btn btn--ghost btn--sm" disabled={!u.sessions} onClick={() => act(`/admin/comptes/${u.id}/deconnecter`, {})}>Déconnecter partout</button>
                {u.role !== 'SUPER_ADMIN' && (
                  <button type="button" className="btn btn--sm btn--danger-link" onClick={() => act(`/admin/comptes/${u.id}/supprimer`, {}, `Supprimer le compte ${u.email} ?`)}>Supprimer</button>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
      <form className="form accounts__new" onSubmit={create} noValidate>
        <div className="field">
          <label htmlFor="new-acc">Nouveau compte ARTISAN (email)</label>
          <input id="new-acc" type="email" inputMode="email" autoCapitalize="none" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <button className="btn btn--dark btn--sm" type="submit">Créer le compte</button>
      </form>
      {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
    </div>
  )
}
