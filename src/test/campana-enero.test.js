// Campaña de enero (dic-2026): apagada por defecto, solo cuentas activas, una vez por cuenta, baja en un clic.
import { describe, it, expect, vi } from 'vitest'
import { createRequire } from 'module'
import { readFileSync } from 'fs'
import { join } from 'path'

const require = createRequire(import.meta.url)
const F = '../../netlify/functions/'
const c = require(F + 'campana-enero.js')
const { buildOfertaAnualEneroHtml, ASUNTO_ENERO } = require(F + 'lib/emails-campana.js')
const leer = ruta => readFileSync(join(__dirname, '../../', ruta), 'utf8')

const ID1 = '11111111-1111-4111-8111-111111111111'
const ID2 = '22222222-2222-4222-8222-222222222222'
const AHORA = Date.parse('2027-01-12T10:17:00Z')
const RECIENTE = new Date(AHORA - 3 * 86400000).toISOString()

describe('candados', () => {
  it('no tiene schedule en netlify.toml', () => {
    expect(leer('netlify.toml')).not.toMatch(/^\s*\[functions\."campana-enero"\]/m)
  })
  it('exige CAMPANA_ENERO_ENABLED=true', () => {
    expect(c.campanaActiva({})).toBe(false)
    expect(c.campanaActiva({ CAMPANA_ENERO_ENABLED: 'true' })).toBe(true)
  })
  it('solo envía dentro de la ventana de enero', () => {
    expect(c.enVentana(Date.parse('2026-12-10T10:00:00Z'))).toBe(false)
    expect(c.enVentana(AHORA)).toBe(true)
    expect(c.enVentana(Date.parse('2027-01-26T10:00:00Z'))).toBe(false)
  })
  it('el handler sin la variable no envía ni lee nada', async () => {
    process.env.INTERNAL_API_SECRET = 's'
    delete process.env.CAMPANA_ENERO_ENABLED
    const r = await c.handler({ headers: { 'x-internal-secret': 's' }, httpMethod: 'POST' })
    expect(JSON.parse(r.body)).toEqual({ pausado: true })
  })
})

describe('consulta', () => {
  it('pide no Pro, sin baja, con la prueba acabada', () => {
    const q = decodeURIComponent(c.consultaPerfiles(AHORA))
    expect(q).toContain('plan=neq.pro')
    expect(q).toContain('emails_baja_at=is.null')
    expect(q).toContain('deleted_at=is.null')
    expect(q).toContain('trial_ends_at.lt.2027-01-12T10:17:00.000Z')
  })
})

describe('procesar', () => {
  const base = (previos = []) => {
    const llamadas = []
    const db = vi.fn(async (metodo, ruta, cuerpo) => {
      llamadas.push([metodo, ruta, cuerpo])
      if (metodo === 'GET' && ruta.startsWith('campanas_email')) return { ok: true, data: previos }
      if (metodo === 'GET' && ruta.startsWith('profiles')) return { ok: true, data: [
        { id: ID1, email: 'a@x.com', nombre: 'Ana', created_at: RECIENTE },
        { id: ID2, email: 'b@x.com', nombre: 'Beto', created_at: RECIENTE },
        { id: 'no-uuid', email: 'c@x.com', created_at: RECIENTE }] }
      return { ok: true, status: 201 }
    })
    return { db, llamadas }
  }
  it('envía con bajaUserId, reserva antes y no repite a quien ya recibió', async () => {
    const { db, llamadas } = base([{ user_id: ID2 }])
    const enviar = vi.fn(async () => ({ status: 200 }))
    const r = await c.procesar({ supa: db, enviar, ahora: AHORA, esperar: async () => {} })
    expect(r).toMatchObject({ candidatos: 1, enviados: 1, fallos: 0 })
    expect(enviar).toHaveBeenCalledWith('a@x.com', ASUNTO_ENERO, expect.any(String), { bajaUserId: ID1 })
    expect(llamadas.filter(l => l[0] === 'POST')[0][2]).toEqual({ campana: 'oferta-anual-2027-01', user_id: ID1 })
  })
  it('si falla el envío devuelve la reserva', async () => {
    const { db, llamadas } = base()
    const enviar = vi.fn(async () => ({ status: 500 }))
    const r = await c.procesar({ supa: db, enviar, ahora: AHORA, esperar: async () => {} })
    expect(r.fallos).toBe(2)
    expect(llamadas.filter(l => l[0] === 'DELETE')).toHaveLength(2)
  })
  it('si no puede leer los envíos previos, no envía nada', async () => {
    const db = vi.fn(async (m, ruta) => ruta.startsWith('campanas_email') ? { ok: false, status: 404 } : { ok: true, data: [] })
    const enviar = vi.fn()
    const r = await c.procesar({ supa: db, enviar, ahora: AHORA })
    expect(r.error).toBe(true)
    expect(enviar).not.toHaveBeenCalled()
  })
  it('modo recuento no envía ni reserva', async () => {
    const { db, llamadas } = base()
    const r = await c.procesar({ supa: db, enviar: null, ahora: AHORA, soloContar: true })
    expect(r).toMatchObject({ activos: 2, pendientes_de_envio: 2, enviados: 0 })
    expect(llamadas.every(l => l[0] === 'GET')).toBe(true)
  })
})

describe('plantilla', () => {
  const html = buildOfertaAnualEneroHtml('Ana <b>')
  it('lleva baja, precios publicados y escapa el nombre', () => {
    expect(html).toContain('{{BAJA_URL}}')
    expect(html).toContain('14,99 €')
    expect(html).toContain('119 €')
    expect(html).toContain('ahorras 61 €')
    expect(html).not.toContain('<b>')
  })
  it('no menciona Strava ni inventa descuentos', () => {
    expect(html).not.toMatch(/strava|garmin|cupón|descuento|%|ilimitad/i)
  })
})

describe('migración 020', () => {
  it('crea la tabla con RLS y clave por campaña y cuenta', () => {
    const m = leer('supabase/migrations/020_campanas_email.sql')
    expect(m).toContain('PRIMARY KEY (campana, user_id)')
    expect(m).toContain('ENABLE ROW LEVEL SECURITY')
  })
})
