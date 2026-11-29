import { site } from '../config/site.js'
import { Link } from '../router.jsx'
import Seo from '../components/Seo.jsx'
import CallButtons from '../components/CallButtons.jsx'
import { ServiceCards } from '../components/Sections.jsx'

export default function NotFound() {
  return (
    <>
      <Seo title={`Page introuvable | ${site.brand}`} description="Cette page n’existe pas ou a été déplacée." path="/404" noindex />
      <section className="page-hero page-hero--404">
        <div className="container">
          <p className="code-404">404</p>
          <h1 className="h1">Page introuvable</h1>
          <p className="page-hero__lead">Cette page n’existe pas ou a été déplacée. Besoin d’un plombier maintenant ?</p>
          <CallButtons />
          <p><Link to="/" className="link-light">← Retour à l’accueil</Link></p>
        </div>
      </section>
      <section className="section">
        <div className="container"><ServiceCards /></div>
      </section>
    </>
  )
}
