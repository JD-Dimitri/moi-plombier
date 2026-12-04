import { site, telHref, waHref, mailHref, isPlaceholder, fullAddress } from '../config/site.js'
import { services } from '../data/content.js'
import { Link } from '../router.jsx'
import Icon from './Icon.jsx'
import Logo from './Logo.jsx'
import Brand from './Brand.jsx'

export default function Footer() {
  const year = new Date().getFullYear()
  return (
    <footer className="footer">
      <div className="hazard" aria-hidden="true" />
      <div className="container footer__grid">
        <div className="footer__col">
          <Logo />
          <p className="footer__lead">
            {site.tagline} dans le {site.zone.label}. {site.promise}.
          </p>
          <p className="status status--light">
            <span className="beacon" aria-hidden="true" /> Disponible {site.hours}
          </p>
        </div>

        <div className="footer__col">
          <h2 className="footer__title">Contact</h2>
          <ul className="footer__list">
            <li><a href={telHref()}><Icon name="phone" size={18} /> {site.phone.display}</a></li>
            <li><a href={waHref()} target="_blank" rel="noopener noreferrer"><Icon name="chat" size={18} /> WhatsApp</a></li>
            <li><a href={mailHref()}><Icon name="mail" size={18} /> {site.email}</a></li>
            {!isPlaceholder(site.address.street) && (
              <li><span><Icon name="pin" size={18} /> {fullAddress()}</span></li>
            )}
          </ul>
        </div>

        <div className="footer__col">
          <h2 className="footer__title">Services</h2>
          <ul className="footer__list">
            {services.map((s) => (
              <li key={s.slug}><Link to={`/services/${s.slug}`}><span className="code">{s.code}</span> {s.title}</Link></li>
            ))}
            <li><Link to="/zones">Zones d’intervention</Link></li>
          </ul>
        </div>

        <div className="footer__col">
          <h2 className="footer__title">Informations</h2>
          <ul className="footer__list">
            <li><Link to="/mentions-legales">Mentions légales</Link></li>
            <li><Link to="/politique-de-confidentialite">Politique de confidentialité</Link></li>
            <li><Link to="/conditions-utilisation">Conditions d’utilisation</Link></li>
            <li><Link to="/contact">Contact</Link></li>
            <li><Link to="/espace" rel="nofollow"><Icon name="lock" size={16} /> Espace artisan</Link></li>
          </ul>
        </div>
      </div>

      <div className="footer__bottom">
        <div className="container footer__bottom-inner">
          <span>© {year} <Brand />{!isPlaceholder(site.legalName) ? ` — ${site.legalName}` : ''}</span>
          <span>Site réalisé par <a href={`mailto:${site.developer.email}`}>{site.developer.name}</a></span>
        </div>
      </div>
    </footer>
  )
}

/** Barre d'appel fixe en bas de l'écran (mobile uniquement, via CSS). */
export function MobileCallBar() {
  return (
    <div className="mobile-bar" role="region" aria-label="Contact rapide">
      <a className="mobile-bar__btn mobile-bar__call" href={telHref()}>
        <Icon name="phone" /> Appeler
      </a>
      <a className="mobile-bar__btn mobile-bar__wa" href={waHref()} target="_blank" rel="noopener noreferrer">
        <Icon name="chat" /> WhatsApp
      </a>
    </div>
  )
}
