// Email único "tu primera sesión te espera" (6-dic-2026): selección, registro anti-repetición, baja y emails apagados.
import { describe, it, expect, vi } from 'vitest'
import { createRequire } from 'module'
import { readFileSync } from 'fs'
import { join } from 'path'

const require = createRequire(import.meta.url)
const F = '../../netlify/functions/'
const ps = require(F + 'primera-sesion.js')
const plantilla = require(F + 'lib/emails-activacion.js')
const leer = r => readFileSync(join(__dirname, '../../', r), 'utf8')

const ID1 = '11111111-1111-4111-8111-111111111111'
const ID2 = '22222222-2222-4222-8222-222222222222'
const ID3 = '33333333-3333-4333-8333-333333333333'
const AHORA = Date.parse('2026-12-10T08:47:00Z')
const ALTA = new Date(AHORA - 60 * 3600000).toISOString()
const sinEsperas = { esperar: async () => {} }

function montar({ enviados = [], planes } = {}) {
  const llamadas = []
  const db = vi.fn(async (m, ruta, cuerpo) => {
    llamadas.push([m, ruta, cuerpo])
    if (m === 'GET' && ruta.startsWith('profiles?')) return { ok: true, data: [ID1, ID2, ID3].map(id => ({ id, email: `${id.slice(0, 2)}@x.com`, nombre: 'Ana', created_at: ALTA })) }
    if (m === 'GET' && ruta.startsWith('plans?')) return { ok: true, data: planes || [
      { user_id: ID1, sesiones: [{ completada: false, tipo: 'Correr' }] },
      { user_id: ID2, sesiones: [{ completada: true, tipo: 'Correr' }] },
    ] }
    if (m === 'GET' && ruta.startsWith('campanas_email?')) return { ok: true, data: enviados.map(user_id => ({ user_id })) }
    return { ok: true, status: 201, data: [] }
  })
  return { db, llamadas }
}

describe('selección', () => {
  it('pide altas de hace 48-72 h con onboarding, sin baja y con email', () => {
    const q = decodeURIComponent(ps.consultaPerfiles(AHORA))
    expect(q).toContain('emails_baja_at=is.null')
    expect(q).toContain('deporte=not.is.null')
    expect(q).toContain('created_at=gt.2026-12-07T08:47:00.000Z')
    expect(q).toContain('created_at=lt.2026-12-08T08:47:00.000Z')
  })
  it('no se solapa con trial-dia3 (que empieza a las 72 h)', () => {
    expect(decodeURIComponent(ps.consultaPerfiles(AHORA))).toContain('created_at=gt.2026-12-07')
  })
  it('descarta ids que no son UUID en la consulta de planes', () => {
    const q = ps.consultaPlanes([ID1, "x') or (1=1"])
    expect(q).toContain(ID1)
    expect(q).not.toContain('1=1')
  })
})

describe('procesar', () => {
  it('escribe solo a quien tiene plan y ninguna sesión marcada', async () => {
    const { db } = montar()
    const enviar = vi.fn(async () => ({ status: 200 }))
    const r = await ps.procesar({ supa: db, enviar, ahora: AHORA, ...sinEsperas })
    expect(r.enviados).toBe(1) // ID1: plan sin marcar. ID2 ya marcó, ID3 no tiene plan
    expect(enviar.mock.calls[0][3]).toEqual({ bajaUserId: ID1 })
    expect(enviar.mock.calls[0][1]).toBe('Tu primera sesión te espera')
  })
  it('reserva antes de enviar y no repite a quien ya lo recibió', async () => {
    const { db, llamadas } = montar({ enviados: [ID1] })
    const enviar = vi.fn(async () => ({ status: 200 }))
    const r = await ps.procesar({ supa: db, enviar, ahora: AHORA, ...sinEsperas })
    expect(r.enviados).toBe(0)
    expect(enviar).not.toHaveBeenCalled()
    expect(llamadas.some(([m, ruta]) => m === 'POST' && ruta === 'campanas_email')).toBe(false)
  })
  it('si Resend falla, devuelve la reserva', async () => {
    const { db, llamadas } = montar()
    const r = await ps.procesar({ supa: db, enviar: async () => ({ status: 500 }), ahora: AHORA, ...sinEsperas })
    expect(r.fallos).toBe(1)
    expect(llamadas.some(([m, ruta]) => m === 'DELETE' && ruta.includes(`user_id=eq.${ID1}`))).toBe(true)
  })
  it('si no puede leer los planes, no envía nada', async () => {
    const db = vi.fn(async (m, ruta) => ruta.startsWith('plans?') ? { ok: false, status: 500 } : montar().db(m, ruta))
    const enviar = vi.fn()
    const r = await ps.procesar({ supa: db, enviar, ahora: AHORA, ...sinEsperas })
    expect(r.error).toBe(true)
    expect(enviar).not.toHaveBeenCalled()
  })
  it('el recuento no envía ni reserva', async () => {
    const { db, llamadas } = montar()
    const r = await ps.procesar({ supa: db, enviar: null, ahora: AHORA, soloContar: true })
    expect(r.pendientes_de_envio).toBe(1)
    expect(llamadas.some(([m]) => m !== 'GET')).toBe(false)
  })
})

describe('plantilla y configuración', () => {
  it('lleva baja en un clic, escapa el nombre y no menciona Strava ni Pro', () => {
    const html = plantilla.buildPrimeraSesionHtml('<b>Ana</b>')
    expect(html).toContain('{{BAJA_URL}}')
    expect(html).not.toContain('<b>Ana</b>')
    expect(html).not.toMatch(/strava|pro\b/i)
  })
  it('respeta EMAILS_ENABLED, el guard de crons y está programada a diario', () => {
    const src = leer('netlify/functions/primera-sesion.js')
    expect(src).toContain('guardScheduled')
    expect(src).toContain('emailsEnabled()')
    expect(leer('netlify.toml')).toMatch(/\[functions\."primera-sesion"\]\s+schedule = "47 8 \* \* \*"/)
  })
})
