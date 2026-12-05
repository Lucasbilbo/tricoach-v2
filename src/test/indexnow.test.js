// IndexNow tras el deploy: solo URLs recientes del sitemap y solo en producción.
import { describe, it, expect, vi, afterEach } from 'vitest'
import { createRequire } from 'module'
import fs from 'fs'
const require = createRequire(import.meta.url)
const fn = require('../../netlify/functions/deploy-succeeded.js')

const xml = `<urlset>
<url><loc>https://getricoach.com/</loc><lastmod>2026-12-04</lastmod></url>
<url><loc>https://getricoach.com/vieja</loc><lastmod>2026-11-06</lastmod></url>
<url><loc>https://otro.com/x</loc><lastmod>2026-12-04</lastmod></url>
</urlset>`
afterEach(() => vi.unstubAllGlobals())

describe('deploy-succeeded (IndexNow)', () => {
  it('filtra por fecha y dominio', () => {
    expect(fn.urlsRecientes(xml, new Date('2026-12-05'))).toEqual(['https://getricoach.com/'])
  })
  it('la clave coincide con el fichero publicado', () => {
    expect(fs.existsSync('static/3baca9a4aa25b023b4e6335c85899efd.txt')).toBe(true)
  })
  it('no avisa fuera de producción', async () => {
    const f = vi.fn(); vi.stubGlobal('fetch', f)
    await fn.handler({ body: JSON.stringify({ payload: { context: 'deploy-preview' } }) })
    expect(f).not.toHaveBeenCalled()
  })
  it('envía a IndexNow en producción', async () => {
    const f = vi.fn(async (u) => u.endsWith('sitemap.xml')
      ? { ok: true, text: async () => xml.replace('2026-12-04', new Date().toISOString().slice(0, 10)) }
      : { status: 200 })
    vi.stubGlobal('fetch', f)
    const r = await fn.handler({ body: JSON.stringify({ payload: { context: 'production' } }) })
    expect(r.body).toContain('indexnow 200')
    expect(JSON.parse(f.mock.calls[1][1].body).host).toBe('getricoach.com')
  })
})
