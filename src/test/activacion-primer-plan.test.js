// Activación (6-dic-2026): solo 4 de 20 altas tenían plan en la primera hora y 1 de ~42 marcó una sesión.
// Estos tests fijan los pasos que quitan fricción entre el alta y la primera sesión marcada.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'fs'
import { resolve } from 'path'

const leer = (f) => readFileSync(resolve(__dirname, '..', f), 'utf8')

describe('activación: del alta a la primera sesión', () => {
  const chat = leer('components/Chat.jsx')
  const app = leer('App.jsx')
  const dash = leer('components/Dashboard.jsx')

  it('la bienvenida ofrece un botón de un toque para crear el plan (sin tener que escribir "generar")', () => {
    expect(chat).toContain('Crear mi plan ahora')
    expect(chat).not.toContain('escribe **"generar"**')
  })

  it('tras generar el plan hay un botón que lleva a la sesión de hoy', () => {
    expect(chat).toContain("cta: 'ver-sesion'")
    expect(chat).toContain('Ver mi primera sesión')
    expect(chat).toContain("onNavigate('dashboard')")
  })

  it('App pasa onNavigate al chat', () => {
    const bloque = app.slice(app.indexOf('<Chat'), app.indexOf('</ErrorBoundary>', app.indexOf('<Chat')))
    expect(bloque).toContain('onNavigate={handleNavigate}')
  })

  it('"Hoy" explica la primera sesión mientras no haya ninguna completada', () => {
    expect(dash).toContain('primeraSesionPendiente')
    expect(dash).toContain('hint-primera-sesion')
  })
})
