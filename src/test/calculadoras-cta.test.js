// Toda calculadora gratuita termina su resultado con un CTA a /app etiquetado (para medir altas por herramienta).
import { describe, it, expect } from 'vitest'
import { readdirSync, readFileSync } from 'fs'
import { join } from 'path'

const raiz = join(__dirname, '../..')
const calcs = readdirSync(raiz).filter(f => /^calculadora-.*\.html$/.test(f))

describe('CTA de las calculadoras', () => {
  it('hay calculadoras', () => expect(calcs.length).toBeGreaterThan(10))
  for (const f of calcs) {
    it(`${f}: CTA de resultado con utm y WebApplication`, () => {
      const html = readFileSync(join(raiz, f), 'utf8')
      expect(html).toContain('cta-resultado')
      expect(html).toContain('utm_source=calculadora&amp;utm_medium=resultado')
      // el CTA lleva a la semana de muestra (sin registro) y va etiquetado con la herramienta
      expect(html).toContain(`href="/plan-entrenamiento-personalizado-gratis?deporte=`)
      expect(html).toContain(`utm_medium=resultado&amp;utm_campaign=${f.replace('.html', '')}"`)
      expect(html).toMatch(/"@type": ?"WebApplication"/)
      expect(html).not.toMatch(/strava/i)
    })
  }
})
