import { site } from '../config/site.js'

/** Logo « MOI PLOMBIER » : « MOI » sur pastille jaune + pictogramme goutte/éclair. */
export default function Logo({ compact = false }) {
  const [first, second] = site.brandParts
  return (
    <span className="logo" aria-label={site.brand}>
      <svg className="logo__mark" viewBox="0 0 40 40" width="36" height="36" aria-hidden="true">
        <path d="M20 3S8 17 8 25a12 12 0 0 0 24 0C32 17 20 3 20 3Z" fill="#FFC20E" />
        <path d="M22 14 15 26h5l-2 9 8-12h-5l1-9Z" fill="#1B1D21" />
      </svg>
      {!compact && (
        <span className="logo__text">
          <span className="logo__pill">{first}</span>
          <span className="logo__word">{second}</span>
        </span>
      )}
    </span>
  )
}
