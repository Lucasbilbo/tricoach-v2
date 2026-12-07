// Lógica pura de la pantalla "Hoy" (retención, 7-dic-2026). Sin efectos: se prueba en hoy.test.js.
import { getFechaSesion } from './fechas'

const DIAS_SEMANA = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']

export function esDescansoSesion(s) {
  const t = String(s?.tipo || '').toLowerCase()
  return t === 'descanso' || t === 'rest'
}

/** Fecha de hoy (YYYY-MM-DD) en la hora del dispositivo: el perfil no guarda zona horaria y
 *  usuarios de Latinoamérica deben ver SU día, no el de Madrid. Sin toISOString (da el día UTC). */
export function hoyLocal(d = new Date()) {
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${dd}`
}

/** Nombre del día de hoy en la hora del dispositivo. */
export function diaHoy(d = new Date()) {
  return DIAS_SEMANA[d.getDay()]
}

/** Sesiones de días ya pasados, no descanso y sin marcar. `descartadas` = claves "planId:dia". */
export function sesionesPendientes(plan, hoy = hoyLocal(), descartadas = []) {
  if (!plan?.id || !plan.semana || !Array.isArray(plan.sesiones)) return []
  return plan.sesiones
    .filter(s => s && s.dia && !esDescansoSesion(s) && !s.completada)
    .filter(s => getFechaSesion(plan.semana, s.dia) < hoy)
    .filter(s => !descartadas.includes(claveDescarte(plan.id, s.dia)))
    .sort((a, b) => getFechaSesion(plan.semana, b.dia).localeCompare(getFechaSesion(plan.semana, a.dia)))
    .slice(0, 2)
}

export function claveDescarte(planId, dia) {
  return `${planId}:${dia}`
}

/** { hechas, total } de sesiones no descanso. */
export function resumenSemana(plan) {
  const activas = (plan?.sesiones || []).filter(s => s && !esDescansoSesion(s))
  return { hechas: activas.filter(s => s.completada).length, total: activas.length }
}

/** Texto de la semana pasada para el botón "crear semana nueva"; null si no hay datos. */
export function textoSemanaPasada(planAnterior) {
  const { hechas, total } = resumenSemana(planAnterior)
  if (!total) return null
  if (hechas === 0) return `La semana pasada no marcaste ninguna de ${total} sesiones. Empezar de nuevo es lo que cuenta.`
  if (hechas === total) return `La semana pasada completaste las ${total} sesiones. Así se construye una temporada.`
  return `La semana pasada completaste ${hechas} de ${total} sesiones.`
}

/** Mensaje de cierre tras marcar la sesión de hoy. */
export function mensajeCierre(plan) {
  const { hechas, total } = resumenSemana(plan)
  if (!total) return null
  if (hechas >= total) return 'Semana completa. Gran trabajo: descansa y prepárate para la siguiente.'
  const quedan = total - hechas
  return `Llevas ${hechas} de ${total} sesiones esta semana. ${quedan === 1 ? 'Te queda 1' : `Te quedan ${quedan}`}.`
}
