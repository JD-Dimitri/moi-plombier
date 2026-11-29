import { useId } from 'react'
import { site } from '../config/site.js'

/**
 * Clé plate (outil) dont le manche porte « MOI ».
 * La mâchoire est découpée par un masque SVG ; l'id du masque est unique
 * car le logo apparaît plusieurs fois sur la page (header + footer).
 */
export function KeyBadge({ text, className = '' }) {
  const id = useId().replace(/:/g, '')
  return (
    <svg className={`logo__key ${className}`} viewBox="0 0 112 40" role="img" aria-label={text}>
      <defs>
        <mask id={`jaw-${id}`}>
          <rect width="112" height="40" fill="#fff" />
          {/* mâchoire ouverte (forme d'écrou) */}
          <path d="M-2 12.5H9.5L14 16.5V23.5L9.5 27.5H-2Z" fill="#000" />
          {/* trou de suspension au bout du manche */}
          <circle cx="104" cy="20" r="2.6" fill="#000" />
        </mask>
      </defs>
      <g mask={`url(#jaw-${id})`} fill="#FFC20E">
        <circle cx="17" cy="20" r="17" />
        <path d="M26 10.5 34 9h66a11 11 0 0 1 0 22H34l-8-1.5Z" />
      </g>
      <text x="68" y="27.2" textAnchor="middle" className="logo__key-text">{text}</text>
    </svg>
  )
}

/**
 * Emblème rond « M (clé) P » : M et P tracés en chemins (rendu identique partout,
 * sans dépendre d'une police), clé plate verticale au centre.
 * Même dessin que public/favicon.svg.
 */
export function Emblem({ size = 40, className = '' }) {
  const id = useId().replace(/:/g, '')
  return (
    <svg className={`logo__mark ${className}`} viewBox="0 0 64 64" width={size} height={size} aria-hidden="true">
      <defs>
        <mask id={`em-${id}`}>
          <rect width="64" height="64" fill="#fff" />
          <path d="M29.6 8V15.2L30.8 16.6H33.2L34.4 15.2V8Z" fill="#000" />
          <circle cx="32" cy="47" r="1.5" fill="#000" />
        </mask>
      </defs>
      <circle cx="32" cy="32" r="29.5" fill="#1B1D21" stroke="#FFC20E" strokeWidth="3" />
      <circle cx="32" cy="32" r="25.5" fill="none" stroke="#F28C28" strokeWidth="1" opacity=".7" />
      <path d="M12.5 41V23.5l6 9.5 6-9.5V41" fill="none" stroke="#fff" strokeWidth="3.6" strokeLinejoin="miter" strokeLinecap="square" />
      <path d="M41.5 41V23.5h5.8a5.2 5.2 0 0 1 0 10.4h-5.8" fill="none" stroke="#fff" strokeWidth="3.6" strokeLinejoin="miter" strokeLinecap="square" />
      <g mask={`url(#em-${id})`} fill="#FFC20E">
        <circle cx="32" cy="16.5" r="6.8" />
        <path d="M29.3 21.5h5.4l-.4 25h-4.6Z" />
        <circle cx="32" cy="47" r="3.6" />
      </g>
    </svg>
  )
}

/** Logo « MOI PLOMBIER » : emblème M(clé)P + clé « MOI » + « PLOMBIER ». */
export default function Logo({ compact = false }) {
  const [first, second] = site.brandParts
  return (
    <span className="logo" aria-label={site.brand}>
      <Emblem size={42} />
      {!compact && (
        <span className="logo__text">
          <KeyBadge text={first} />
          <span className="logo__word">{second}</span>
        </span>
      )}
    </span>
  )
}
