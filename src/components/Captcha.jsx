import { forwardRef, useCallback, useEffect, useImperativeHandle, useState } from 'react'
import { Link } from '../router.jsx'
import Icon from './Icon.jsx'
import { api } from '../lib/api.js'

/**
 * « Êtes-vous un humain ? » — affiché à partir du 3e mot de passe erroné.
 * Image du serveur découpée en 9 cases : cliquer les TROIS formes demandées.
 * onChange({ token, answer }) quand 3 cases sont choisies, sinon onChange(null).
 * ref.reload() : nouvelle image (obligatoire après chaque tentative : un défi = un essai).
 */
const Captcha = forwardRef(function Captcha({ onChange }, ref) {
  const [challenge, setChallenge] = useState(null)
  const [picked, setPicked] = useState([])
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setError(''); setPicked([]); onChange?.(null)
    try {
      const r = await api('/auth/captcha')
      if (!r.ok) throw new Error(r.error)
      setChallenge({ token: r.token, prompt: r.prompt, count: r.count, src: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(r.svg)}` })
    } catch { setError('Impossible de charger la vérification. Réessayez.') }
  }, [onChange])

  useEffect(() => { load() }, [load])
  useImperativeHandle(ref, () => ({ reload: load }), [load])

  function toggle(i) {
    if (!challenge) return
    const next = picked.includes(i) ? picked.filter((x) => x !== i) : picked.length < challenge.count ? [...picked, i] : picked
    setPicked(next)
    onChange?.(next.length === challenge.count ? { token: challenge.token, answer: next } : null)
  }

  return (
    <fieldset className="captcha">
      <legend className="captcha__title"><Icon name="shield" size={18} /> Êtes-vous un humain ?</legend>
      {error && <p className="field__error">{error}</p>}
      {challenge && (
        <>
          <p className="captcha__prompt" id="captcha-prompt">{challenge.prompt}</p>
          <div className="captcha__board" role="group" aria-labelledby="captcha-prompt">
            <img className="captcha__img" src={challenge.src} alt="" width="300" height="300" draggable="false" />
            {Array.from({ length: 9 }, (_, i) => (
              <button
                key={i}
                type="button"
                className={`captcha__cell ${picked.includes(i) ? 'is-picked' : ''}`}
                style={{ left: `${(i % 3) * 33.333}%`, top: `${Math.floor(i / 3) * 33.333}%` }}
                aria-pressed={picked.includes(i)}
                aria-label={`Case ${i + 1} (ligne ${Math.floor(i / 3) + 1}, colonne ${(i % 3) + 1})`}
                onClick={() => toggle(i)}
              >
                {picked.includes(i) && <span className="captcha__mark" aria-hidden="true"><Icon name="check" size={18} /></span>}
              </button>
            ))}
          </div>
          <div className="captcha__foot">
            <span className="muted">{picked.length} / {challenge.count} sélectionnée(s)</span>
            <button type="button" className="linklike" onClick={load}>Nouvelle image</button>
          </div>
        </>
      )}
      <p className="captcha__alt muted">
        Vous n’y arrivez pas ? <Link to="/espace/mot-de-passe-oublie">Réinitialisez votre mot de passe</Link> avec un code reçu par SMS ou email.
      </p>
    </fieldset>
  )
})

export default Captcha
