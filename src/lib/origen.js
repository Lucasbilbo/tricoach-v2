// De dónde viene cada alta (dic-2026). Se lee UNA vez al abrir la app (parámetros utm_* y página de la que vienes),
// se guarda solo mientras dura la pestaña (sessionStorage; el login con Google recarga la página) y se escribe en
// profiles.origen al crear la cuenta. Si no llegas a registrarte, no se guarda nada. Sin cookies ni identificadores.
const CLAVE = 'tricoach_origen'
const UTM = ['utm_source', 'utm_medium', 'utm_campaign']

const limpiarValor = (v) => String(v || '').toLowerCase().replace(/[^a-z0-9_.-]/g, '').slice(0, 60)

// Pura. `referrer` es document.referrer; `host` es el de la web. Devuelve null si no hay nada que guardar.
// De otra web solo se guarda el dominio; de nuestras páginas, la ruta (sin parámetros): es la página de entrada.
export function construirOrigen({ search = '', referrer = '', host = '', invitacion = false } = {}) {
  const params = new URLSearchParams(search)
  const origen = {}
  for (const k of UTM) {
    const v = limpiarValor(params.get(k))
    if (v) origen[k] = v
  }
  try {
    if (referrer) {
      const u = new URL(referrer)
      if (u.host === host) {
        if (u.pathname && !u.pathname.startsWith('/app')) origen.pagina = u.pathname.slice(0, 80)
      } else {
        origen.ref = u.host.slice(0, 80)
      }
    }
  } catch { /* referrer inválido */ }
  if (invitacion) origen.inv = true
  return Object.keys(origen).length ? origen : null
}

export function recordarOrigen(opciones) {
  try {
    if (sessionStorage.getItem(CLAVE)) return // el primer contacto de la pestaña manda
    const o = construirOrigen(opciones)
    if (o) sessionStorage.setItem(CLAVE, JSON.stringify(o))
  } catch { /* sin sessionStorage */ }
}

export function origenPendiente() {
  try {
    const o = JSON.parse(sessionStorage.getItem(CLAVE) || 'null')
    return o && typeof o === 'object' ? o : null
  } catch { return null }
}

export function olvidarOrigen() {
  try { sessionStorage.removeItem(CLAVE) } catch { /* sin sessionStorage */ }
}
