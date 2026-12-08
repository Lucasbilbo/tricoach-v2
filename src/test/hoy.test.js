import { describe, it, expect } from 'vitest'
import { readFileSync } from 'fs'
import { resolve } from 'path'
import { sesionesPendientes, resumenSemana, textoSemanaPasada, mensajeCierre, hoyLocal, diaHoy, claveDescarte } from '../lib/hoy'

const plan = {
  id: 'p1', semana: '2026-12-07',
  sesiones: [
    { dia: 'Lunes', tipo: 'Correr', completada: false },
    { dia: 'Martes', tipo: 'Descanso' },
    { dia: 'Miércoles', tipo: 'Bici', completada: true },
    { dia: 'Jueves', tipo: 'Nadar', completada: false },
    { dia: 'Viernes', tipo: 'Fuerza', completada: false },
  ],
}

describe('Hoy: retención', () => {
  it('lista sesiones pasadas sin marcar (no descanso, no hechas, no futuras)', () => {
    const r = sesionesPendientes(plan, '2026-12-11')
    expect(r.map(s => s.dia)).toEqual(['Jueves', 'Lunes'])
    expect(sesionesPendientes(plan, '2026-12-07')).toEqual([])
  })
  it('respeta las descartadas con "No pude"', () => {
    const r = sesionesPendientes(plan, '2026-12-11', [claveDescarte('p1', 'Jueves')])
    expect(r.map(s => s.dia)).toEqual(['Lunes'])
  })
  it('resumen y textos', () => {
    expect(resumenSemana(plan)).toEqual({ hechas: 1, total: 4 })
    expect(textoSemanaPasada(plan)).toContain('1 de 4')
    expect(textoSemanaPasada(null)).toBeNull()
    expect(mensajeCierre(plan)).toContain('Te quedan 3')
  })
  it('hoy usa la fecha local del dispositivo, no toISOString', () => {
    const d = new Date(2026, 11, 7, 0, 30)
    expect(hoyLocal(d)).toBe('2026-12-07')
    expect(diaHoy(d)).toBe('Lunes')
  })
  it('Dashboard genera la semana en el sitio, avisa si falla y usa la vía canónica', () => {
    const dash = readFileSync(resolve(__dirname, '../components/Dashboard.jsx'), 'utf8')
    expect(dash).toContain('handleGenerarSemana')
    expect(dash).toContain('setErrorGuardar(true)')
    expect(dash).toContain('SesionesPendientes')
    expect(dash.match(/completarSesion\(/g).length).toBe(1)
  })
})

import { semanaDelCiclo } from '../lib/cycles'
describe('semana del ciclo', () => {
  it('cuenta semanas completas: de jueves a domingo sigue siendo la misma semana', () => {
    expect(semanaDelCiclo('2026-12-07', '2026-12-07')).toBe(1)
    expect(semanaDelCiclo('2026-12-07', '2026-12-11')).toBe(1)
    expect(semanaDelCiclo('2026-12-07', '2026-12-13')).toBe(1)
    expect(semanaDelCiclo('2026-12-07', '2026-12-14')).toBe(2)
    expect(semanaDelCiclo('2026-12-14', '2026-12-07')).toBe(1)
  })
})
