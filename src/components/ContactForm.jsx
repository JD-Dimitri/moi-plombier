import { useRef, useState } from 'react'
import { site, telHref } from '../config/site.js'
import { services } from '../data/content.js'
import { Link } from '../router.jsx'
import Icon from './Icon.jsx'

const PHONE_RE = /^(?:\+33\s?|0033\s?|0)[1-9](?:[\s.-]?\d{2}){4}$/
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

function validate(v) {
  const e = {}
  if (v.nom.trim().length < 2) e.nom = 'Indiquez votre nom.'
  if (v.prenom.trim().length < 2) e.prenom = 'Indiquez votre prénom.'
  if (!PHONE_RE.test(v.telephone.trim())) e.telephone = 'Numéro de téléphone français invalide.'
  if (v.email.trim() && !EMAIL_RE.test(v.email.trim())) e.email = 'Adresse email invalide.'
  if (v.message.trim().length < 10) e.message = 'Décrivez votre besoin en quelques mots (10 caractères minimum).'
  if (!v.consent) e.consent = 'Votre accord est nécessaire pour traiter la demande.'
  return e
}

/** Formulaire de devis → POST /api/contact (Express + SQLite + email). */
export default function ContactForm({ defaultService = '' }) {
  const startedAt = useRef(Date.now())
  const [values, setValues] = useState({
    nom: '', prenom: '', telephone: '', email: '', commune: '', service: defaultService, message: '', consent: false, website: '',
  })
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState('idle') // idle | sending | ok | error

  const set = (k) => (e) => setValues((v) => ({ ...v, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))

  async function onSubmit(e) {
    e.preventDefault()
    const errs = validate(values)
    setErrors(errs)
    if (Object.keys(errs).length) return
    setStatus('sending')
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...values, elapsed: Date.now() - startedAt.current }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.ok) {
        if (data.errors) setErrors(data.errors)
        throw new Error(data.error || 'Erreur')
      }
      setStatus('ok')
    } catch {
      setStatus('error')
    }
  }

  if (status === 'ok') {
    return (
      <div className="form-done" role="status">
        <Icon name="check" size={40} />
        <h3>Demande bien reçue</h3>
        <p>Merci {values.prenom.trim()}. Nous vous rappelons rapidement au {values.telephone}.</p>
        <p className="muted">Urgence en cours ? N’attendez pas : <a href={telHref()}>appelez le {site.phone.display}</a>.</p>
      </div>
    )
  }

  const field = (k) => ({ id: `f-${k}`, 'aria-invalid': errors[k] ? 'true' : undefined, 'aria-describedby': errors[k] ? `e-${k}` : undefined })
  const err = (k) => errors[k] && <span className="field__error" id={`e-${k}`}>{errors[k]}</span>

  return (
    <form className="form" onSubmit={onSubmit} noValidate>
      <div className="form__row form__row--4">
        <div className="field">
          <label htmlFor="f-nom">Nom *</label>
          <input {...field('nom')} name="nom" autoComplete="family-name" maxLength={60} value={values.nom} onChange={set('nom')} />
          {err('nom')}
        </div>
        <div className="field">
          <label htmlFor="f-prenom">Prénom *</label>
          <input {...field('prenom')} name="prenom" autoComplete="given-name" maxLength={60} value={values.prenom} onChange={set('prenom')} />
          {err('prenom')}
        </div>
        <div className="field">
          <label htmlFor="f-telephone">Téléphone *</label>
          <input {...field('telephone')} name="telephone" type="tel" autoComplete="tel" inputMode="tel" maxLength={20} value={values.telephone} onChange={set('telephone')} />
          {err('telephone')}
        </div>
        <div className="field">
          <label htmlFor="f-commune">Commune</label>
          <input {...field('commune')} name="commune" autoComplete="address-level2" maxLength={80} value={values.commune} onChange={set('commune')} />
        </div>
      </div>
      <div className="form__row">
        <div className="field">
          <label htmlFor="f-email">Email</label>
          <input {...field('email')} name="email" type="email" autoComplete="email" maxLength={120} value={values.email} onChange={set('email')} />
          {err('email')}
        </div>
        <div className="field">
          <label htmlFor="f-service">Type d’intervention</label>
          <select {...field('service')} name="service" value={values.service} onChange={set('service')}>
            <option value="">— Choisir —</option>
            {services.map((s) => <option key={s.slug} value={s.title}>{s.title}</option>)}
            <option value="Autre">Autre</option>
          </select>
        </div>
      </div>
      <div className="field">
        <label htmlFor="f-message">Votre besoin *</label>
        <textarea {...field('message')} name="message" rows={3} maxLength={2000} value={values.message} onChange={set('message')} placeholder="Ex. : fuite sous l’évier depuis ce matin, vanne fermée." />
        {err('message')}
      </div>

      {/* Honeypot anti-spam : invisible pour les humains */}
      <div className="hp" aria-hidden="true">
        <label htmlFor="f-website">Ne pas remplir</label>
        <input id="f-website" name="website" tabIndex={-1} autoComplete="off" value={values.website} onChange={set('website')} />
      </div>

      <div className="field field--check">
        <input {...field('consent')} type="checkbox" name="consent" checked={values.consent} onChange={set('consent')} />
        <label htmlFor="f-consent">
          J’accepte que mes données soient utilisées pour traiter ma demande, conformément à la{' '}
          <Link to="/politique-de-confidentialite">politique de confidentialité</Link>. *
        </label>
        {err('consent')}
      </div>

      {status === 'error' && (
        <p className="form__alert" role="alert">
          <Icon name="alert" size={20} /> L’envoi n’a pas abouti. Réessayez, ou appelez directement le{' '}
          <a href={telHref()}>{site.phone.display}</a>.
        </p>
      )}

      <button className="btn btn--call btn--block" type="submit" disabled={status === 'sending'}>
        {status === 'sending' ? 'Envoi en cours…' : 'Envoyer ma demande'}
      </button>
      <p className="form__note">* Champs obligatoires. Pour une urgence, l’appel reste le plus rapide.</p>
    </form>
  )
}
