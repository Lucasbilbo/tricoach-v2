// Testimonios en el navegador: pregunta al servidor si puede opinar, envía y retira.
// El servidor decide (sesiones marcadas, consentimiento, aprobación manual); aquí solo el cierre de 30 días.
export const CLAVE_CIERRE_TESTIMONIO = 'testimonio_cerrado'
const DIAS_CIERRE = 30

async function llamar(cuerpo) {
  const res = await fetch('/.netlify/functions/testimonio', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(cuerpo),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data?.error || `testimonio ${res.status}`)
  return data
}

export const pedirEstadoTestimonio = (userId) => llamar({ accion: 'estado', userId })
export const enviarTestimonio = (userId, { texto, nombre, consentimiento }) =>
  llamar({ accion: 'enviar', userId, texto, nombre, consentimiento })
export const retirarTestimonio = (userId) => llamar({ accion: 'retirar', userId })

export function testimonioCerrado(ahora = Date.now()) {
  try {
    const t = Number(localStorage.getItem(CLAVE_CIERRE_TESTIMONIO))
    return Number.isFinite(t) && t > 0 && ahora - t < DIAS_CIERRE * 86400000
  } catch { return false }
}
export function cerrarTestimonio(ahora = Date.now()) {
  try { localStorage.setItem(CLAVE_CIERRE_TESTIMONIO, String(ahora)) } catch { /* sin localStorage */ }
}
