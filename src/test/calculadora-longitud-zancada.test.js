// Calculadora de longitud de zancada: lógica pura en un <script> propio de la página.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'fs'
import { join } from 'path'

const html = readFileSync(join(__dirname, '../../calculadora-longitud-zancada.html'), 'utf8')
const bloque = html.split('<script>').map(s => s.split('</script>')[0]).find(s => s.includes('window.__lzCalc='))
const win = {}
new Function('window', bloque)(win)
const { zancada } = win.__lzCalc

describe('calculadora de longitud de zancada', () => {
  it('5:00/km son 200 m/min y 12 km/h', () => {
    const x = zancada(300, 170)
    expect(x.velMmin).toBeCloseTo(200, 5)
    expect(x.velKmh).toBeCloseTo(12, 5)
  })
  it('paso = velocidad ÷ cadencia (200 m/min y 170 pasos/min ≈ 1,18 m) y zancada = 2 pasos', () => {
    const x = zancada(300, 170)
    expect(x.paso).toBeCloseTo(1.176, 3)
    expect(x.zancada).toBeCloseTo(x.paso * 2, 8)
  })
  it('más cadencia a igual ritmo acorta el paso', () => {
    expect(zancada(300, 180).paso).toBeLessThan(zancada(300, 170).paso)
  })
  it('lleva WebApplication y CTA con utm, y no menciona Strava', () => {
    expect(html).toMatch(/"@type": ?"WebApplication"/)
    expect(html).toContain('utm_campaign=calculadora-longitud-zancada')
    expect(html).not.toMatch(/strava/i)
    expect(html).toContain('/como-correr-mas-rapido')
  })
})
