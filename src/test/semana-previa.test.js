// Semana de muestra sin registro (static/semana.js) y su paso al onboarding (dic-2026).
import { describe, it, expect } from 'vitest'
import { createRequire } from 'module'
import { readFileSync } from 'fs'
import { join } from 'path'
import { leerCodigoSemana } from '../lib/semanaPrevia'
import { esNavegadorIncrustado } from '../lib/navegadorIncrustado'
const require = createRequire(import.meta.url)
const sem = require('../../static/semana.js')
const leer = f => readFileSync(join(__dirname, '../..', f), 'utf8')

// Todas las combinaciones de días posibles (2 a 7 días)
const combinaciones = Array.from({ length: 128 }, (_, m) => [0, 1, 2, 3, 4, 5, 6].filter(d => m & (1 << d))).filter(d => d.length >= 2)

describe('semana de muestra', () => {
  it('toda combinación da una sesión por día elegido, con descanso, y principiantes a 60 min como mucho', () => {
    for (const deporte of Object.keys(sem.DEPORTES)) for (const nivel of Object.keys(sem.NIVELES)) for (const dias of combinaciones) {
      const s = sem.generar({ deporte, nivel, dias })
      const con = s.map((x, i) => (x ? i : -1)).filter(i => i >= 0)
      expect(con.length).toBe(Math.min(dias.length, 6))
      expect(con.every(d => dias.includes(d))).toBe(true)
      for (const x of s.filter(Boolean)) {
        expect(x.min).toBeGreaterThan(0)
        expect(x.que).toBeTruthy()
        if (nivel === 'principiante') expect(x.min).toBeLessThanOrEqual(60)
      }
    }
  })
  it('la larga va en fin de semana y la exigente no queda pegada si hay sitio', () => {
    const s = sem.generar({ deporte: 'running', nivel: 'intermedio', dias: [1, 3, 6] })
    expect(s[6].nombre).toBe('Tirada larga')
    expect(s[3].nombre).toBe('Carrera con cambios de ritmo')
    const t = sem.generar({ deporte: 'triatlon', nivel: 'intermedio', dias: [1, 3, 5, 6] })
    expect([t[1].nombre, t[5].nombre]).toEqual(['Bici con ritmo', 'Técnica de natación'])
  })
  it('con menos de dos días no inventa una semana', () => {
    expect(sem.generar({ dias: [2] })).toBe(null)
    expect(sem.generar()).toBe(null)
  })
  it('el código que genera la web lo entiende la app', () => {
    const op = { deporte: 'triatlon', nivel: 'avanzado', dias: [6, 0, 2], momento: 'm' }
    expect(leerCodigoSemana(sem.codigo(op))).toEqual({ deporte: 'triatlon', nivel: 'avanzado', disponibilidad: ['Lunes mañana', 'Miércoles mañana', 'Domingo mañana'] })
  })
  it('un código manipulado se ignora', () => {
    for (const c of [null, '', 'padel_principiante_1_m', 'running_principiante_8_m', '<script>', 'running_principiante__t']) expect(leerCodigoSemana(c)).toBe(null)
  })
  it('conserva el origen de la visita', () => {
    const op = { deporte: 'hyrox', nivel: 'intermedio', dias: [0, 5], momento: 't' }
    expect(sem.urlApp(op, '?utm_source=guia&utm_campaign=primer-hyrox', 'pagina')).toBe('/app?utm_source=guia&utm_campaign=primer-hyrox&semana=hyrox_intermedio_16_t')
    expect(sem.urlApp(op, '', 'landing')).toContain('utm_source=semana&utm_medium=landing')
  })
  it('está en la landing y en su página, y las guías llevan a ella', () => {
    for (const f of ['landing.html', 'plan-entrenamiento-personalizado-gratis.html']) {
      expect(leer(f)).toContain('data-semana=')
      expect(leer(f)).toContain('src="/semana.js"')
    }
    expect(leer('plan-triatlon-sprint.html')).toContain('/plan-entrenamiento-personalizado-gratis?deporte=triatlon&amp;utm_source=guia')
  })
})

describe('navegador dentro de otra app', () => {
  it('reconoce Instagram y no molesta en Chrome ni Safari', () => {
    expect(esNavegadorIncrustado('Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/22B83 Instagram 361.0.0.35.82')).toBe(true)
    expect(esNavegadorIncrustado('Mozilla/5.0 (Linux; Android 14; Pixel 8; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0 Mobile Safari/537.36')).toBe(true)
    expect(esNavegadorIncrustado('Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36')).toBe(false)
    expect(esNavegadorIncrustado('Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1')).toBe(false)
  })
})
