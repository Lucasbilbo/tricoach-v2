// El lastmod del sitemap sigue a los cambios de contenido (IndexNow solo avisa de lo reciente).
// Si falla: ejecuta `node scripts/actualizar-lastmod.js` y sube sitemap.xml y scripts/lastmod-hashes.json.
import { describe, it, expect } from 'vitest'
import { createRequire } from 'module'
import { readFileSync, existsSync } from 'fs'
import { join } from 'path'
const require = createRequire(import.meta.url)
const { actualizar, archivoDe } = require('../../scripts/actualizar-lastmod.js')

describe('sitemap lastmod', () => {
  it('ninguna página ha cambiado sin actualizar su lastmod', () => {
    const pend = actualizar({ soloComprobar: true })
    expect(pend.map(p => p.archivo), 'Ejecuta: node scripts/actualizar-lastmod.js').toEqual([])
  })
  it('cada URL del sitemap tiene su archivo', () => {
    const xml = readFileSync(join(__dirname, '../../sitemap.xml'), 'utf8')
    for (const m of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) expect(existsSync(join(__dirname, '../..', archivoDe(m[1])))).toBe(true)
  })
  it('archivoDe: raíz = landing', () => {
    expect(archivoDe('https://getricoach.com/')).toBe('landing.html')
    expect(archivoDe('https://getricoach.com/plan-media-maraton')).toBe('plan-media-maraton.html')
  })
})
