import { site, telHref, waHref } from '../config/site.js'
import { Link } from '../router.jsx'
import Icon from './Icon.jsx'

/** Trio d'appels à l'action : Appeler / WhatsApp / Devis. */
export default function CallButtons({ devis = true, context = '', size = '' }) {
  return (
    <div className={`call-buttons ${size}`}>
      <a className="btn btn--call" href={telHref()}>
        <Icon name="phone" />
        <span>Appeler <strong>{site.phone.display}</strong></span>
      </a>
      <a className="btn btn--whatsapp" href={waHref(context)} target="_blank" rel="noopener noreferrer">
        <Icon name="chat" />
        <span>WhatsApp</span>
      </a>
      {devis && (
        <Link className="btn btn--ghost" to="/contact#devis">
          <Icon name="file" />
          <span>Demander un devis</span>
        </Link>
      )}
    </div>
  )
}
