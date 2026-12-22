// Calculadora de calorías al correr: lógica pura en un <script> propio de la página.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'fs'
import { join } from 'path'

const html = readFileSync(join(__dirname, '../../calculadora-calorias-correr.html'), 'utf8')
const bloque = html.split('<script>').map(s => s.split('</script>')[0]).find(s => s.includes('window.__ccCalc='))
const win = {}
new Function('window', bloque)(win)
const { calorias } = win.__ccCalc

describe('calculadora de calorías al correr', () => {
  it('neto ≈ 1,036 × peso × distancia (70 kg, 10 km ≈ 725 kcal)', () => {
    expect(Math.round(calorias(70, 10).neto)).toBe(725)
  })
  it('el rango es ±15 %', () => {
    const x = calorias(60, 10)
    expect(x.min).toBeCloseTo(x.neto * 0.85, 5)
    expect(x.max).toBeCloseTo(x.neto * 1.15, 5)
  })
  it('lleva WebApplication y CTA con utm, y no menciona Strava', () => {
    expect(html).toMatch(/"@type": ?"WebApplication"/)
    expect(html).toContain('utm_campaign=calculadora-calorias-correr')
    expect(html).not.toMatch(/strava/i)
  })
})
