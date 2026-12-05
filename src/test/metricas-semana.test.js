// Métricas semanales (dic-2026): semana anterior, firma de la cuenta de servicio y flujo con APIs simuladas.
import { describe, it, expect, vi } from 'vitest'
import { createRequire } from 'module'
import { readFileSync } from 'fs'
import { join } from 'path'
import crypto from 'crypto'

const require = createRequire(import.meta.url)
const m = require('../../netlify/functions/metricas-semana.js')
const g = require('../../netlify/functions/lib/google-api.js')
const raiz = join(__dirname, '../../')

const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 })
const clavePem = privateKey.export({ type: 'pkcs8', format: 'pem' })
const ENV = { GOOGLE_SA_JSON: JSON.stringify({ client_email: 'informes@proyecto.iam.gserviceaccount.com', private_key: clavePem }) }

describe('semanaAnterior', () => {
  it('un lunes devuelve la semana lunes–domingo que acaba de terminar', () => {
    expect(m.semanaAnterior(Date.parse('2026-12-07T05:17:00Z'))).toEqual({ semana: '2026-11-30', inicio: '2026-11-30', fin: '2026-12-06' })
  })
  it('un domingo devuelve la semana anterior a la actual', () => {
    expect(m.semanaAnterior(Date.parse('2026-12-06T10:00:00Z'))).toEqual({ semana: '2026-11-23', inicio: '2026-11-23', fin: '2026-11-29' })
  })
})

describe('cuenta de servicio', () => {
  it('lee solo client_email y private_key; JSON inválido o incompleto da null', () => {
    expect(g.leerCuenta(ENV).email).toBe('informes@proyecto.iam.gserviceaccount.com')
    expect(g.leerCuenta({ GOOGLE_SA_JSON: 'no json' })).toBeNull()
    expect(g.leerCuenta({ GOOGLE_SA_JSON: '{"client_email":"a"}' })).toBeNull()
    expect(g.leerCuenta({})).toBeNull()
  })
  it('la aserción JWT lleva los permisos de solo lectura y la firma RS256 es válida', () => {
    const jwt = g.crearAsercion(g.leerCuenta(ENV), Date.parse('2026-12-07T05:17:00Z'))
    const [cab, cuerpo, firma] = jwt.split('.')
    const c = JSON.parse(Buffer.from(cuerpo, 'base64url'))
    expect(c.scope).toContain('webmasters.readonly')
    expect(c.scope).toContain('analytics.readonly')
    expect(c.scope).not.toMatch(/(?<!\.)(webmasters|analytics)(?!\.readonly)\b(?!\.)/)
    expect(c.exp - c.iat).toBeLessThanOrEqual(3600)
    expect(crypto.verify('RSA-SHA256', Buffer.from(`${cab}.${cuerpo}`), publicKey, Buffer.from(firma, 'base64url'))).toBe(true)
  })
})

function respuesta(data, ok = true, status = 200) { return { ok, status, json: async () => data } }

function crearFetch({ falloGa4 = false } = {}) {
  return vi.fn(async (url, opts = {}) => {
    const u = String(url)
    if (u.includes('oauth2.googleapis.com')) return respuesta({ access_token: 'tok' })
    if (u.includes('searchAnalytics/query')) {
      const dim = JSON.parse(opts.body).dimensions[0]
      if (dim === 'date') return respuesta({ rows: [{ keys: ['2026-12-01'], clicks: 3, impressions: 100, ctr: 0.03, position: 12 }, { keys: ['2026-12-02'], clicks: 1, impressions: 100, ctr: 0.01, position: 14 }] })
      return respuesta({ rows: [{ keys: [dim === 'query' ? 'zona 2 pulso' : 'https://getricoach.com/entrenamiento-zona-2'], clicks: 4, impressions: 200, ctr: 0.02, position: 8.34 }] })
    }
    if (u.includes('runReport')) {
      if (falloGa4) return respuesta({ error: { message: 'API no activada' } }, false, 403)
      return respuesta({ rows: [{ dimensionValues: [{ value: 'Organic Search' }], metricValues: [{ value: '12' }, { value: '9' }] }] })
    }
    return respuesta({}, false, 404)
  })
}

