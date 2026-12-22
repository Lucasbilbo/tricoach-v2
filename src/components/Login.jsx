import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { invitacionPendiente } from '../lib/invitacion'
import { origenPendiente } from '../lib/origen'
import { codigoSemanaPendiente, semanaPendiente } from '../lib/semanaPrevia'
import { esNavegadorIncrustado } from '../lib/navegadorIncrustado'

const GoogleSVG = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" style={{ flexShrink: 0 }}>
    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
  </svg>
)

const PUNTOS = [
  'Tu plan semanal a medida en unos minutos',
  'Un coach que responde y ajusta el plan cuando lo necesitas',
  'Running, triatlón y Hyrox, todo en español',
]

const INPUT = {
  width: '100%',
  height: 52,
  boxSizing: 'border-box',
  background: 'var(--input)',
  border: '1px solid var(--border)',
  borderRadius: 'var(--radius)',
  color: 'var(--foreground)',
  fontFamily: 'var(--font-sans)',
  fontSize: 16,
  padding: '0 16px',
}
const ENLACE = {
  background: 'none', border: 'none', color: 'var(--muted-foreground)', fontFamily: 'var(--font-sans)',
  fontSize: 14, textDecoration: 'underline', cursor: 'pointer', padding: '12px 8px', minHeight: 44,
}

// Entrar o crear cuenta con un código que llega al email (function enlace-acceso). Sirve también dentro del
// navegador de Instagram, donde Google no deja iniciar sesión.
function AccesoEmail({ principal }) {
  const [email, setEmail] = useState('')
  const [codigo, setCodigo] = useState('')
  const [enviado, setEnviado] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState('')

  async function pedir(e) {
    e.preventDefault()
    if (ocupado) return
    setOcupado(true)
    setError('')
    try {
      const { utm_source, utm_medium, utm_campaign } = origenPendiente() || {}
      const res = await fetch('/.netlify/functions/enlace-acceso', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, params: { utm_source, utm_medium, utm_campaign, inv: invitacionPendiente(), semana: codigoSemanaPendiente() } }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => null)
        throw new Error(data?.error || 'No se pudo enviar el código')
      }
      setEnviado(true)
    } catch (e) {
      console.error('Error al pedir el código:', e)
      setError(e.message === 'Failed to fetch' ? 'Revisa la conexión e inténtalo de nuevo.' : `${e.message}. Inténtalo de nuevo.`.replace('..', '.'))
    } finally {
      setOcupado(false)
    }
  }

  async function entrar(e) {
    e.preventDefault()
    if (ocupado) return
    setOcupado(true)
    setError('')
    const { error } = await supabase.auth.verifyOtp({ email: email.trim().toLowerCase(), token: codigo.replace(/\D/g, ''), type: 'email' })
      .catch(e => ({ error: e }))
    // Si va bien, App recibe la sesión y esta pantalla desaparece.
    if (error) {
      console.error('Código rechazado:', error)
      setError('Ese código no vale o ha caducado. Revísalo o pide otro.')
      setOcupado(false)
    }
  }

  const boton = {
    width: '100%', height: 52, borderRadius: 'var(--radius)', fontFamily: 'var(--font-sans)', fontSize: 15, fontWeight: 600,
    cursor: 'pointer', marginTop: 10, opacity: ocupado ? 0.7 : 1,
    background: principal || enviado ? 'var(--primary)' : 'transparent',
    color: principal || enviado ? 'var(--primary-foreground)' : 'var(--foreground)',
    border: principal || enviado ? 'none' : '1px solid var(--border)',
  }

  return (
    <form onSubmit={enviado ? entrar : pedir} style={{ width: 280, margin: '0 auto' }}>
      {enviado ? (
        <>
          <p style={{ fontSize: 14, lineHeight: 1.5, marginBottom: 12, overflowWrap: 'anywhere' }}>
            Te hemos enviado un código a <strong>{email.trim()}</strong>. Si no lo ves, mira en spam.
          </p>
          <input
            aria-label="Código" placeholder="Código" inputMode="numeric" autoComplete="one-time-code" autoFocus required maxLength={12}
            value={codigo} onChange={e => setCodigo(e.target.value)}
            style={{ ...INPUT, textAlign: 'center', letterSpacing: 4, fontSize: 20 }}
          />
          <button type="submit" disabled={ocupado} style={boton}>{ocupado ? 'Entrando…' : 'Entrar'}</button>
          <button type="button" onClick={() => { setEnviado(false); setCodigo(''); setError('') }} style={ENLACE}>Cambiar el email o pedir otro código</button>
        </>
      ) : (
        <>
          <input
            type="email" aria-label="Tu email" placeholder="tu@email.com" autoComplete="email" required
            value={email} onChange={e => setEmail(e.target.value)} style={INPUT}
          />
          <button type="submit" disabled={ocupado} style={boton}>{ocupado ? 'Enviando…' : 'Continuar con email'}</button>
        </>
      )}
      {error && <p role="alert" style={{ color: 'var(--destructive)', fontSize: 13, marginTop: 10, lineHeight: 1.5 }}>{error}</p>}
    </form>
  )
}

