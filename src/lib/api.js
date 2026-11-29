/** Appels à l'API de l'espace artisan (cookie de session envoyé automatiquement). */
export async function api(path, body) {
  const res = await fetch(`/api${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    credentials: 'same-origin',
    headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const data = await res.json().catch(() => ({}))
  return { status: res.status, ...data, ok: res.ok && data.ok !== false }
}

export const PASSWORD_MIN = 10

/** Mêmes règles que le serveur (server/auth.js), pour un retour immédiat à l'écran. */
export function passwordChecks(password, confirm) {
  return [
    { ok: password.length >= PASSWORD_MIN, label: `${PASSWORD_MIN} caractères minimum` },
    { ok: /[A-Za-zÀ-ÿ]/.test(password) && /\d/.test(password), label: 'Au moins une lettre et un chiffre' },
    { ok: password.length > 0 && password === confirm, label: 'Les deux saisies sont identiques' },
  ]
}

/** Met en forme le code pendant la saisie : majuscules + tirets → XXXX-XXXX-XXXX-XXXX */
export function formatCode(input) {
  const raw = String(input).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 16)
  return raw.match(/.{1,4}/g)?.join('-') ?? ''
}
