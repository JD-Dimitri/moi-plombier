import { useId, useState } from 'react'
import Icon from './Icon.jsx'
import { passwordChecks } from '../lib/api.js'

/** Champ mot de passe avec bouton œil (o) pour afficher / masquer la saisie. */
export function PasswordField({ label, value, onChange, error, autoComplete = 'current-password', name }) {
  const id = useId()
  const [visible, setVisible] = useState(false)
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="pwd">
        <input
          id={id}
          name={name}
          type={visible ? 'text' : 'password'}
          autoComplete={autoComplete}
          autoCapitalize="none"
          spellCheck="false"
          maxLength={200}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error ? `${id}-err` : undefined}
        />
        <button
          type="button"
          className="pwd__toggle"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
          aria-pressed={visible}
          aria-controls={id}
        >
          <Icon name={visible ? 'eyeOff' : 'eye'} size={20} />
        </button>
      </div>
      {error && <span className="field__error" id={`${id}-err`}>{error}</span>}
    </div>
  )
}

/** Liste des règles, cochées en direct pendant la saisie. */
export function PasswordRules({ password, confirm }) {
  return (
    <ul className="pwd-rules" aria-live="polite">
      {passwordChecks(password, confirm).map((c) => (
        <li key={c.label} className={c.ok ? 'is-ok' : ''}>
          <Icon name={c.ok ? 'check' : 'close'} size={16} /> {c.label}
        </li>
      ))}
    </ul>
  )
}
