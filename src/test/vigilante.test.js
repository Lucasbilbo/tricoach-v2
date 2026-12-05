// Vigilante: detecta las automatizaciones que no han hecho su trabajo.
import { describe, it, expect } from 'vitest'
import { createRequire } from 'module'
const require = createRequire(import.meta.url)
const { evaluar } = require('../../netlify/functions/vigilante.js')

const ahora = Date.parse('2026-12-09T08:00:00Z') // miércoles
const ok = {
  ahora, hoyMadridStr: '2026-12-09', hayToken: true,
  stripeUltimoDia: '2026-12-08',
  semanasMetricas: [{ semana: '2026-11-30', fuente: 'search_console' }, { semana: '2026-11-30', fuente: 'ga4' }],
  lista: [{ fecha: '2026-12-09' }, { fecha: '2026-12-11' }],
}

describe('vigilante.evaluar', () => {
  it('todo bien → sin problemas', () => expect(evaluar(ok)).toEqual([]))
  it('Stripe parado más de 2 días', () => {
    expect(evaluar({ ...ok, stripeUltimoDia: '2026-12-05' }).join()).toContain('Stripe')
    expect(evaluar({ ...ok, stripeUltimoDia: '2026-12-07' })).toEqual([])
  })
  it('Stripe sin datos o ilegible', () => {
    expect(evaluar({ ...ok, stripeUltimoDia: null }).join()).toContain('vacía')
    expect(evaluar({ ...ok, stripeUltimoDia: undefined }).join()).toContain('no se ha podido leer')
  })
  it('falta una fuente de la semana anterior', () => {
    const r = evaluar({ ...ok, semanasMetricas: [{ semana: '2026-11-30', fuente: 'ga4' }] })
    expect(r.length).toBe(1)
    expect(r[0]).toContain('search_console')
  })
  it('el lunes no exige aún la fila de la semana', () => {
    expect(evaluar({ ...ok, ahora: Date.parse('2026-12-07T07:43:00Z'), semanasMetricas: [], stripeUltimoDia: '2026-12-06', hoyMadridStr: '2026-12-07', lista: [{ fecha: '2026-12-07' }] })).toEqual([])
  })
  it('cola de Instagram vacía los próximos 4 días', () => {
    expect(evaluar({ ...ok, lista: [{ fecha: '2026-12-01' }, { fecha: '2026-12-20' }] }).join()).toContain('cola')
  })
  it('hay cola pero falta el token', () => {
    expect(evaluar({ ...ok, hayToken: false }).join()).toContain('INSTAGRAM_TOKEN')
  })
})