export default function Login({ aviso = '' }) {
  const incrustado = esNavegadorIncrustado(typeof navigator === 'undefined' ? '' : navigator.userAgent)
  const conSemana = !!semanaPendiente()
  const [hover, setHover] = useState(false)
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState(false)

  const handleGoogleLogin = async () => {
    if (cargando) return
    setCargando(true)
    setError(false)
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: window.location.origin + '/app' },
      })
      if (error) throw error
    } catch (e) {
      // Antes el botón no hacía nada visible si Google fallaba
      console.error('Error al iniciar sesión:', e)
      setError(true)
      setCargando(false)
    }
  }

  return (
    <div style={{
      position: 'relative',
      overflow: 'hidden',
      minHeight: '100vh',
      background: 'var(--background)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 'calc(env(safe-area-inset-top, 0px) + 32px) 24px 32px',
    }}>
      {/* Radial gradient decoration — top right */}
      <div style={{
        position: 'absolute',
        top: -120,
        right: -120,
        width: 480,
        height: 480,
        background: 'radial-gradient(circle, oklch(0.7 0.18 45 / 0.12) 0%, transparent 65%)',
        pointerEvents: 'none',
      }} />
      {/* Radial gradient decoration — bottom left */}
      <div style={{
        position: 'absolute',
        bottom: -80,
        left: -80,
        width: 320,
        height: 320,
        background: 'radial-gradient(circle, oklch(0.7 0.18 45 / 0.06) 0%, transparent 65%)',
        pointerEvents: 'none',
      }} />

      {/* Content */}
      <div style={{ position: 'relative', zIndex: 1, textAlign: 'center' }}>
        <h1 style={{
          fontFamily: 'var(--font-serif)',
          fontSize: 56,
          fontWeight: 700,
          color: 'var(--foreground)',
          marginBottom: 12,
          letterSpacing: '-1px',
          lineHeight: 1,
        }}>
          TriCoach AI
        </h1>
        <p style={{
          color: 'var(--muted-foreground)',
          fontSize: 17,
          lineHeight: 1.45,
          maxWidth: 320,
          margin: '0 auto 28px',
          letterSpacing: '0.01em',
        }}>
          {conSemana ? 'Tu semana está lista. Entra para que el coach la haga a tu medida.' : 'Tu entrenador personal con IA'}
        </p>

        {/* Qué te llevas */}
        <ul style={{
          listStyle: 'none',
          padding: 0,
          margin: '0 auto 32px',
          maxWidth: 300,
          textAlign: 'left',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}>
          {PUNTOS.map(texto => (
            <li key={texto} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', color: 'var(--foreground)', fontSize: 15, lineHeight: 1.4 }}>
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="var(--primary)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }}>
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
              {texto}
            </li>
          ))}
        </ul>

        {aviso && <p role="alert" style={{ color: 'var(--destructive)', fontSize: 14, margin: '0 auto 16px', maxWidth: 280, lineHeight: 1.5 }}>{aviso}</p>}

        {/* Dentro de Instagram y similares Google bloquea su login: ahí solo se ofrece el email */}
        {!incrustado && <button
          onClick={handleGoogleLogin}
          onMouseEnter={() => setHover(true)}
          onMouseLeave={() => setHover(false)}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 12,
            background: '#ffffff',
            color: '#1a1a1a',
            border: 'none',
            borderRadius: 'var(--radius)',
            width: 280,
            height: 52,
            padding: '0 20px',
            fontFamily: 'var(--font-sans)',
            fontSize: 15,
            fontWeight: 600,
            cursor: 'pointer',
            boxShadow: '0 2px 8px rgba(0,0,0,0.30)',
            transform: hover ? 'scale(1.02)' : 'scale(1)',
            transition: 'transform 0.15s ease, box-shadow 0.15s ease',
            margin: '0 auto',
          }}
        >
          <GoogleSVG />
          {cargando ? 'Conectando con Google…' : 'Continuar con Google'}
        </button>}
        {error && (
          <p role="alert" style={{ color: 'var(--destructive)', fontSize: 13, margin: '12px auto 0', maxWidth: 280 }}>
            No se pudo conectar con Google. Inténtalo de nuevo en unos segundos.
          </p>
        )}
        {!incrustado && <p style={{ color: 'var(--muted-foreground)', fontSize: 13, margin: '14px 0' }}>o sin Google</p>}
        <AccesoEmail principal={incrustado} />

        <p style={{
          color: 'var(--foreground)',
          fontSize: 14,
          fontWeight: 600,
          margin: '16px auto 0',
          maxWidth: 280,
          lineHeight: 1.5,
        }}>
          {invitacionPendiente() ? 'Invitación: 7 días de prueba Pro y 30 más, sin tarjeta' : '7 días de prueba Pro, sin tarjeta'}
        </p>
        <p style={{
          color: 'var(--muted-foreground)',
          fontSize: 13,
          margin: '2px auto 0',
          maxWidth: 280,
          lineHeight: 1.5,
        }}>
          Después, plan gratuito para siempre
        </p>

        {/* Legal */}
        <p style={{
          color: 'var(--muted-foreground)',
          fontSize: 12,
          marginTop: 24,
          maxWidth: 280,
          lineHeight: 1.6,
          margin: '20px auto 0',
        }}>
          Al continuar aceptas nuestros{' '}
          <a href="/terminos" style={{ color: 'var(--muted-foreground)', textDecoration: 'underline' }}>
            Términos
          </a>
          {' '}y{' '}
          <a href="/privacidad" style={{ color: 'var(--muted-foreground)', textDecoration: 'underline' }}>
            Política de privacidad
          </a>
        </p>
      </div>
    </div>
  )
}
