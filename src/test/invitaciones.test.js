// Referidos (dic-2026): código firmado, canje por RPC atómica, topes y guardado en el navegador.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { createRequire } from 'module'
import { readFileSync } from 'fs'
import { join } from 'path'
import { guardarInvitacion, invitacionPendiente, canjearPendiente } from '../lib/invitacion'

const require = createRequire(import.meta.url)
const F = '../../netlify/functions/'
const lib = require(F + 'lib/invitacion.js')
const fn = require(F + 'invitacion.js')
const leer = r => readFileSync(join(__dirname, '../..', r), 'utf8')

const ID = '11111111-1111-4111-8111-111111111111'
const OTRO = '22222222-2222-4222-8222-222222222222'

beforeEach(() => { process.env.INTERNAL_API_SECRET = 'secreto' })
afterEach(() => { delete process.env.INTERNAL_API_SECRET; localStorage.clear(); vi.unstubAllGlobals() })

describe('código', () => {
  it('ida y vuelta; manipulado, de otro secreto o sin secreto no vale', () => {
    const c = lib.crearCodigo(ID)
    expect(lib.leerCodigo(c)).toBe(ID)
    expect(lib.urlInvitacion(ID)).toBe(`https://getricoach.com/app?inv=${c}`)
    expect(lib.leerCodigo(OTRO.replace(/-/g, '') + c.slice(32))).toBeNull()
    expect(lib.leerCodigo('x')).toBeNull()
    process.env.INTERNAL_API_SECRET = 'distinto'
    expect(lib.leerCodigo(c)).toBeNull()
    delete process.env.INTERNAL_API_SECRET
    expect(lib.crearCodigo(ID)).toBeNull()
  })
})

describe('function', () => {
  it('sin token 401', async () => {
    const r = await fn.handler({ httpMethod: 'POST', headers: {}, body: JSON.stringify({ accion: 'enlace', userId: ID }) })
    expect(r.statusCode).toBe(401)
  })
  it('canjea con el invitado del token, el invitador del código y los topes del servidor', async () => {
    const db = vi.fn(async () => ({ ok: true, status: 200, data: 'ok' }))
    const r = await fn.canjear(OTRO, lib.crearCodigo(ID), db)
    expect(r.body).toEqual({ resultado: 'ok', dias: 30 })
    expect(db).toHaveBeenCalledWith('POST', 'rpc/canjear_invitacion', { p_invitado: OTRO, p_invitador: ID, p_dias: 30, p_max_invitados: 30, p_max_premios: 3 }, { devolver: true })
  })
  it('un código falso no llega a la base de datos; un fallo de la base es 500', async () => {
    const db = vi.fn(async () => ({ ok: false, status: 500, data: null }))
    expect((await fn.canjear(OTRO, 'a'.repeat(48), db)).body.resultado).toBe('invalida')
    expect(db).not.toHaveBeenCalled()
    expect((await fn.canjear(OTRO, lib.crearCodigo(ID), db)).status).toBe(500)
  })
  it('enlace: cuenta registros y premios', async () => {
    const r = await fn.enlace(ID, async () => ({ ok: true, data: [{ premio_invitador: true }, { premio_invitador: false }] }))
    expect(r.body).toMatchObject({ invitados: 2, premios: 1, maxInvitados: 30, maxPremios: 3, dias: 30 })
  })
})

describe('navegador', () => {
  it('guarda solo códigos con formato válido', () => {
    expect(guardarInvitacion('<script>')).toBe(false)
    expect(invitacionPendiente()).toBeNull()
    expect(guardarInvitacion(lib.crearCodigo(ID))).toBe(true)
    expect(invitacionPendiente()).toBe(lib.crearCodigo(ID))
  })
  it('olvida el código cuando el servidor responde y lo conserva si falla', async () => {
    guardarInvitacion(lib.crearCodigo(ID))
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 500 })))
    expect(await canjearPendiente(OTRO)).toBeNull()
    expect(invitacionPendiente()).not.toBeNull()
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({ resultado: 'no_elegible' }) })))
    expect((await canjearPendiente(OTRO)).resultado).toBe('no_elegible')
    expect(invitacionPendiente()).toBeNull()
  })
})

describe('migración y textos', () => {
  it('RLS, función solo para service_role y los topes publicados coinciden', () => {
    const m = leer('supabase/migrations/016_invitaciones.sql')
    expect(m).toContain('ENABLE ROW LEVEL SECURITY')
    expect(m).toContain('FROM PUBLIC, anon, authenticated')
    expect(m).toContain('ON DELETE SET NULL')
    const t = leer('src/pages/Terminos.jsx')
    expect(t).toContain(`recibe ${lib.DIAS_PREMIO} días de Pro`)
    expect(t).toContain(`las ${lib.MAX_PREMIOS} primeras personas`)
    expect(t).toContain(`${lib.MAX_INVITADOS} registros`)
  })
})
