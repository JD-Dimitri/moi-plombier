import { useRef } from 'react'
import { site, isPlaceholder, ownerName, telHref, fullAddress } from '../config/site.js'
import { Link } from '../router.jsx'
import Icon from './Icon.jsx'
import { Emblem } from './Logo.jsx'
import Brand from './Brand.jsx'

/** Une valeur s'affiche seulement si elle est renseignée (jamais de « [À FOURNIR] » à l'écran). */
const filled = (v) => !isPlaceholder(v) && !String(v).includes('[')

function Shield() {
  return (
    <svg className="idcard__shield" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 2L3 7v5c0 5.25 3.75 10.15 9 11.25C17.25 22.15 21 17.25 21 12V7L12 2z" />
    </svg>
  )
}

/**
 * Carte « pièce d'identité » de l'entreprise (hero de l'accueil) :
 * nom, pastille, adresse, et fenêtre « Plus de détails » avec les infos légales.
 * Toutes les valeurs viennent de site.js / « Contenus du site ».
 */
export default function IdentityCard() {
  const dialog = useRef(null)
  const address = filled(site.address.street) && filled(site.address.city) ? fullAddress() : `Intervention en ${site.zone.coverage}`
  const director = site.publicationDirector || ownerName()
  const insurance = filled(site.insurance.company)
    ? `${site.insurance.company}${filled(site.insurance.policyNumber) ? ` — contrat n° ${site.insurance.policyNumber}` : ''}`
    : ''

  const rows = [
    ['Raison sociale', site.legalName],
    ['Site internet', site.domain],
    ['Forme juridique', site.legalForm],
    ['SIREN', site.siren],
    ['SIRET', site.siret],
    ['Code APE', site.ape],
    ['Activité', site.activity],
    ['Adresse du siège', filled(site.address.street) ? fullAddress() : ''],
    ['Téléphone', site.phone.display],
    ['Email', site.email],
    ['Assurance décennale', insurance],
    ['Directeur de la publication', director],
  ].filter(([, v]) => v && filled(v))

  const open = () => dialog.current?.showModal()
  const close = () => dialog.current?.close()

  return (
    <div className="idcard">
      <span className="idcard__watermark" aria-hidden="true"><Shield /></span>
      <div className="idcard__top">
        <span className="idcard__label">Carte professionnelle</span>
        <span className="idcard__badge"><Icon name="check" size={14} /> Artisan assuré</span>
      </div>
      <div className="idcard__main">
        <span className="idcard__avatar"><Emblem size={64} /></span>
        <div className="idcard__id">
          <p className="idcard__name"><Brand /></p>
          <p className="idcard__role">Plombier · Dépannage {site.hours}</p>
        </div>
      </div>
      <p className="idcard__address"><Icon name="pin" size={18} /> {address}</p>
      <button type="button" className="idcard__more" onClick={open} aria-haspopup="dialog">
        Plus de détails sur ce professionnel <Icon name="arrow" size={16} />
      </button>

      <dialog
        ref={dialog}
        className="iddialog"
        aria-labelledby="iddialog-title"
        onClick={(e) => { if (e.target === e.currentTarget) close() }} /* clic sur le fond = fermer */
      >
        <div className="iddialog__inner">
          <div className="idcard__head">
            <span className="idcard__name" id="iddialog-title"><Shield /><Brand /></span>
            <button type="button" className="iddialog__close" onClick={close} aria-label="Fermer">
              <Icon name="close" size={20} />
            </button>
          </div>
          <div className="idcard__line" aria-hidden="true" />
          <dl className="iddialog__list">
            {rows.map(([k, v]) => (
              <div key={k}><dt>{k} :</dt> <dd>{v}</dd></div>
            ))}
          </dl>
          <div className="iddialog__actions">
            {filled(site.phone.display) && site.phone.e164 && (
              <a className="btn btn--call btn--sm" href={telHref()}>Appeler — {site.phone.display}</a>
            )}
            <Link to="/mentions-legales" className="btn btn--sm iddialog__legal" onClick={close}>Mentions légales</Link>
          </div>
        </div>
      </dialog>
    </div>
  )
}
