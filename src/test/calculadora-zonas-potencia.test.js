// Calculadora de zonas de potencia (FTP): la lógica pura vive en un <script> propio de la página.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'fs'
import { join } from 'path'

const html = readFileSync(join(__dirname, '../../calculadora-zonas-potencia-ciclismo.html'), 'utf8')
const bloque = html.split('<script>').map(s => s.split('</script>')[0]).find(s => s.includes('window.__ftpZonas='))
const win = {}
new Function('window', bloque)(win)
const { calcFtp, calcZonas } = win.__ftpZonas

describe('calculadora de zonas de potencia', () => {
  it('FTP = 95 % de la potencia media de 20 minutos', () => {
    expect(calcFtp('test', 200)).toBe(190)
    expect(calcFtp('test', 220)).toBe(209)
  })
  it('si ya conoces tu FTP, no la modifica', () => expect(calcFtp('ftp', 250)).toBe(250))
  it('siete zonas como porcentaje de la FTP', () => {
    const z = calcZonas(200)
    expect(z).toHaveLength(7)
    expect(z[0]).toMatchObject({ id: 'Z1', min: 0, max: 110 })
    expect(z[1]).toMatchObject({ id: 'Z2', min: 112, max: 150 })
    expect(z[3]).toMatchObject({ id: 'Z4', min: 182, max: 210 })
    expect(z[6]).toMatchObject({ id: 'Z7', min: 302, max: null })
  })
  it('la página no menciona Strava y enlaza la guía de bici', () => {
    expect(html).not.toMatch(/strava/i)
    expect(html).toContain('href="/bici-para-triatlon"')
  })
})
