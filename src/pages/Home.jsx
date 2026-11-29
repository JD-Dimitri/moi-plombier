import { site, delayText } from '../config/site.js'
import { homeTitle, homeDescription } from '../config/head.js'
import { faq } from '../data/content.js'
import Seo from '../components/Seo.jsx'
import Icon from '../components/Icon.jsx'
import CallButtons from '../components/CallButtons.jsx'
import ContactForm from '../components/ContactForm.jsx'
import { SectionHead, Reassurance, ServiceCards, Steps, WhyUs, ZonesPreview, Reviews, Faq } from '../components/Sections.jsx'

export default function Home() {
  return (
    <>
      <Seo title={homeTitle} description={homeDescription} path="/" />

      {/* 3. Hero */}
      <section className="hero">
        <div className="container hero__inner">
          <div className="hero__content">
            <p className="hero__badge"><span className="beacon" aria-hidden="true" /> Intervention rapide · {site.hours}</p>
            <h1 className="h1">
              Plombier d’urgence<br />
              <span className="hl">{site.zone.label}</span>
            </h1>
            <p className="hero__lead">
              Fuite d’eau, chauffe-eau en panne, WC bouché : mise en sécurité, diagnostic et réparation.
              <strong> {site.promise}.</strong>
            </p>
            <CallButtons size="call-buttons--lg" />
            <p className="hero__delay"><Icon name="clock" size={18} /> {delayText()}.</p>
          </div>

          <aside className="hero__panel" aria-label="En cas d’urgence">
            <p className="panel__title"><Icon name="alert" size={20} /> En attendant notre arrivée</p>
            <ol className="panel__list">
              <li>Fermez la vanne d’arrêt générale</li>
              <li>Coupez l’électricité près de la zone mouillée</li>
              <li>Épongez et protégez vos affaires</li>
              <li>Prenez des photos pour l’assurance</li>
            </ol>
          </aside>
        </div>
      </section>

      {/* 4. Réassurance */}
      <Reassurance />

      {/* 5. Services */}
      <section className="section" id="services">
        <div className="container">
          <SectionHead kicker="Nos interventions" title="Services de plomberie" text="Choisissez votre situation pour voir le détail de la prise en charge." />
          <ServiceCards />
        </div>
      </section>

      {/* 6. Pourquoi nous */}
      <section className="section section--alt">
        <div className="container">
          <SectionHead kicker="Pourquoi nous appeler" title={`${site.brand}, l’artisan qui se déplace`} />
          <WhyUs />
        </div>
      </section>

      {/* 7. Déroulé */}
      <section className="section section--dark">
        <div className="container">
          <SectionHead light kicker="Prise en charge" title="Le déroulé d’une intervention" text="Le même protocole à chaque fois, pour que vous sachiez exactement à quoi vous attendre." />
          <Steps dark />
        </div>
      </section>

      {/* 8. Zones */}
      <section className="section">
        <div className="container">
          <SectionHead kicker="Secteur" title={`Zones d’intervention — ${site.zone.label}`} />
          <ZonesPreview />
        </div>
      </section>

      {/* 9. Avis (vrais avis uniquement) */}
      <Reviews />

      {/* 10. FAQ */}
      <section className="section section--alt">
        <div className="container container--narrow">
          <Faq items={faq} />
        </div>
      </section>

      {/* 11. CTA final + formulaire */}
      <section className="section section--dark" id="devis">
        <div className="container devis">
          <div className="devis__intro">
            <SectionHead light kicker="Devis" title="Demandez un devis ou un rappel" text="Décrivez votre besoin : nous vous rappelons pour vous annoncer le prix avant toute intervention." />
            <CallButtons devis={false} />
          </div>
          <div className="devis__form">
            <ContactForm />
          </div>
        </div>
      </section>
    </>
  )
}
