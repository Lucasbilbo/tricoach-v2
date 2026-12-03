// Referidos en el navegador: guarda el código ?inv= hasta que la cuenta nueva termina la
// configuración (el login con Google recarga la página) y entonces lo canjea.
const CLAVE = 'tricoach_inv'
const CODIGO = /^[0-9a-f]{48}$/

export function guardarInvitacion(codigo) {
  if (!CODIGO.test(codigo || '')) return false
  try { localStorage.setItem(CLAVE, codigo); return true } catch { return false }
}

export function invitacionPendiente() {
  try {
    const c = localStorage.getItem(CLAVE)
    return CODIGO.test(c || '') ? c : null
  } catch { return null }
}

export function olvidarInvitacion() {
  try { localStorage.removeItem(CLAVE) } catch { /* sin localStorage */ }
}

async function llamar(cuerpo) {
  const res = await fetch('/.netlify/functions/invitacion', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(cuerpo),
  })
  if (!res.ok) throw new Error(`invitacion ${res.status}`)
  return res.json()
}

export const pedirEnlace = (userId) => llamar({ accion: 'enlace', userId })

// Devuelve el resultado del servidor, o null si no había código o falló la red (se reintenta otro día).
export async function canjearPendiente(userId) {
  const codigo = invitacionPendiente()
  if (!codigo) return null
  try {
    const r = await llamar({ accion: 'canjear', userId, codigo })
    olvidarInvitacion() // cualquier respuesta del servidor es definitiva
    return r
  } catch {
    return null
  }
}
