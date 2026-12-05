// Reels de Instagram: se publica el vídeo del carrusel del día anterior, nunca dos veces el mismo día.
import { describe, it, expect, vi } from 'vitest'
import { createRequire } from 'module'
import { readFileSync, existsSync } from 'fs'
import { join } from 'path'
const require = createRequire(import.meta.url)
const rb = require('../../netlify/functions/instagram-reel-background.js')
const cola = require('../../scripts/instagram/carruseles.json')
const raiz = join(__dirname, '../..')

const lista = [{ id: 'a', fecha: '2026-12-07', caption: 'c', hashtags: '#x', slides: [] }]
const env = { INSTAGRAM_TOKEN: 't', INSTAGRAM_USER_ID: '1', INSTAGRAM_HOST: 'https://graph.instagram.com' }
const esperar = async () => {}
const resp = (data, ok = true, status = 200) => ({ ok, status, json: async () => data })

describe('Reel del día', () => {
  it('toca el día siguiente al del carrusel', () => {
    expect(rb.reelDeHoy(lista, '2026-12-08')?.id).toBe('a')
    expect(rb.reelDeHoy(lista, '2026-12-07')).toBeNull()
    expect(rb.sumarDia('2026-12-31', 1)).toBe('2027-01-01')
  })
  it('sin token no hace nada', async () => {
    const r = await rb.ejecutar({ env: {}, lista, ahora: new Date('2026-12-08T17:00:00Z') })
    expect(r.cuerpo.pausado).toBe(true)
  })
  it('publica: contenedor REELS, espera y publica', async () => {
    const llamadas = []
    const fetchFn = vi.fn(async (u, o = {}) => {
      const url = String(u)
      llamadas.push({ url, metodo: o.method || 'GET', cuerpo: o.body ? o.body.toString() : '' })
      if (o.method === 'HEAD') return resp({})
      if (url.includes('/1/media_publish')) return resp({ id: 'pub' })
      if (url.includes('/1/media') && o.method === 'POST') return resp({ id: 'cont' })
      if (url.includes('/1/media')) return resp({ data: [] })
      return resp({ status_code: 'FINISHED' })
    })
    const r = await rb.ejecutar({ fetchFn, env, lista, esperar, ahora: new Date('2026-12-08T17:07:00Z') })
    expect(r.cuerpo.publicado).toBe(true)
    const creacion = llamadas.find(l => l.metodo === 'POST' && l.url.endsWith('/1/media'))
    expect(creacion.cuerpo).toContain('media_type=REELS')
    expect(decodeURIComponent(creacion.cuerpo)).toContain('video_url=https://getricoach.com/ig-reel-a.mp4')
    expect(llamadas.some(l => l.url.includes('media_publish'))).toBe(true)
  })
  it('no publica si hoy ya hay una publicación', async () => {
    const fetchFn = vi.fn(async (u, o = {}) => {
      if (o.method === 'HEAD') return resp({})
      return resp({ data: [{ timestamp: '2026-12-08T10:00:00+0000' }] })
    })
    const r = await rb.ejecutar({ fetchFn, env, lista, esperar, ahora: new Date('2026-12-08T17:07:00Z') })
    expect(r.cuerpo.ya_publicado_hoy).toBe(true)
  })
  it('error si Instagram no procesa el vídeo (y no publica)', async () => {
    const fetchFn = vi.fn(async (u, o = {}) => {
      const url = String(u)
      if (o.method === 'HEAD') return resp({})
      if (url.includes('/1/media') && o.method === 'POST') return resp({ id: 'cont' })
      if (url.includes('/1/media')) return resp({ data: [] })
      return resp({ status_code: 'ERROR' })
    })
    const r = await rb.ejecutar({ fetchFn, env, lista, esperar, ahora: new Date('2026-12-08T17:07:00Z') })
    expect(r.status).toBe(502)
    expect(fetchFn.mock.calls.some(c => String(c[0]).includes('media_publish'))).toBe(false)
  })
  it('falta el MP4 → error claro', async () => {
    const fetchFn = vi.fn(async (u, o = {}) => (o.method === 'HEAD' ? resp({}, false, 404) : resp({})))
    const r = await rb.ejecutar({ fetchFn, env, lista, esperar, ahora: new Date('2026-12-08T17:07:00Z') })
    expect(r.status).toBe(500)
  })
})

describe('Reels: configuración', () => {
  it('cada carrusel de la cola tiene su MP4 en static/', () => {
    for (const c of cola) expect(existsSync(join(raiz, 'static', `ig-reel-${c.id}.mp4`)), `falta ig-reel-${c.id}.mp4 (python3 scripts/instagram/generar-reels.py)`).toBe(true)
  })
  it('programado martes, jueves y sábado', () => {
    expect(readFileSync(join(raiz, 'netlify.toml'), 'utf8')).toMatch(/\[functions\."instagram-reel"\]\s+schedule = "7 17 \* \* 2,4,6"/)
  })
  it('el lanzador no publica por sí mismo y exige el guard', () => {
    const src = readFileSync(join(raiz, 'netlify/functions/instagram-reel.js'), 'utf8')
    expect(src).toContain('guardScheduled')
    expect(src).toContain('instagram-reel-background')
  })
})
