// Publicación de carruseles en Instagram (5-dic-2026): cola, idempotencia diaria y flujo de la API.
// Sin red: fetch simulado.
import { describe, it, expect, vi } from 'vitest'
import { createRequire } from 'module'
import { readFileSync, existsSync } from 'fs'
import { join } from 'path'

const require = createRequire(import.meta.url)
const ip = require('../../netlify/functions/instagram-publicar.js')
const cola = require('../../scripts/instagram/carruseles.json')
const raiz = join(__dirname, '../../')

describe('cola de carruseles', () => {
  it('tiene fechas únicas en lunes, miércoles o viernes (Madrid)', () => {
    const fechas = cola.map(c => c.fecha)
    expect(new Set(fechas).size).toBe(fechas.length)
    for (const f of fechas) expect([1, 3, 5]).toContain(new Date(f + 'T12:00:00Z').getUTCDay())
  })
  it('cada carrusel tiene entre 2 y 10 diapositivas, su imagen generada y una guía existente', () => {
    for (const c of cola) {
      expect(c.slides.length).toBeGreaterThanOrEqual(2)
      expect(c.slides.length).toBeLessThanOrEqual(10)
      c.slides.forEach((_, i) => expect(existsSync(join(raiz, 'static', `ig-${c.id}-${i + 1}.jpg`))).toBe(true))
      expect(existsSync(join(raiz, `${c.guia}.html`))).toBe(true)
      expect(c.caption.length + c.hashtags.length).toBeLessThan(2200)
      expect(c.hashtags.split(' ').length).toBeLessThanOrEqual(30)
    }
  })
  it('no menciona Strava (política de la marca) ni inventa cifras de usuarios', () => {
    const todo = JSON.stringify(cola).toLowerCase()
    expect(todo).not.toContain('strava')
    expect(todo).not.toMatch(/\d+\s*(usuarios|atletas|corredores) (ya|conf)/)
  })
  it('el cron está programado L/X/V', () => {
    expect(readFileSync(join(raiz, 'netlify.toml'), 'utf8')).toMatch(/\[functions\."instagram-publicar"\]\s+schedule = "7 17 \* \* 1,3,5"/)
  })
})

describe('utilidades', () => {
  it('hoyMadrid usa la fecha de Madrid, no la UTC', () => {
    expect(ip.hoyMadrid(new Date('2026-12-06T23:30:00Z'))).toBe('2026-12-07')
  })
  it('elige el carrusel de hoy y sus URLs públicas', () => {
    const c = ip.carruselDeHoy(cola, '2026-12-07')
    expect(c.id).toBe('zona-2')
    expect(ip.urlsImagenes(c)[0]).toBe('https://getricoach.com/ig-zona-2-1.jpg')
    expect(ip.carruselDeHoy(cola, '2026-12-08')).toBeNull()
  })
  it('detecta una publicación de hoy', () => {
    expect(ip.yaPublicadoHoy([{ timestamp: '2026-12-07T08:00:00+0000' }], '2026-12-07')).toBe(true)
    expect(ip.yaPublicadoHoy([{ timestamp: '2026-12-05T08:00:00+0000' }], '2026-12-07')).toBe(false)
    expect(ip.yaPublicadoHoy(undefined, '2026-12-07')).toBe(false)
  })
})

function respuesta(data, ok = true, status = 200) { return { ok, status, json: async () => data } }

// fetch simulado que responde según la ruta
function crearFetch({ publicadoHoy = false, imagenOk = true } = {}) {
  const llamadas = []
  const fn = vi.fn(async (url, opts = {}) => {
    const u = new URL(url)
    const metodo = opts.method || 'GET'
    llamadas.push({ metodo, ruta: u.pathname, cuerpo: opts.body ? opts.body.toString() : u.search })
    if (metodo === 'HEAD') return respuesta({}, imagenOk, imagenOk ? 200 : 404)
    if (u.pathname.endsWith('/me')) return respuesta({ user_id: '999', username: 'getricoach' })
    if (u.pathname.endsWith('/999/media') && metodo === 'GET') {
      return respuesta({ data: publicadoHoy ? [{ timestamp: '2026-12-07T10:00:00+0000' }] : [] })
    }
    if (u.pathname.endsWith('/999/media') && metodo === 'POST') return respuesta({ id: 'c' + llamadas.length })
    if (u.pathname.endsWith('/999/media_publish')) return respuesta({ id: 'post1' })
    return respuesta({ status_code: 'FINISHED' })
  })
  return { fn, llamadas }
}

const AHORA = new Date('2026-12-07T17:07:00Z')
const ENV = { INSTAGRAM_TOKEN: 'secreto-de-prueba' }
const base = { env: ENV, ahora: AHORA, esperar: async () => {} }

describe('ejecutar', () => {
  it('sin token no hace nada', async () => {
    const { fn } = crearFetch()
    const r = await ip.ejecutar({ ...base, env: {}, fetchFn: fn })
    expect(r.cuerpo.pausado).toBe(true)
    expect(fn).not.toHaveBeenCalled()
  })
  it('publica el carrusel de hoy: hijos, padre y publicación', async () => {
    const { fn, llamadas } = crearFetch()
    const r = await ip.ejecutar({ ...base, fetchFn: fn })
    expect(r.cuerpo).toEqual({ publicado: true, carrusel: 'zona-2' })
    const hijos = llamadas.filter(l => l.metodo === 'POST' && l.cuerpo.includes('is_carousel_item'))
    expect(hijos).toHaveLength(7)
    expect(llamadas.some(l => l.cuerpo.includes('media_type=CAROUSEL') && l.cuerpo.includes('children='))).toBe(true)
    expect(llamadas.some(l => l.ruta.endsWith('/media_publish'))).toBe(true)
  })
  it('no publica dos veces el mismo día', async () => {
    const { fn, llamadas } = crearFetch({ publicadoHoy: true })
    const r = await ip.ejecutar({ ...base, fetchFn: fn })
    expect(r.cuerpo.ya_publicado_hoy).toBe(true)
    expect(llamadas.some(l => l.metodo === 'POST')).toBe(false)
  })
  it('un día sin carrusel no hace nada', async () => {
    const { fn } = crearFetch()
    const r = await ip.ejecutar({ ...base, ahora: new Date('2026-12-08T17:07:00Z'), fetchFn: fn })
    expect(r.cuerpo.nada_que_publicar).toBe(true)
  })
  it('si faltan imágenes en el sitio, no publica', async () => {
    const { fn, llamadas } = crearFetch({ imagenOk: false })
    const r = await ip.ejecutar({ ...base, fetchFn: fn })
    expect(r.status).toBe(500)
    expect(llamadas.some(l => l.metodo === 'POST')).toBe(false)
  })
  it('diagnóstico y simulacro no publican', async () => {
    const a = crearFetch(); const b = crearFetch()
    expect((await ip.ejecutar({ ...base, modo: 'diagnostico', fetchFn: a.fn })).cuerpo.usuario).toBe('getricoach')
    expect((await ip.ejecutar({ ...base, modo: 'simular', fetchFn: b.fn })).cuerpo.simulacro).toBe(true)
    expect([...a.llamadas, ...b.llamadas].some(l => l.metodo === 'POST')).toBe(false)
  })
  it('no devuelve ni registra el token', async () => {
    const { fn } = crearFetch()
    const r = await ip.ejecutar({ ...base, modo: 'diagnostico', fetchFn: fn })
    expect(JSON.stringify(r)).not.toContain('secreto-de-prueba')
  })
})
