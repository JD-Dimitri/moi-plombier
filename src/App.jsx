import { useEffect, useRef } from 'react'
import { useRouter } from './router.jsx'
import Header, { TopBar } from './components/Header.jsx'
import Footer, { MobileCallBar } from './components/Footer.jsx'
import Home from './pages/Home.jsx'
import { ServicesIndex, ServiceDetail } from './pages/Services.jsx'
import Zones from './pages/Zones.jsx'
import Contact from './pages/Contact.jsx'
import { MentionsLegales, Confidentialite, Conditions } from './pages/Legal.jsx'
import NotFound from './pages/NotFound.jsx'

const routes = {
  '/': Home,
  '/services': ServicesIndex,
  '/zones': Zones,
  '/contact': Contact,
  '/mentions-legales': MentionsLegales,
  '/politique-de-confidentialite': Confidentialite,
  '/conditions-utilisation': Conditions,
}

function resolve(path) {
  if (routes[path]) return { Page: routes[path], props: {} }
  const m = path.match(/^\/services\/([a-z0-9-]+)$/)
  if (m) return { Page: ServiceDetail, props: { slug: m[1] } }
  return { Page: NotFound, props: {} }
}

export default function App() {
  const { path } = useRouter()
  const { Page, props } = resolve(path)
  const mainRef = useRef(null)
  const first = useRef(true)

  // Accessibilité : focus sur le contenu après chaque navigation
  useEffect(() => {
    if (first.current) { first.current = false; return }
    mainRef.current?.focus({ preventScroll: true })
  }, [path])

  return (
    <>
      <a className="skip-link" href="#contenu">Aller au contenu</a>
      <TopBar />
      <Header />
      <main id="contenu" ref={mainRef} tabIndex={-1}>
        <Page key={path} {...props} />
      </main>
      <Footer />
      <MobileCallBar />
    </>
  )
}
