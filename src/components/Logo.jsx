import { site } from '../config/site.js'
import logo96 from '../assets/logo-mp-96.webp'
import logo192 from '../assets/logo-mp-192.webp'

/**
 * Emblème rond « MP » (M rouge, P jaune, clé jaune), fond transparent.
 * Source : public/logo-mp-512.png (aussi utilisé par Schema.org).
 * L'image est décorative : le nom de la marque est écrit juste à côté.
 */
export function Emblem({ size = 52, className = '' }) {
  return (
    <img
      className={`logo__mark ${className}`}
      src={logo96}
      srcSet={`${logo96} 96w, ${logo192} 192w`}
      sizes={`${size}px`}
      width={size}
      height={size}
      alt=""
      decoding="async"
    />
  )
}

/** Logo « MOI PLOMBIER » : emblème MP + nom de la marque. */
export default function Logo({ compact = false }) {
  const [first, second] = site.brandParts
  return (
    <span className="logo" aria-label={site.brand}>
      <Emblem />
      {!compact && (
        <span className="logo__text">
          <span className="logo__first">{first}</span>
          <span className="logo__word">{second}</span>
        </span>
      )}
    </span>
  )
}
