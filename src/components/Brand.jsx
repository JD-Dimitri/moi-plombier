import { site } from '../config/site.js'

/** Nom de la marque : « MOI » en jaune, « PLOMBIER » en blanc (fonds sombres). */
export default function Brand({ className = '' }) {
  const [first, second] = site.brandParts
  return (
    <span className={`brand ${className}`} aria-label={site.brand}>
      <span className="brand__first">{first}</span> <span className="brand__second">{second}</span>
    </span>
  )
}
