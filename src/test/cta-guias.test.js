// CTA de las guías: etiquetados con UTM (para saber qué guía trae altas) y un CTA corto bajo el «Resumen rápido».
import { describe, it, expect } from 'vitest'
import { readdirSync, readFileSync } from 'fs'
import { join } from 'path'
import { createRequire } from 'module'
const require = createRequire(import.meta.url)
const { EXCLUIR } = require('../../scripts/cta-guias.js')

const raiz = join(__dirname, '../..')
const guias = readdirSync(raiz).filter(f => f.endsWith('.html')).map(f => f.replace('.html', '')).filter(s => !EXCLUIR.test(s))

describe('CTA de las guías', () => {
  it('hay guías', () => expect(guias.length).toBeGreaterThan(30))
  for (const slug of guias) {
    it(`${slug}: CTA de nav y final con utm de guía`, () => {
      const html = readFileSync(join(raiz, slug + '.html'), 'utf8')
      expect(html).toContain(`href="https://getricoach.com/app?utm_source=guia&amp;utm_medium=nav&amp;utm_campaign=${slug}" class="nav-cta"`)
      expect(html).toContain(`utm_medium=fin&amp;utm_campaign=${slug}" class="btn-primary"`)
      if (html.includes('Resumen rápido')) {
        expect(html).toContain(`utm_medium=inline&amp;utm_campaign=${slug}`)
        expect(html).toContain('.cta-inline {')
      }
      expect(html).not.toMatch(/strava/i)
    })
  }
})
