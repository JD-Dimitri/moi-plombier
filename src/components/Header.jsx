import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { site, telHref } from '../config/site.js'
import { services } from '../data/content.js'
import { Link, useRouter } from '../router.jsx'
import Icon from './Icon.jsx'
import ThemeToggle from './ThemeToggle.jsx'
import Logo from './Logo.jsx'

export function TopBar() {
  return (
    <div className="topbar">
      <div className="container topbar__inner">
        <span className="status">
          <span className="beacon" aria-hidden="true" />
          Disponible {site.hours}
        </span>
        <span className="topbar__zone">
          <Icon name="pin" size={16} /> Intervention {site.zone.label}
        </span>
        <a className="topbar__phone" href={telHref()}>
          <Icon name="phone" size={16} /> {site.phone.display}
        </a>
      </div>
    </div>
  )
}

export default function Header() {
  const { path } = useRouter()
  const [open, setOpen] = useState(false)
  const [subOpen, setSubOpen] = useState(false)
  const subRef = useRef(null)
  const toggleMenu = () => setOpen(!open)

  // Ferme les menus à chaque changement de page
  useEffect(() => { setOpen(false); setSubOpen(false) }, [path])

  // Ferme le sous-menu au clic extérieur / touche Échap
  useEffect(() => {
    const onDoc = (e) => { if (subRef.current && !subRef.current.contains(e.target)) setSubOpen(false) }
    const onKey = (e) => { if (e.key === 'Escape') { setSubOpen(false); setOpen(false) } }
    document.addEventListener('click', onDoc)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('click', onDoc); document.removeEventListener('keydown', onKey) }
  }, [])

  // Menu mobile ouvert : on bloque le défilement de la page sous le voile
  useEffect(() => {
    document.body.classList.toggle('menu-open', open)
    return () => document.body.classList.remove('menu-open')
  }, [open])

  const inServices = path.startsWith('/services')

  return (
    <header className="header">
      <div className="container header__inner">
        <Link to="/" className="header__brand" aria-label={`${site.brand} — accueil`}>
          <Logo />
        </Link>

        <nav className={`nav ${open ? 'nav--open' : ''}`} aria-label="Navigation principale">
          <Link to="/" className="nav__link">Accueil</Link>

          <div className={`nav__group ${subOpen ? 'is-open' : ''}`} ref={subRef}>
            <button
              type="button"
              className={`nav__link nav__toggle ${inServices ? 'is-active' : ''}`}
              aria-expanded={subOpen}
              aria-controls="submenu-services"
              onClick={() => setSubOpen((v) => !v)}
            >
              Services <Icon name="chevron" size={16} />
            </button>
            <div className="submenu" id="submenu-services">
              {services.map((s) => (
                <Link key={s.slug} to={`/services/${s.slug}`} className="submenu__link">
                  <span className="code">{s.code}</span> {s.menuTitle}
                </Link>
              ))}
              <Link to="/services" className="submenu__link submenu__all">
                Tous les services <Icon name="arrow" size={16} />
              </Link>
            </div>
          </div>

          <Link to="/zones" className="nav__link">Zones</Link>
          <Link to="/contact" className="nav__link">Contact</Link>
          <ThemeToggle />
        </nav>

        <a className="btn btn--call btn--sm header__call" href={telHref()}>
          <Icon name="phone" size={18} /> <span>Appeler</span>
        </a>

        <button
          type="button"
          className="burger"
          aria-label={open ? 'Fermer le menu' : 'Ouvrir le menu'}
          aria-expanded={open}
          onClick={toggleMenu}
        >
          <Icon name={open ? 'close' : 'menu'} size={26} />
        </button>
      </div>
      <div className="hazard hazard--thin" aria-hidden="true" />
      {/* Voile opaque sous le menu mobile : masque la page, un clic referme */}
      {createPortal(
        <div className={`nav-backdrop ${open ? 'is-visible' : ''}`} aria-hidden="true" onClick={() => setOpen(false)} />,
        document.body,
      )}
    </header>
  )
}
