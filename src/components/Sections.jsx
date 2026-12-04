/** Blocs réutilisables des pages (accueil, services, zones). */
import { site, delayText } from '../config/site.js'
import { services, steps, reassurance, whyUs } from '../data/content.js'
import { Link } from '../router.jsx'
import Icon from './Icon.jsx'
import CallButtons from './CallButtons.jsx'

export function SectionHead({ kicker, title, text, light = false }) {
  return (
    <div className={`section-head ${light ? 'section-head--light' : ''}`}>
      {kicker && <p className="kicker">{kicker}</p>}
      <h2 className="h2">{title}</h2>
      {text && <p className="section-head__text">{text}</p>}
    </div>
  )
}

export function Reassurance() {
  return (
    <section className="reassurance" aria-label="Nos engagements">
      <div className="container reassurance__grid">
        {reassurance.map((r) => (
          <div className="reassurance__item" key={r.title}>
            <Icon name={r.icon} size={28} />
            <div>
              <strong>{r.title}</strong>
              <span>{r.text}</span>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

export function ServiceCards({ exclude }) {
  const list = exclude ? services.filter((s) => s.slug !== exclude) : services
  return (
    <div className={`cards cards--${list.length}`}>
      {list.map((s) => (
        <Link key={s.slug} to={`/services/${s.slug}`} className="card">
          <span className="card__code">{s.code}</span>
          <Icon name={s.icon} size={34} className="card__icon" />
          <h3 className="card__title">{s.title}</h3>
          <p className="card__text">{s.short}</p>
          <span className="card__more">Voir le service <Icon name="arrow" size={18} /></span>
        </Link>
      ))}
    </div>
  )
}

export function Steps({ dark = false }) {
  return (
    <ol className={`steps ${dark ? 'steps--dark' : ''}`}>
      {steps.map((s) => (
        <li className="step" key={s.n}>
          <span className="step__n">{s.n}</span>
          <h3 className="step__title">{s.title}</h3>
          <p>{s.text}</p>
        </li>
      ))}
    </ol>
  )
}

export function WhyUs() {
  return (
    <div className="why">
      {whyUs.map((w) => (
        <div className="why__item" key={w.title}>
          <Icon name="check" size={22} />
          <div>
            <h3>{w.title}</h3>
            <p>{w.text}</p>
          </div>
        </div>
      ))}
    </div>
  )
}

/** Zone d'intervention : région + département, sans liste de communes. */
export function ZonesPreview({ link = true }) {
  return (
    <>
      <ul className="zones-area">
        <li><Icon name="pin" size={18} /> {site.zone.region}</li>
        <li><Icon name="pin" size={18} /> dont le {site.zone.label}</li>
      </ul>
      {link && (
        <p className="center">
          <Link to="/zones" className="btn btn--dark">
            Voir les zones d’intervention <Icon name="arrow" size={18} />
          </Link>
        </p>
      )}
    </>
  )
}

/** Avis : uniquement de vrais avis (site.reviews) ou un lien vers la fiche Google. */
export function Reviews() {
  const { reviews, googleReviewsUrl, googleBusinessUrl } = site
  const link = googleReviewsUrl || googleBusinessUrl
  if (!reviews.length && !link) return null // rien à afficher tant qu'il n'y a pas d'avis réels
  return (
    <section className="section" id="avis">
      <div className="container">
        <SectionHead kicker="Avis clients" title="Ils ont fait appel à nous" />
        {reviews.length > 0 && (
          <div className="reviews">
            {reviews.map((r, i) => (
              <figure className="review" key={i}>
                <div className="review__stars" aria-label={`${r.rating} sur 5`}>
                  {Array.from({ length: 5 }, (_, k) => (
                    <Icon key={k} name="star" size={18} className={k < r.rating ? 'is-on' : ''} />
                  ))}
                </div>
                <blockquote>{r.text}</blockquote>
                <figcaption>{r.author}{r.date ? ` — ${r.date}` : ''} · avis Google</figcaption>
              </figure>
            ))}
          </div>
        )}
        {link && (
          <p className="center">
            <a className="btn btn--dark" href={link} target="_blank" rel="noopener noreferrer">
              Voir les avis sur Google <Icon name="arrow" size={18} />
            </a>
          </p>
        )}
      </div>
    </section>
  )
}

export function Faq({ items, title = 'Questions fréquentes' }) {
  return (
    <div className="faq">
      {title && <h2 className="h2 faq__title">{title}</h2>}
      {items.map((f) => (
        <details className="faq__item" key={f.q}>
          <summary>{f.q}<Icon name="chevron" size={20} /></summary>
          <p>{f.a}</p>
        </details>
      ))}
    </div>
  )
}

/** Bandeau d'appel à l'action sombre. */
export function CtaBand({ title = 'Une fuite, une panne ? Appelez maintenant.', context = '' }) {
  return (
    <section className="cta-band">
      <div className="hazard hazard--thin" aria-hidden="true" />
      <div className="container cta-band__inner">
        <div>
          <p className="status status--light"><span className="beacon" aria-hidden="true" /> Disponible {site.hours}</p>
          <h2 className="h2">{title}</h2>
          <p className="muted-light">{site.promise}. {delayText()}.</p>
        </div>
        <CallButtons context={context} />
      </div>
    </section>
  )
}
