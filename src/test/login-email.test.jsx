// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react'
import Login from '../components/Login'
import Onboarding from '../components/Onboarding'
import { guardarSemana } from '../lib/semanaPrevia'

const verifyOtp = vi.fn(async () => ({ error: { message: 'no' } }))
vi.mock('../lib/supabase', () => ({ supabase: { auth: { signInWithOAuth: vi.fn(), verifyOtp: (...a) => verifyOtp(...a) } } }))
afterEach(() => { cleanup(); localStorage.clear(); vi.restoreAllMocks(); vi.unstubAllGlobals() })

describe('entrar con email', () => {
  it('pide el código, lo comprueba y avisa si no vale', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    guardarSemana('running_principiante_247_t')
    const fetch = vi.fn(async () => ({ ok: true, json: async () => ({ ok: true }) }))
    vi.stubGlobal('fetch', fetch)
    render(<Login />)
    fireEvent.change(screen.getByLabelText('Tu email'), { target: { value: 'Ana@correo.com' } })
    fireEvent.click(screen.getByText('Continuar con email'))
    await waitFor(() => screen.getByLabelText('Código'))
    expect(JSON.parse(fetch.mock.calls[0][1].body).params.semana).toBe('running_principiante_247_t')
    fireEvent.change(screen.getByLabelText('Código'), { target: { value: '482 913' } })
    fireEvent.click(screen.getByText('Entrar'))
    await waitFor(() => screen.getByRole('alert'))
    expect(verifyOtp).toHaveBeenCalledWith({ email: 'ana@correo.com', token: '482913', type: 'email' })
  })
  it('dentro de Instagram no enseña el botón de Google, que ahí no funciona', () => {
    vi.spyOn(window.navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (iPhone) Instagram 361.0')
    render(<Login />)
    expect(screen.queryByText('Continuar con Google')).toBeNull()
    expect(screen.getByText('Continuar con email')).toBeDefined()
  })
})

it('el onboarding no vuelve a preguntar lo elegido en la semana de muestra', () => {
  guardarSemana('running_intermedio_247_t')
  render(<Onboarding userId="1" onComplete={vi.fn()} />)
  fireEvent.change(screen.getByPlaceholderText('Tu nombre'), { target: { value: 'Ana' } })
  fireEvent.click(screen.getByText('Siguiente'))
  expect(screen.getByText('¿Cuáles son tus próximas carreras?')).toBeDefined()
})
