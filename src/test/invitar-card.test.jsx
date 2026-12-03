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
