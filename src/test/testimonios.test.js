// Testimonios reales (dic-2026): solo con sesiones marcadas, con consentimiento, aprobación manual y nada personal en lo público.
import { describe, it, expect, vi, afterEach } from 'vitest'
import { createRequire } from 'module'
import { readFileSync } from 'fs'
import { join } from 'path'

const require = createRequire(import.meta.url)
const F = '../../netlify/functions/'
const lib = require(F + 'lib/testimonios.js')
const fn = require(F + 'testimonio.js')
const pub = require(F + 'testimonios-publicos.js')
const leer = r => readFileSync(join(__dirname, '../..', r), 'utf8')
const ID = '11111111-1111-4111-8111-111111111111'
afterEach(() => vi.unstubAllGlobals())

const plan = n => [{ sesiones: [...Array(n).fill({ tipo: 'Correr', completada: true }), { tipo: 'Descanso', completada: true }, { tipo: 'Bici', completada: false }] }]

describe('lógica', () => {
  it('cuenta solo sesiones marcadas que no son descanso', () => {
    expect(lib.contarSesiones(plan(3))).toBe(3)
    expect(lib.contarSesiones(null)).toBe(0)
  })
  it('exige consentimiento y longitud, limpia el texto', () => {
    expect(lib.validar({ texto: 'Me ha ayudado muchísimo con el plan', consentimiento: false }).ok).toBe(false)
    expect(lib.validar({ texto: 'corto', consentimiento: true }).ok).toBe(false)
    expect(lib.validar({ texto: 'x'.repeat(601), consentimiento: true }).ok).toBe(false)
    const v = lib.validar({ texto: '  Me ha <b>ayudado</b>\n\nmucho con mi plan  ', nombre: '', consentimiento: true })
    expect(v.ok).toBe(true)
    expect(v.texto).not.toMatch(/[<>\n]/)
    expect(v.nombre).toBeNull()
  })
  it('lo público no lleva ids ni emails', () => {
    expect(lib.publico({ texto: 't', nombre_publico: null, deporte: 'Triatlón', user_id: ID, email: 'a@b.c' })).toEqual({ texto: 't', nombre: 'Anónimo', deporte: 'Triatlón' })
  })
})

describe('function testimonio', () => {
  it('sin token 401', async () => {
    const r = await fn.handler({ httpMethod: 'POST', headers: {}, body: JSON.stringify({ accion: 'estado', userId: ID }) })
    expect(r.statusCode).toBe(401)
  })
  it('no deja opinar con pocas sesiones', async () => {
    const db = vi.fn(async (m, p) => p.startsWith('testimonios') ? { ok: true, data: [] } : { ok: true, data: plan(2) })
    const r = await fn.enviar(ID, { texto: 'Me ha ayudado muchísimo con el plan', consentimiento: true }, db)
    expect(r.status).toBe(403)
    expect(db.mock.calls.some(c => c[0] === 'POST')).toBe(false)
  })
  it('guarda pendiente con consentimiento y el usuario del token', async () => {
    const db = vi.fn(async (m, p) => {
      if (p.startsWith('testimonios') && m === 'GET') return { ok: true, data: [] }
      if (p.startsWith('plans')) return { ok: true, data: plan(4) }
      if (p.startsWith('profiles')) return { ok: true, data: [{ deporte: 'Triatlón' }] }
      return { ok: true, data: null }
    })
    const r = await fn.enviar(ID, { texto: 'Me ha ayudado muchísimo con el plan', nombre: 'Ana', consentimiento: true }, db)
    expect(r.status).toBe(200)
    const post = db.mock.calls.find(c => c[0] === 'POST')
    expect(post[2]).toMatchObject({ user_id: ID, nombre_publico: 'Ana', deporte: 'Triatlón' })
    expect(post[2].estado).toBeUndefined() // nace 'pendiente' por defecto en la base
    expect(post[2].consentimiento_at).toBeTruthy()
  })
  it('no admite un segundo envío', async () => {
    const db = vi.fn(async () => ({ ok: true, data: [{ estado: 'pendiente', texto: 'x' }] }))
    expect((await fn.enviar(ID, { texto: 'Me ha ayudado muchísimo con el plan', consentimiento: true }, db)).status).toBe(409)
  })
})

describe('function pública', () => {
  it('pide solo los aprobados y devuelve lo mínimo', async () => {
    const db = vi.fn(async () => ({ ok: true, data: [{ texto: 'Genial', nombre_publico: 'Ana', deporte: null, user_id: ID }] }))
    const r = await pub.handler({ httpMethod: 'GET', headers: {} }, {}, db)
    expect(db.mock.calls[0][1]).toContain('estado=eq.aprobado')
    expect(JSON.parse(r.body)).toEqual({ testimonios: [{ texto: 'Genial', nombre: 'Ana', deporte: null }] })
  })
  it('si la base falla, lista vacía', async () => {
    const r = await pub.handler({ httpMethod: 'GET', headers: {} }, {}, async () => ({ ok: false, data: null }))
    expect(JSON.parse(r.body).testimonios).toEqual([])
  })
})

describe('web', () => {
  it('la landing no trae testimonios escritos a mano: la sección nace oculta', () => {
    const l = leer('landing.html')
    expect(l).toMatch(/id="opiniones" hidden/)
    expect(l).toContain('testimonios-publicos')
  })
  it('migración con consentimiento, aprobación y borrado en cascada', () => {
    const m = leer('supabase/migrations/020_testimonios.sql')
    expect(m).toContain('consentimiento_at timestamptz NOT NULL')
    expect(m).toContain("DEFAULT 'pendiente'")
    expect(m).toContain('ON DELETE CASCADE')
    expect(m).toContain('ENABLE ROW LEVEL SECURITY')
  })
  it('la privacidad lo menciona', () => {
    expect(leer('src/pages/Privacidad.jsx')).toContain('Tu opinión')
  })
})
