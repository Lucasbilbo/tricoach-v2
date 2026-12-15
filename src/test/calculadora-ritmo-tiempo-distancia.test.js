// Calculadora de ritmo, tiempo y distancia: lógica pura en un <script> propio de la página.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'fs'
import { join } from 'path'

const html = readFileSync(join(__dirname, '../../calculadora-ritmo-tiempo-distancia.html'), 'utf8')
const bloque = html.split('<script>').map(s => s.split('</script>')[0]).find(s => s.includes('window.__rtCalc='))
const win = {}
new Function('window', bloque)(win)
const { calcular } = win.__rtCalc

describe('calculadora de ritmo, tiempo y distancia', () => {
  it('tiempo = distancia × ritmo (8 km a 5:30 son 44 min)', () => {
    expect(calcular({ modo: 'tiempo', km: 8, ritmoSeg: 330 }).tiempoSeg).toBe(2640)
  })
  it('ritmo = tiempo ÷ distancia (10 km en 50 min son 5:00)', () => {
    expect(calcular({ modo: 'ritmo', km: 10, tiempoSeg: 3000 }).ritmoSeg).toBe(300)
  })
  it('distancia = tiempo ÷ ritmo (45 min a 6:00 son 7,5 km)', () => {
    expect(calcular({ modo: 'distancia', tiempoSeg: 2700, ritmoSeg: 360 }).km).toBe(7.5)
  })
  it('lleva WebApplication y CTA con utm, y no menciona Strava', () => {
    expect(html).toMatch(/"@type": ?"WebApplication"/)
    expect(html).toContain('utm_campaign=calculadora-ritmo-tiempo-distancia')
    expect(html).not.toMatch(/strava/i)
  })
})
