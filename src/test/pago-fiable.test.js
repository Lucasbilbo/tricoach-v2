// Pago (dic-2026): un pago confirmado que no se puede activar hace reintentar a Stripe y avisa; nadie paga dos veces.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { createRequire } from 'module'
import { readdirSync, readFileSync } from 'fs'
import { EventEmitter } from 'events'
import crypto from 'crypto'
import path from 'path'
const require = createRequire(import.meta.url)
const https = require('https')
const webhook = require('../../netlify/functions/stripe-webhook')
const checkout = require('../../netlify/functions/create-checkout')
const ID = '11111111-1111-4111-8111-111111111111'

let rutas, llamadas
beforeEach(() => {
  llamadas = []
  Object.assign(process.env, {
    SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SERVICE_KEY: 'k', STRIPE_WEBHOOK_SECRET: 'whsec', STRIPE_SECRET_KEY: 'sk',
    STRIPE_PRICE_MONTHLY: 'price_m', STRIPE_PRICE_ANNUAL: 'price_a', ALERT_EMAIL: 'aviso@example.com', EMAILS_ENABLED: 'false',
  })
  vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.spyOn(console, 'log').mockImplementation(() => {})
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  vi.spyOn(https, 'request').mockImplementation((o, cb) => {
    const req = new EventEmitter()
    let cuerpo = ''
    req.setTimeout = () => {}
    req.write = (b) => { cuerpo += b }
    req.end = () => {
      llamadas.push({ ruta: `${o.method} ${o.hostname}${o.path}`, cuerpo })
      const [status, data] = rutas(`${o.method} ${o.hostname}${o.path}`, cuerpo)
      const res = new EventEmitter()
      res.statusCode = status
      cb(res)
      res.emit('data', JSON.stringify(data)); res.emit('end')
    }
    return req
  })
})
afterEach(() => vi.restoreAllMocks())

function evento() {
  const body = JSON.stringify({ type: 'checkout.session.completed', data: { object: { metadata: { userId: ID }, customer: 'cus_1' } } })
  const t = Math.floor(Date.now() / 1000)
  const v1 = crypto.createHmac('sha256', 'whsec').update(`${t}.${body}`).digest('hex')
  return { httpMethod: 'POST', headers: { 'stripe-signature': `t=${t},v1=${v1}` }, body }
}
const hubo = (re) => llamadas.filter(l => re.test(l.ruta))

describe('stripe-webhook', () => {
  it('activa Pro y responde 200', async () => {
    rutas = () => [200, [{ id: ID }]]
    expect((await webhook.handler(evento())).statusCode).toBe(200)
    expect(hubo(/resend/)).toHaveLength(0)
  })
  for (const [caso, respuesta] of [['Supabase da error', [500, { message: 'x' }]], ['no encuentra el perfil', [200, []]]]) {
    it(`si ${caso}: 500 para que Stripe reintente, y aviso`, async () => {
      rutas = (r) => (r.includes('supabase') ? respuesta : [200, {}])
      expect((await webhook.handler(evento())).statusCode).toBe(500)
      expect(hubo(/resend/)).toHaveLength(1)
    })
  }
})

describe('create-checkout', () => {
  const pedir = () => ({ httpMethod: 'POST', headers: { authorization: 'Bearer t', origin: 'https://getricoach.com' }, body: JSON.stringify({ plan: 'annual' }) })
  const base = ({ cliente, subs, sesion }) => (r, cuerpo) => {
    if (r.includes('/auth/v1/user')) return [200, { id: ID, email: 'a@b.com' }]
    if (r.includes('/auth/v1/admin/users')) return [200, { email: 'a@b.com' }]
    if (r.includes('/rest/v1/profiles')) return [200, [{ stripe_customer_id: cliente }]]
    if (r.includes('/v1/subscriptions')) return [200, { data: subs }]
    if (r.includes('/v1/checkout/sessions')) return sesion ? sesion(cuerpo) : [200, { url: 'https://checkout.stripe.com/x' }]
    return [404, {}]
  }
  it('cliente nuevo: paga con su email', async () => {
    rutas = base({ cliente: null })
    expect((await checkout.handler(pedir())).statusCode).toBe(200)
    expect(hubo(/checkout\/sessions/)[0].cuerpo).toContain('customer_email=')
  })
  it('con una suscripción viva no abre otro pago', async () => {
    rutas = base({ cliente: 'cus_1', subs: [{ status: 'active' }] })
    const r = await checkout.handler(pedir())
    expect(r.statusCode).toBe(409)
    expect(JSON.parse(r.body).codigo).toBe('ya_suscrito')
    expect(hubo(/checkout\/sessions/)).toHaveLength(0)
  })
  it('quien vuelve reutiliza su ficha, y si ya no existe en Stripe compra como nuevo', async () => {
    rutas = base({ cliente: 'cus_1', subs: [{ status: 'canceled' }], sesion: c => (/customer=/.test(c) ? [400, { error: {} }] : [200, { url: 'https://checkout.stripe.com/x' }]) })
    expect((await checkout.handler(pedir())).statusCode).toBe(200)
    expect(hubo(/checkout\/sessions/).map(l => /customer=cus_1/.test(l.cuerpo))).toEqual([true, false])
  })
})

it('ninguna function declara un tercer parámetro en el handler (Lambda pasa ahí su callback)', () => {
  const dir = path.join(__dirname, '../../netlify/functions')
  for (const f of readdirSync(dir).filter(x => x.endsWith('.js'))) {
    expect(readFileSync(path.join(dir, f), 'utf8'), f).not.toMatch(/exports\.handler\s*=\s*(async\s*)?\([^()]*,[^()]*,[^()]*\)\s*=>/)
  }
})
