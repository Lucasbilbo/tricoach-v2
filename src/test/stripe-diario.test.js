// Agregados diarios de Stripe (dic-2026): ventana, MRR, resumen y flujo con la API simulada.
import { describe, it, expect, vi } from 'vitest'
import { createRequire } from 'module'
import { readFileSync } from 'fs'
import { join } from 'path'

const require = createRequire(import.meta.url)
const sd = require('../../netlify/functions/stripe-diario.js')
const raiz = join(__dirname, '../../')

describe('ventanaAyer', () => {
  it('es el día UTC anterior completo', () => {
    const v = sd.ventanaAyer(Date.parse('2026-12-06T06:37:00Z'))
    expect(v.dia).toBe('2026-12-05')
    expect(v.hasta - v.desde).toBe(86400)
    expect(new Date(v.hasta * 1000).toISOString()).toBe('2026-12-06T00:00:00.000Z')
  })
})

const mensual = (unit = 1499) => ({ items: { data: [{ quantity: 1, price: { unit_amount: unit, recurring: { interval: 'month', interval_count: 1 } } }] } })
const anual = (unit = 11900) => ({ items: { data: [{ quantity: 1, price: { unit_amount: unit, recurring: { interval: 'year', interval_count: 1 } } }] } })

describe('mrrDeSuscripcion', () => {
  it('mensual cuenta entero y anual se divide entre 12', () => {
    expect(sd.mrrDeSuscripcion(mensual())).toBe(1499)
    expect(sd.mrrDeSuscripcion(anual())).toBe(Math.round(11900 / 12))
  })
  it('aplica el descuento en porcentaje', () => {
    expect(sd.mrrDeSuscripcion({ ...mensual(1000), discount: { coupon: { percent_off: 50 } } })).toBe(500)
  })
  it('un descuento fijo solo cuenta si es para siempre', () => {
    expect(sd.mrrDeSuscripcion({ ...mensual(1000), discount: { coupon: { amount_off: 300, duration: 'forever' } } })).toBe(700)
    expect(sd.mrrDeSuscripcion({ ...mensual(1000), discount: { coupon: { amount_off: 300, duration: 'once' } } })).toBe(1000)
  })
})

describe('resumir', () => {
  const desde = 1000, hasta = 1000 + 86400
  const datos = sd.resumir({
    desde, hasta,
    cobros: [
      { paid: true, amount: 1499, amount_captured: 1499, amount_refunded: 0, currency: 'eur' },
      { paid: true, amount: 11900, amount_captured: 11900, amount_refunded: 11900, currency: 'eur' },
      { paid: false, amount: 1499, failure_code: 'card_declined' },
    ],
    subs: [
      { status: 'active', created: desde + 10, livemode: true, ...mensual() },
      { status: 'canceled', canceled_at: desde + 20, created: 5, ...mensual() },
      { status: 'trialing', created: 5, ...mensual() },
    ],
  })
  it('cuenta solo cobros pagados y calcula neto', () => {
    expect(datos.cobros).toEqual({ n: 2, bruto: 13399, reembolsado: 11900, neto: 1499, divisa: 'eur' })
  })
  it('cuenta suscripciones por estado, MRR de las que cobran, altas y bajas del día', () => {
    expect(datos.suscripciones).toMatchObject({ vivas: 2, mrr: 1499, altas_dia: 1, bajas_dia: 1, por_estado: { active: 1, canceled: 1, trialing: 1 } })
  })
  it('separa las suscripciones en modo real de las de prueba', () => {
    expect(datos.suscripciones.en_modo_real).toBe(1)
  })
  it('el MRR no cuenta las suscripciones de modo prueba', () => {
    const d = sd.resumir({ desde: 0, hasta: 1, cobros: [], subs: [{ status: 'active', livemode: false, ...mensual() }, { status: 'active', livemode: true, ...mensual() }] })
    expect(d.suscripciones.mrr).toBe(1499)
  })
  it('no contiene ids ni datos de cliente', () => {
    expect(JSON.stringify(datos)).not.toMatch(/cus_|sub_|ch_|@|email/i)
  })
})

