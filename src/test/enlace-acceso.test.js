// Entrar con un código por email (netlify/functions/enlace-acceso.js, dic-2026).
import { describe, it, expect, vi } from 'vitest'
import { createRequire } from 'module'
const require = createRequire(import.meta.url)
const fn = require('../../netlify/functions/enlace-acceso')

const AHORA = Date.parse('2026-12-23T10:00:00Z')
const HASH = 'pkce_0123456789abcdef0123456789abcdef'
const pedir = (body, headers = {}) => ({ httpMethod: 'POST', headers: { origin: 'https://getricoach.com', ...headers }, body: JSON.stringify(body) })
function dobles({ usuarios = [], generar = { ok: true, status: 200, data: { hashed_token: HASH, email_otp: '482913' } }, resend = 200 } = {}) {
  return {
    ahora: AHORA,
    admin: vi.fn(async (m) => (m === 'GET' ? { ok: true, data: { users: usuarios } } : generar)),
    enviar: vi.fn(async () => ({ status: resend })),
  }
}

describe('enlace-acceso', () => {
  it('manda el código por email y nunca lo devuelve al navegador', async () => {
    const d = dobles()
    const r = await fn.manejar(pedir({ email: ' Ana@Correo.com ', params: { semana: 'running_principiante_247_t', utm_source: 'instagram', otra: 'x' } }), d)
    expect(r.statusCode).toBe(200)
    expect(r.body).toBe('{"ok":true}')
    const [para, asunto, html] = d.enviar.mock.calls[0]
    expect(para).toBe('ana@correo.com')
    expect(asunto).toContain('482913')
    expect(html).toContain(`https://getricoach.com/app?utm_source=instagram&amp;semana=running_principiante_247_t#acceso=${HASH}`)
    expect(html).not.toContain('otra=')
  })
  it('no repite el envío si se acaba de mandar uno', async () => {
    const d = dobles({ usuarios: [{ email: 'ana@correo.com', recovery_sent_at: new Date(AHORA - 20000).toISOString() }] })
    expect((await fn.manejar(pedir({ email: 'ana@correo.com' }), d)).statusCode).toBe(200)
    expect(d.enviar).not.toHaveBeenCalled()
  })
  it('un origen ajeno no puede cambiar el dominio del enlace', async () => {
    const d = dobles()
    await fn.manejar(pedir({ email: 'ana@correo.com' }, { origin: 'https://malo.example' }), d)
    expect(d.enviar.mock.calls[0][2]).toContain('href="https://getricoach.com/app#acceso=')
  })
  it('rechaza emails inválidos, ignora bots y limita por IP', async () => {
    expect((await fn.manejar(pedir({ email: 'nada' }), dobles())).statusCode).toBe(400)
    const bot = dobles()
    expect((await fn.manejar(pedir({ email: 'a@b.com', website: 'x' }), bot)).statusCode).toBe(200)
    expect(bot.admin).not.toHaveBeenCalled()
    const ip = { 'x-nf-client-connection-ip': '203.0.113.9' }
    const estados = []
    for (let i = 0; i < 7; i++) estados.push((await fn.manejar(pedir({ email: `u${i}@b.com` }, ip), dobles())).statusCode)
    expect(estados).toEqual([200, 200, 200, 200, 200, 200, 429])
  })
  it('si Supabase o Resend fallan, lo dice en vez de dejar esperando un código que no llega', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect((await fn.manejar(pedir({ email: 'a@b.com' }), dobles({ generar: { ok: false, status: 500, data: null } }))).statusCode).toBe(500)
    expect((await fn.manejar(pedir({ email: 'a@b.com' }), dobles({ resend: 403 }))).statusCode).toBe(500)
    err.mockRestore()
  })
})
