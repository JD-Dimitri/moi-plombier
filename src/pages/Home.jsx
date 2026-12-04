import { site, delayText } from '../config/site.js'
import { homeTitle, homeDescription } from '../config/head.js'
import { faq } from '../data/content.js'
import Seo from '../components/Seo.jsx'
import Icon from '../components/Icon.jsx'
import CallButtons from '../components/CallButtons.jsx'
import ContactForm from '../components/ContactForm.jsx'
import IdentityCard from '../components/IdentityCard.jsx'
import souriant480 from '../assets/plombier-souriant-480.webp'
import souriant800 from '../assets/plombier-souriant-800.webp'
import souriant1100 from '../assets/plombier-souriant-1100.webp'
import travail640 from '../assets/plombier-intervention-640.webp'
import travail1000 from '../assets/plombier-intervention-1000.webp'
import travail1400 from '../assets/plombier-intervention-1400.webp'
import souriantNuit480 from '../assets/plombier-souriant-nuit-480.webp'
import souriantNuit800 from '../assets/plombier-souriant-nuit-800.webp'
import souriantNuit1100 from '../assets/plombier-souriant-nuit-1100.webp'
import travailNuit640 from '../assets/plombier-intervention-nuit-640.webp'
import travailNuit1000 from '../assets/plombier-intervention-nuit-1000.webp'
import travailNuit1400 from '../assets/plombier-intervention-nuit-1400.webp'
import { useTheme } from '../config/theme.js'

/** Photos de jour et de nuit (le mode nuit affiche la version nocturne). */
const PHOTOS = {
  light: {
    hero: { src: souriant800, srcSet: `${souriant480} 480w, ${souriant800} 800w, ${souriant1100} 1100w`, w: 1421, h: 1107 },
    steps: { src: travail1000, srcSet: `${travail640} 640w, ${travail1000} 1000w, ${travail1400} 1400w`, w: 1536, h: 1024 },
  },
  dark: {
    hero: { src: souriantNuit800, srcSet: `${souriantNuit480} 480w, ${souriantNuit800} 800w, ${souriantNuit1100} 1100w`, w: 1448, h: 1086 },
    steps: { src: travailNuit1000, srcSet: `${travailNuit640} 640w, ${travailNuit1000} 1000w, ${travailNuit1400} 1400w`, w: 1448, h: 1086 },
  },
}
import { SectionHead, Reassurance, ServiceCards, Steps, WhyUs, ZonesPreview, Reviews, Faq } from '../components/Sections.jsx'

export default function Home() {
  const photos = PHOTOS[useTheme()]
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
            <img
              className="hero__photo"
              src={photos.hero.src}
              srcSet={photos.hero.srcSet}
              sizes="(max-width: 860px) 92vw, 560px"
              width={photos.hero.w} height={photos.hero.h}
              alt="Plombier souriant devant un chauffe-eau, clé à molette à la main"
              fetchPriority="high"
            />
            <p className="hero__lead">
              Fuite d’eau, chauffe-eau en panne, WC bouché : mise en sécurité, diagnostic et réparation.
              <strong> {site.promise}.</strong>
            </p>
            <CallButtons size="call-buttons--lg" />
            <p className="hero__delay"><Icon name="clock" size={18} /> {delayText()}.</p>
          </div>

          <div className="hero__side">
          <IdentityCard />
          <aside className="hero__panel" aria-label="En cas d’urgence">
            <div className="panel__head">
              <span className="panel__icon"><Icon name="alert" size={22} /></span>
              <div>
                <p className="panel__title">En attendant notre arrivée</p>
                <p className="panel__sub">Les 4 bons réflexes pour limiter les dégâts</p>
              </div>
            </div>
            <ol className="panel__list">
              {[
                ['valve', 'Fermez la vanne d’arrêt générale'],
                ['zap', 'Coupez l’électricité près de la zone mouillée'],
                ['sponge', 'Épongez et protégez vos affaires'],
                ['camera', 'Prenez des photos pour l’assurance'],
              ].map(([icon, text], i) => (
                <li key={icon}>
                  <span className="panel__step"><Icon name={icon} size={20} /><b>{i + 1}</b></span>
                  <span>{text}</span>
                </li>
              ))}
            </ol>
          </aside>
          </div>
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
          <img
            className="steps__photo"
            src={photos.steps.src}
            srcSet={photos.steps.srcSet}
            sizes="(max-width: 1240px) 92vw, 1180px"
            width={photos.steps.w} height={photos.steps.h}
            alt="Plombier démontant le siphon d’un lavabo avec une pince multiprise"
            loading="lazy" decoding="async"
          />
          <Steps dark />
        </div>
      </section>

      {/* 8. Zones */}
      <section className="section">
        <div className="container">
          <SectionHead kicker="Secteur" title={`Zones d’intervention — ${site.zone.coverage}`} />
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
