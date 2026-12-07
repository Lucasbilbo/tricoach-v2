// Motivo de cancelación (dic-2026): lo que cuenta la persona y lo que contesta en el portal de Stripe.
import { describe, it, expect, vi } from 'vitest'
import { createRequire } from 'module'
import { readFileSync } from 'fs'
import { join } from 'path'

const require = createRequire(import.meta.url)
const m = require('../../netlify/functions/lib/motivos-baja.js')
const fn = require('../../netlify/functions/motivo-baja.js')
const leer = r => readFileSync(join(__dirname, '../..', r), 'utf8')
const ID = '11111111-1111-4111-8111-111111111111'

describe('validar', () => {
  it('exige algo, ignora motivos desconocidos y limpia el texto', () => {
    expect(m.validar({}).ok).toBe(false)
    expect(m.validar({ motivo: 'inventado' }).ok).toBe(false)
    const v = m.validar({ motivo: 'other', comentario: '  Me <b>voy</b>\n\na otra app  ' })
    expect(v).toEqual({ ok: true, motivo: 'other', comentario: 'Me bvoy/b a otra app' })
    expect(m.validar({ comentario: 'x'.repeat(900) }).comentario.length).toBe(600)
  })
})

describe('cancelacionDeEvento', () => {
  const ev = (type, d) => ({ type, data: { object: { id: 'sub_1', customer: 'cus_1', cancellation_details: d } } })
  it('lee motivo y comentario del portal', () => {
    expect(m.cancelacionDeEvento(ev('customer.subscription.updated', { reason: 'cancellation_requested', feedback: 'other', comment: 'Lesión' })))
      .toEqual({ subscriptionId: 'sub_1', customerId: 'cus_1', motivo: 'other', comentario: 'Lesión' })
  })
  it('guarda aunque no haya detalle ("otro motivo" sin texto)', () => {
    const r = m.cancelacionDeEvento(ev('customer.subscription.deleted', { reason: 'cancellation_requested', feedback: 'other', comment: null }))
    expect(r.motivo).toBe('other'); expect(r.comentario).toBeNull()
  })
  it('ignora impagos y otros eventos', () => {
    expect(m.cancelacionDeEvento(ev('customer.subscription.deleted', { reason: 'payment_failed', feedback: null, comment: null }))).toBeNull()
    expect(m.cancelacionDeEvento({ type: 'invoice.payment_failed', data: { object: {} } })).toBeNull()
  })
})

describe('function motivo-baja', () => {
  it('guarda con el usuario del token y avisa', async () => {
    const db = vi.fn(async () => ({ ok: true }))
    const avisar = vi.fn(async () => {})
    const r = await fn.guardar(ID, { motivo: 'too_expensive', comentario: 'Caro', user_id: 'otro' }, db, avisar)
    expect(r.status).toBe(200)
    expect(db).toHaveBeenCalledWith('POST', 'motivos_baja', { user_id: ID, origen: 'app', motivo: 'too_expensive', comentario: 'Caro' })
    expect(avisar).toHaveBeenCalled()
  })
  it('error de base de datos → 500 y sin aviso', async () => {
    const avisar = vi.fn()
    const r = await fn.guardar(ID, { motivo: 'other' }, async () => ({ ok: false, status: 500 }), avisar)
    expect(r.status).toBe(500); expect(avisar).not.toHaveBeenCalled()
  })
  it('el aviso escapa HTML', () => {
    expect(m.htmlAviso({ origen: 'app', motivo: null, comentario: '<script>' })).not.toContain('<script>')
  })
})

describe('conexiones', () => {
  it('el webhook guarda el motivo y la app llama a la function', () => {
    expect(leer('netlify/functions/stripe-webhook.js')).toContain('cancelacionDeEvento')
    expect(leer('src/components/EditProfile.jsx')).toContain('motivo-baja')
  })
})
