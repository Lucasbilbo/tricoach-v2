// Secuencia de emails de la lista de guías (motor B): calendario, reserva, baja y emails apagados.
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createRequire } from 'module'
import { readFileSync } from 'fs'
import { join } from 'path'

const require = createRequire(import.meta.url)
const F = '../../netlify/functions/'
const sq = require(F + 'secuencia-guias.js')
const { buildEmailSecuencia, DIAS } = require(F + 'lib/emails-secuencia.js')
const leer = r => readFileSync(join(__dirname, '../../', r), 'utf8')

const ID = '11111111-1111-4111-8111-111111111111'
const AHORA = Date.parse('2026-12-10T10:07:00Z')
const dias = d => new Date(AHORA - d * 86400000).toISOString()

describe('calendario', () => {
  it('4 emails: día 0, 3, 6 y 10 desde la confirmación', () => {
    expect(DIAS).toEqual([0, 3, 6, 10])
    expect(sq.toca({ secuencia_n: 0, confirmado_at: dias(0) }, AHORA)).toBe(true)
    expect(sq.toca({ secuencia_n: 1, confirmado_at: dias(2), secuencia_ultimo_at: dias(2) }, AHORA)).toBe(false)
    expect(sq.toca({ secuencia_n: 1, confirmado_at: dias(3), secuencia_ultimo_at: dias(3) }, AHORA)).toBe(true)
    expect(sq.toca({ secuencia_n: 4, confirmado_at: dias(30) }, AHORA)).toBe(false)
  })
  it('nunca dos emails en el mismo día', () => {
    expect(sq.toca({ secuencia_n: 1, confirmado_at: dias(9), secuencia_ultimo_at: dias(0.2) }, AHORA)).toBe(false)
  })
  it('la consulta solo pide confirmados', () => {
    expect(sq.consultaCandidatos()).toContain('estado=eq.confirmado')
  })
})

describe('plantillas', () => {
  it('cada email lleva baja, enlace propio y nada de Strava', () => {
    for (let n = 0; n < 4; n++) {
      const m = buildEmailSecuencia(n)
      expect(m.html).toContain('{{BAJA_URL}}')
      expect(m.html).toContain('https://getricoach.com/')
      expect(m.html + m.asunto).not.toMatch(/strava/i)
    }
    expect(buildEmailSecuencia(4)).toBeNull()
  })
})

describe('procesar', () => {
  beforeEach(() => { process.env.INTERNAL_API_SECRET = 'secreto-de-prueba' })
  const base = { ahora: AHORA, esperar: async () => {} }

  it('reserva, envía con enlace de baja firmado y no escribe a quien no toca', async () => {
    const llamadas = []
    const db = vi.fn(async (m, p, b) => {
      llamadas.push([m, p, b])
      if (m === 'GET') return { ok: true, data: [{ id: ID, email: 'a@b.es', secuencia_n: 0, confirmado_at: dias(1) }, { id: '22222222-2222-4222-8222-222222222222', email: 'c@d.es', secuencia_n: 1, confirmado_at: dias(1), secuencia_ultimo_at: dias(1) }] }
      return { ok: true, data: [{ id: ID }] }
    })
    const enviar = vi.fn(async () => ({ status: 200 }))
    const r = await sq.procesar({ ...base, supa: db, enviar })
    expect(r.enviados).toBe(1)
    expect(enviar).toHaveBeenCalledTimes(1)
    expect(enviar.mock.calls[0][3].bajaUrl).toContain('suscripcion?a=baja')
    expect(llamadas[1][1]).toContain('secuencia_n=eq.0')
  })
  it('si otra ejecución ya reservó (sin filas), no envía', async () => {
    const db = async (m) => m === 'GET' ? { ok: true, data: [{ id: ID, email: 'a@b.es', secuencia_n: 0, confirmado_at: dias(1) }] } : { ok: true, data: [] }
    const enviar = vi.fn()
    expect((await sq.procesar({ ...base, supa: db, enviar })).enviados).toBe(0)
    expect(enviar).not.toHaveBeenCalled()
  })
  it('si falla el envío devuelve la reserva', async () => {
    const llamadas = []
    const db = async (m, p, b) => { llamadas.push([m, b]); return m === 'GET' ? { ok: true, data: [{ id: ID, email: 'a@b.es', secuencia_n: 0, confirmado_at: dias(1) }] } : { ok: true, data: [{ id: ID }] } }
    const r = await sq.procesar({ ...base, supa: db, enviar: async () => ({ status: 500 }) })
    expect(r.fallos).toBe(1)
    expect(llamadas.at(-1)[1].secuencia_n).toBe(0)
  })
  it('sin secreto no hay enlace de baja: no se escribe a nadie', async () => {
    delete process.env.INTERNAL_API_SECRET
    const db = async (m) => ({ ok: true, data: [{ id: ID, email: 'a@b.es', secuencia_n: 0, confirmado_at: dias(1) }] })
    const enviar = vi.fn()
    await sq.procesar({ ...base, supa: db, enviar })
    expect(enviar).not.toHaveBeenCalled()
  })
  it('fallo de lectura → error y nada enviado', async () => {
    const enviar = vi.fn()
    expect((await sq.procesar({ ...base, supa: async () => ({ ok: false, status: 500 }), enviar })).error).toBe(true)
  })
})

describe('programación y emails apagados', () => {
  it('está en netlify.toml y exige guardScheduled', () => {
    expect(leer('netlify.toml')).toContain('[functions."secuencia-guias"]')
    expect(leer('netlify/functions/secuencia-guias.js')).toContain('guardScheduled(event)')
  })
  it('con EMAILS_ENABLED distinto de true no hace nada', async () => {
    delete process.env.EMAILS_ENABLED
    process.env.INTERNAL_API_SECRET = 'x'
    const r = await sq.handler({ headers: { 'x-internal-secret': 'x' } })
    expect(JSON.parse(r.body).pausado).toBe(true)
  })
})
