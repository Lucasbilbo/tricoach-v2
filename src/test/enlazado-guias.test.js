import { describe, it, expect } from 'vitest'
import fs from 'fs'
import path from 'path'
import { createRequire } from 'module'
const require = createRequire(import.meta.url)
const { GRUPOS } = require('../../scripts/enlazado-guias.js')
const raiz = path.join(__dirname, '../..')
const slugs = GRUPOS.flatMap((g) => g[1].map((x) => x[0]))

describe('enlazado interno de guías', () => {
  it('cada guía enlaza a todas las demás desde el pie', () => {
    for (const s of slugs) {
      const html = fs.readFileSync(path.join(raiz, s + '.html'), 'utf8')
      for (const o of slugs.filter((x) => x !== s)) expect(html, `${s} → ${o}`).toContain(`href="/${o}"`)
    }
  })
  it('todas las guías del sitemap están en los grupos', () => {
    const sm = fs.readFileSync(path.join(raiz, 'sitemap.xml'), 'utf8')
    const enSitemap = [...sm.matchAll(/getricoach\.com\/([a-z0-9-]+)<\/loc>/g)].map((m) => m[1])
    const fuera = enSitemap.filter((s) => !slugs.includes(s) && !['clubes', 'precios'].includes(s))
    expect(fuera).toEqual([])
  })
  it('las guías con FAQ visible tienen FAQPage', () => {
    for (const s of slugs) {
      const html = fs.readFileSync(path.join(raiz, s + '.html'), 'utf8')
      if (/Preguntas frecuentes/.test(html)) expect(html, s).toContain('FAQPage')
    }
  })
})
