import { site, delayText } from '../config/site.js'
import Seo from '../components/Seo.jsx'
import CallButtons from '../components/CallButtons.jsx'
import { CtaBand, SectionHead, ZonesPreview } from '../components/Sections.jsx'
import { PageHero } from './Services.jsx'

export default function Zones() {
  return (
    <>
      <Seo
        title={`Zones d’intervention — Plombier ${site.zone.region} et ${site.zone.name} | ${site.brand}`}
        description={`Plombier ${site.hours} en ${site.zone.coverage}. ${site.promise}.`}
        path="/zones"
      />
      <PageHero
        kicker="Secteur"
        title={`Zones d’intervention : ${site.zone.coverage}`}
        lead={`Nous intervenons en ${site.zone.coverage}, ${site.hours}. ${delayText()}.`}
        crumbs={[{ label: 'Zones d’intervention' }]}
      >
        <CallButtons />
      </PageHero>

      <section className="section">
        <div className="container">
          <SectionHead kicker={site.zone.region} title={`Plombier dans votre commune d’${site.zone.region}`} text="Un doute pour votre commune ? Appelez : nous vous disons tout de suite si nous pouvons intervenir." />
          <ZonesPreview link={false} />
        </div>
      </section>

      <CtaBand />
    </>
  )
}
