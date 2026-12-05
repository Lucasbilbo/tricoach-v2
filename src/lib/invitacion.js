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

// Tarjeta de invitar en "Hoy": solo cuando ya hay una sesión marcada (el momento en que el producto ha funcionado)
// y salvo que la persona la haya cerrado en los últimos 14 días. Pura salvo por `ahora` y localStorage.
export const CLAVE_CIERRE_HOY = 'invitar_hoy_cerrado'
export function haCompletadoSesion(plan) {
  const sesiones = Array.isArray(plan?.sesiones) ? plan.sesiones : []
  return sesiones.some(s => s?.completada && !['descanso', 'rest'].includes(String(s.tipo || '').toLowerCase()))
}
export function invitacionHoyCerrada(ahora = Date.now()) {
  try {
    const t = Number(localStorage.getItem(CLAVE_CIERRE_HOY))
    return Number.isFinite(t) && t > 0 && ahora - t < 14 * 86400000
  } catch { return false }
}
export function cerrarInvitacionHoy(ahora = Date.now()) {
  try { localStorage.setItem(CLAVE_CIERRE_HOY, String(ahora)) } catch { /* sin localStorage */ }
}
