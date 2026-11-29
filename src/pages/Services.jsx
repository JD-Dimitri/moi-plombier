import { site } from '../config/site.js'
import { serviceBySlug } from '../data/content.js'
import { Link } from '../router.jsx'
import Seo from '../components/Seo.jsx'
import Icon from '../components/Icon.jsx'
import CallButtons from '../components/CallButtons.jsx'
import { SectionHead, ServiceCards, Steps, Faq, CtaBand, Reassurance } from '../components/Sections.jsx'
import NotFound from './NotFound.jsx'

export function PageHero({ kicker, title, lead, crumbs = [], children }) {
  return (
    <section className="page-hero">
      <div className="container">
        {crumbs.length > 0 && (
          <nav className="crumbs" aria-label="Fil d’Ariane">
            <Link to="/">Accueil</Link>
            {crumbs.map((c) => (
              <span key={c.label}>
                <span aria-hidden="true"> / </span>
                {c.to ? <Link to={c.to}>{c.label}</Link> : <span aria-current="page">{c.label}</span>}
              </span>
            ))}
          </nav>
        )}
        {kicker && <p className="kicker kicker--light">{kicker}</p>}
        <h1 className="h1">{title}</h1>
        {lead && <p className="page-hero__lead">{lead}</p>}
        {children}
      </div>
    </section>
  )
}

export function ServicesIndex() {
  return (
    <>
      <Seo
        title={`Services de plomberie ${site.zone.name} 24h/24 | ${site.brand}`}
        description={`Plomberie urgence, chauffage et chauffe-eau, canalisation et débouchage, salle de bain : tous nos services dans le ${site.zone.label}. ${site.promise}.`}
        path="/services"
      />
      <PageHero
        kicker="Nos interventions"
        title="Tous les services"
        lead={`Quatre domaines d’intervention, un seul engagement : le prix annoncé avant les travaux, ${site.hours}.`}
        crumbs={[{ label: 'Services' }]}
      >
        <CallButtons />
      </PageHero>
      <Reassurance />
      <section className="section">
        <div className="container"><ServiceCards /></div>
      </section>
      <section className="section section--alt">
        <div className="container">
          <SectionHead kicker="Prise en charge" title="Le déroulé d’une intervention" />
          <Steps />
        </div>
      </section>
      <CtaBand />
    </>
  )
}

export function ServiceDetail({ slug }) {
  const s = serviceBySlug(slug)
  if (!s) return <NotFound />
  return (
    <>
      <Seo title={`${s.seoTitle} | ${site.brand}`} description={s.seoDescription} path={`/services/${s.slug}`} keywords={s.keywords} />
      <PageHero
        kicker={`Service ${s.code} · ${s.title}`}
        title={s.h1}
        lead={s.intro}
        crumbs={[{ label: 'Services', to: '/services' }, { label: s.title }]}
      >
        <CallButtons context={`(${s.title}) `} />
      </PageHero>

      <section className="section">
        <div className="container split">
          <div>
            <SectionHead kicker="Prestations" title="Ce que nous prenons en charge" />
            <ul className="checklist">
              {s.prestations.map((p) => <li key={p}><Icon name="check" size={20} /> {p}</li>)}
            </ul>
          </div>
          <aside className="alert-box">
            <p className="alert-box__title"><Icon name="alert" size={20} /> Les signes qui doivent vous alerter</p>
            <ul>
              {s.signs.map((x) => <li key={x}>{x}</li>)}
            </ul>
          </aside>
        </div>
      </section>

      <section className="section section--dark">
        <div className="container">
          <SectionHead light kicker="Prise en charge" title="Déroulé de l’intervention" text="Diagnostic, prix annoncé avant travaux, réparation, contrôle." />
          <Steps dark />
        </div>
      </section>

      <section className="section section--alt">
        <div className="container container--narrow">
          <Faq items={s.faq} title="Vos questions" />
        </div>
      </section>

      <CtaBand title={`${s.title} : appelez maintenant`} context={`(${s.title}) `} />

      <section className="section">
        <div className="container">
          <SectionHead kicker="Autres services" title="Nous intervenons aussi pour" />
          <ServiceCards exclude={s.slug} />
        </div>
      </section>
    </>
  )
}
