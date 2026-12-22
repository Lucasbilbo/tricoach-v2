// Respuestas de la «semana de muestra» de la web pública (static/semana.js): llegan a /app como
// ?semana=<deporte>_<nivel>_<dias 1-7>_<m|t>, se guardan aquí (Google recarga la página) y rellenan el onboarding.
const CLAVE = 'tricoach_semana'
const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']
const FORMATO = /^(running|triatlon|hyrox)_(principiante|intermedio|avanzado)_([1-7]{1,7})_([mt])$/

// Pura: null si el código no es válido (nunca se confía en lo que venga en la URL).
export function leerCodigoSemana(codigo) {
  const m = FORMATO.exec(String(codigo || ''))
  if (!m) return null
  const dias = [...new Set(m[3])].map(Number).sort()
  const franja = m[4] === 'm' ? 'mañana' : 'tarde'
  return { deporte: m[1], nivel: m[2], disponibilidad: dias.map(d => `${DIAS[d - 1]} ${franja}`) }
}

export function guardarSemana(codigo) {
  if (!leerCodigoSemana(codigo)) return
  try { localStorage.setItem(CLAVE, codigo) } catch { /* sin localStorage */ }
}

export function codigoSemanaPendiente() {
  try { return localStorage.getItem(CLAVE) || null } catch { return null }
}

export function semanaPendiente() {
  return leerCodigoSemana(codigoSemanaPendiente())
}

export function olvidarSemana() {
  try { localStorage.removeItem(CLAVE) } catch { /* sin localStorage */ }
}
