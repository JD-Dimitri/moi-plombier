import { site, delayText } from '../config/site.js'
import { communes } from '../data/content.js'
import Seo from '../components/Seo.jsx'
import Icon from '../components/Icon.jsx'
import CallButtons from '../components/CallButtons.jsx'
import { CtaBand, SectionHead } from '../components/Sections.jsx'
import { PageHero } from './Services.jsx'

export default function Zones() {
  return (
    <>
      <Seo
        title={`Zones d’intervention — Plombier ${site.zone.label} | ${site.brand}`}
        description={`Plombier 24h/24 dans tout le ${site.zone.label} : ${communes.slice(0, 6).join(', ')} et communes voisines. ${site.promise}.`}
        path="/zones"
      />
      <PageHero
        kicker="Secteur"
        title={`Zones d’intervention : ${site.zone.label}`}
        lead={`Nous intervenons dans tout le ${site.zone.label}, ${site.hours}. ${delayText()}.`}
        crumbs={[{ label: 'Zones d’intervention' }]}
      >
        <CallButtons />
      </PageHero>

      <section className="section">
        <div className="container">
          <SectionHead kicker={site.zone.label} title={`Plombier dans votre commune du ${site.zone.name}`} text="Votre commune n’apparaît pas ? Appelez : nous vous dirons si nous pouvons intervenir." />
          <ul className="communes communes--all">
            {communes.map((c) => <li key={c}><Icon name="pin" size={16} /> {c}</li>)}
          </ul>
        </div>
      </section>

      <CtaBand />
    </>
  )
}