describe('ejecutar', () => {
  const AHORA = Date.parse('2026-12-07T05:17:00Z')
  it('sin clave de Google no hace nada', async () => {
    const r = await m.ejecutar({ fetchFn: vi.fn(), db: vi.fn(), env: {}, ahora: AHORA })
    expect(r.cuerpo.pausado).toBe(true)
  })
  it('guarda una fila por fuente con los agregados y sin datos personales', async () => {
    const db = vi.fn(async () => ({ ok: true, status: 201, data: null }))
    const r = await m.ejecutar({ fetchFn: crearFetch(), db, env: ENV, ahora: AHORA })
    expect(r.status).toBe(200)
    expect(r.cuerpo.guardado).toEqual({ search_console: true, ga4: true })
    const posts = db.mock.calls.filter(c => c[0] === 'POST')
    expect(posts).toHaveLength(2)
    const sc = posts.find(c => c[2].fuente === 'search_console')[2]
    expect(sc.semana).toBe('2026-11-30')
    expect(sc.datos).toMatchObject({ clics: 4, impresiones: 200, ctr: 2 })
    expect(sc.datos.consultas[0]).toEqual({ consulta: 'zona 2 pulso', clics: 4, impresiones: 200, ctr: 2, posicion: 8.3 })
    expect(JSON.stringify(posts)).not.toMatch(/@|email|user_id/i)
    expect(db.mock.calls.filter(c => c[0] === 'DELETE')).toHaveLength(2)
  })
  it('diagnóstico no escribe y cuenta qué API falla', async () => {
    const db = vi.fn()
    const r = await m.ejecutar({ fetchFn: crearFetch({ falloGa4: true }), db, env: ENV, ahora: AHORA, modo: 'diagnostico' })
    expect(db).not.toHaveBeenCalled()
    expect(r.cuerpo.search_console).toBe('ok')
    expect(r.cuerpo.ga4).toContain('403')
  })
  it('si una fuente falla, guarda la otra y devuelve error', async () => {
    const db = vi.fn(async () => ({ ok: true, status: 201, data: null }))
    const r = await m.ejecutar({ fetchFn: crearFetch({ falloGa4: true }), db, env: ENV, ahora: AHORA })
    expect(r.status).toBe(502)
    expect(r.cuerpo.guardado).toEqual({ search_console: true })
  })
  it('no devuelve la clave ni el token', async () => {
    const r = await m.ejecutar({ fetchFn: crearFetch(), db: vi.fn(async () => ({ ok: true })), env: ENV, ahora: AHORA })
    const t = JSON.stringify(r)
    expect(t).not.toContain('PRIVATE KEY')
    expect(t).not.toContain('"tok"')
  })
})

describe('configuración', () => {
  it('el cron es semanal (lunes 05:17 UTC) y la migración solo crea una tabla nueva', () => {
    expect(readFileSync(join(raiz, 'netlify.toml'), 'utf8')).toMatch(/\[functions\."metricas-semana"\]\s+schedule = "17 5 \* \* 1"/)
    const sql = readFileSync(join(raiz, 'supabase/migrations/017_metricas_semana.sql'), 'utf8')
    expect(sql).toMatch(/CREATE TABLE IF NOT EXISTS metricas_semana/)
    expect(sql).not.toMatch(/ALTER TABLE (?!metricas_semana)|DROP |DELETE |UPDATE /)
    expect(sql).toMatch(/ENABLE ROW LEVEL SECURITY/)
  })
  it('todos los eventos clave existen en el código o en las páginas', () => {
    const { execSync } = require('child_process')
    const codigo = execSync('cat src/lib/*.js src/*.jsx src/components/*.jsx *.html 2>/dev/null || true', { cwd: raiz, encoding: 'utf8', maxBuffer: 50e6 })
    const sueltos = execSync("grep -rl \"track('\" src || true", { cwd: raiz, encoding: 'utf8' }).split('\n').filter(Boolean)
    const todo = codigo + sueltos.map(f => readFileSync(join(raiz, f), 'utf8')).join('\n')
    for (const e of m.EVENTOS_CLAVE) expect(todo).toContain(e)
  })
})
