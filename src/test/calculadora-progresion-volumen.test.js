// Planificador de progresión de volumen: lógica pura en un <script> propio de la página.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'fs'
import { join } from 'path'

const html = readFileSync(join(__dirname, '../../calculadora-progresion-volumen-semanal.html'), 'utf8')
const bloque = html.split('<script>').map(s => s.split('</script>')[0]).find(s => s.includes('window.__pvPlan='))
const win = {}
new Function('window', bloque)(win)
const { planVolumen } = win.__pvPlan

describe('planificador de progresión de volumen', () => {
  const f = planVolumen({ inicial: 100, objetivo: 200, aumento: 10, cadaDescarga: 4, semanas: 8 })
  it('la semana 1 es el volumen actual y sube el porcentaje elegido', () => {
    expect(f[0]).toMatchObject({ semana: 1, tipo: 'Carga', minutos: 100 })
    expect(f[1].minutos).toBe(110)
    expect(f[2].minutos).toBe(121)
  })
  it('cada cuarta semana es de descarga (-30 %) y la siguiente retoma desde la última carga', () => {
    expect(f[3]).toMatchObject({ tipo: 'Descarga', minutos: Math.round(121 * 0.7) })
    expect(f[4]).toMatchObject({ tipo: 'Carga', minutos: 133 })
  })
  it('sin descarga todas las semanas son de carga y nunca pasa del objetivo', () => {
    const g = planVolumen({ inicial: 100, objetivo: 120, aumento: 12, cadaDescarga: 0, semanas: 8 })
    expect(g.every(x => x.tipo === 'Carga')).toBe(true)
    expect(Math.max(...g.map(x => x.minutos))).toBe(120)
  })
  it('la página no menciona Strava', () => expect(html).not.toMatch(/strava/i))
})