function respuesta(data, ok = true, status = 200) { return { ok, status, json: async () => data } }

describe('ejecutar', () => {
  const AHORA = Date.parse('2026-12-06T06:37:00Z')
  const fetchOk = () => vi.fn(async (url) => String(url).includes('/charges')
    ? respuesta({ data: [{ id: 'ch_1', paid: true, amount: 1499, amount_refunded: 0, currency: 'eur' }], has_more: false })
    : respuesta({ data: [{ id: 'sub_1', status: 'active', created: 1, ...mensual() }], has_more: false }))
  it('sin clave no hace nada', async () => {
    expect((await sd.ejecutar({ fetchFn: vi.fn(), db: vi.fn(), env: {}, ahora: AHORA })).cuerpo.pausado).toBe(true)
  })
  it('guarda una fila del día anterior y sustituye la existente', async () => {
    const db = vi.fn(async () => ({ ok: true, status: 201 }))
    const r = await sd.ejecutar({ fetchFn: fetchOk(), db, env: { STRIPE_SECRET_KEY: 'sk_test_x' }, ahora: AHORA })
    expect(r.cuerpo).toEqual({ dia: '2026-12-05', guardado: true })
    expect(db.mock.calls[0][0]).toBe('DELETE')
    expect(db.mock.calls[1][2].datos.cobros.neto).toBe(1499)
  })
  it('diagnóstico no escribe', async () => {
    const db = vi.fn()
    const r = await sd.ejecutar({ fetchFn: fetchOk(), db, env: { STRIPE_SECRET_KEY: 'sk_test_x' }, ahora: AHORA, modo: 'diagnostico' })
    expect(db).not.toHaveBeenCalled()
    expect(r.cuerpo.suscripciones.mrr).toBe(1499)
  })
  it('si Stripe falla, no guarda nada', async () => {
    const db = vi.fn()
    const r = await sd.ejecutar({ fetchFn: vi.fn(async () => respuesta({}, false, 401)), db, env: { STRIPE_SECRET_KEY: 'sk_test_x' }, ahora: AHORA })
    expect(r.status).toBe(502)
    expect(db).not.toHaveBeenCalled()
  })
  it('pagina y marca truncado si hay demasiadas páginas', async () => {
    const f = vi.fn(async () => respuesta({ data: [{ id: 'x', paid: true, amount: 1 }], has_more: true }))
    const r = await sd.ejecutar({ fetchFn: f, db: vi.fn(), env: { STRIPE_SECRET_KEY: 'k' }, ahora: AHORA, modo: 'diagnostico' })
    expect(r.cuerpo.truncado).toBe(true)
  })
  it('no devuelve la clave de Stripe', async () => {
    const r = await sd.ejecutar({ fetchFn: fetchOk(), db: vi.fn(async () => ({ ok: true })), env: { STRIPE_SECRET_KEY: 'sk_test_secreto' }, ahora: AHORA })
    expect(JSON.stringify(r)).not.toContain('sk_test_secreto')
  })
})

describe('configuración', () => {
  it('cron diario y migración que solo crea una tabla nueva', () => {
    expect(readFileSync(join(raiz, 'netlify.toml'), 'utf8')).toMatch(/\[functions\."stripe-diario"\]\s+schedule = "37 6 \* \* \*"/)
    const sql = readFileSync(join(raiz, 'supabase/migrations/018_metricas_stripe.sql'), 'utf8')
    expect(sql).toMatch(/CREATE TABLE IF NOT EXISTS metricas_stripe/)
    expect(sql).not.toMatch(/ALTER TABLE (?!metricas_stripe)|DROP |DELETE |UPDATE /)
  })
})
