// Tarjeta de invitación del perfil: texto según plan y nada si el enlace no carga.
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, cleanup, waitFor } from '@testing-library/react'
import InvitarCard from '../components/InvitarCard'

const datos = { url: 'https://getricoach.com/app?inv=abc', invitados: 2, premios: 2, maxInvitados: 30, maxPremios: 3, dias: 30 }
const responder = r => vi.stubGlobal('fetch', vi.fn(async () => r))
afterEach(() => { cleanup(); vi.unstubAllGlobals() })

describe('InvitarCard', () => {
  it('Free: enlace, premio para ambos y días ganados', async () => {
    responder({ ok: true, json: async () => datos })
    render(<InvitarCard userId="u" esProDePago={false} />)
    expect((await screen.findByLabelText('Tu enlace de invitación')).value).toBe(datos.url)
    expect(document.body.textContent).toContain('tú ganas otros 30')
    expect(document.body.textContent).toContain('60 días ganados')
  })
  it('Pro de pago: no promete premio al que invita', async () => {
    responder({ ok: true, json: async () => datos })
    render(<InvitarCard userId="u" esProDePago />)
    await screen.findByLabelText('Tu enlace de invitación')
    expect(document.body.textContent).toContain('tu suscripción no cambia')
    expect(document.body.textContent).not.toContain('ganas')
  })
  it('si falla, no pinta nada', async () => {
    responder({ ok: false, status: 500 })
    const { container } = render(<InvitarCard userId="u" />)
    await waitFor(() => expect(fetch).toHaveBeenCalled())
    expect(container.innerHTML).toBe('')
  })
})

import { haCompletadoSesion, invitacionHoyCerrada, cerrarInvitacionHoy, CLAVE_CIERRE_HOY } from '../lib/invitacion'
import { fireEvent } from '@testing-library/react'

describe('InvitarCard en Hoy', () => {
  it('variante hoy: título propio y se cierra recordándolo 14 días', async () => {
    localStorage.clear()
    responder({ ok: true, json: async () => datos })
    const { container } = render(<InvitarCard userId="u" variante="hoy" />)
    await screen.findByLabelText('Tu enlace de invitación')
    expect(document.body.textContent).toContain('¿Entrenas con alguien?')
    fireEvent.click(screen.getByLabelText('Cerrar'))
    expect(container.innerHTML).toBe('')
    expect(invitacionHoyCerrada()).toBe(true)
    expect(invitacionHoyCerrada(Date.now() + 15 * 86400000)).toBe(false)
  })
  it('la del perfil no tiene botón de cerrar', async () => {
    responder({ ok: true, json: async () => datos })
    render(<InvitarCard userId="u" />)
    await screen.findByLabelText('Tu enlace de invitación')
    expect(screen.queryByLabelText('Cerrar')).toBeNull()
  })
})

describe('haCompletadoSesion', () => {
  it('solo cuenta sesiones completadas que no son descanso', () => {
    expect(haCompletadoSesion(null)).toBe(false)
    expect(haCompletadoSesion({ sesiones: [{ tipo: 'Correr', completada: false }] })).toBe(false)
    expect(haCompletadoSesion({ sesiones: [{ tipo: 'Descanso', completada: true }] })).toBe(false)
    expect(haCompletadoSesion({ sesiones: [{ tipo: 'Descanso' }, { tipo: 'Bici', completada: true }] })).toBe(true)
  })
  it('sin cierre previo no está cerrada', () => {
    localStorage.removeItem(CLAVE_CIERRE_HOY)
    expect(invitacionHoyCerrada()).toBe(false)
    cerrarInvitacionHoy()
    expect(invitacionHoyCerrada()).toBe(true)
  })
})

describe('InvitarCard WhatsApp', () => {
  it('sin Web Share ofrece WhatsApp con el enlace', async () => {
    responder({ ok: true, json: async () => datos })
    render(<InvitarCard userId="u" />)
    const a = await screen.findByText('Enviar por WhatsApp')
    expect(a.getAttribute('href')).toContain('wa.me')
    expect(decodeURIComponent(a.getAttribute('href'))).toContain(datos.url)
  })
})
