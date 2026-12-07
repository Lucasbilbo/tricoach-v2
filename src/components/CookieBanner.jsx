import { useState, useEffect } from 'react'
import { setAnalyticsConsent } from '../lib/analytics'

export default function CookieBanner() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const accepted = localStorage.getItem('cookies_accepted')
    if (!accepted) setVisible(true)
  }, [])

  function accept() {
    localStorage.setItem('cookies_accepted', 'true')
    setAnalyticsConsent(true)
    setVisible(false)
  }

  function reject() {
    localStorage.setItem('cookies_accepted', 'true')
    setAnalyticsConsent(false)
    setVisible(false)
  }

  if (!visible) return null

  return (
    <div style={{
      position: 'fixed',
      bottom: 0,
      left: 0,
      right: 0,
      background: 'var(--card, #1a1a1a)',
      borderTop: '1px solid var(--border, #2a2a2a)',
      color: 'white',
      padding: '12px 16px calc(12px + env(safe-area-inset-bottom, 0px))',
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
      zIndex: 1000
    }}>
      <p style={{ margin: 0, fontSize: 13, lineHeight: 1.4, flex: '1 1 260px' }}>
        Usamos cookies esenciales para el funcionamiento de la app y, si lo aceptas, cookies analíticas para mejorar el servicio.
        Consulta nuestra{' '}
        <a href="/privacidad" style={{ color: 'var(--primary, #FF6B2B)' }}>política de privacidad</a> y{' '}
<a href="/terminos" style={{ color: 'var(--primary, #FF6B2B)' }}>términos de uso</a>.
      </p>
      <div style={{ display: 'flex', gap: 8, flex: '1 1 auto', justifyContent: 'flex-end' }}>
        <button
          onClick={reject}
          style={{
            background: 'transparent',
            color: 'white',
            border: '1px solid #555',
            padding: '10px 16px',
            borderRadius: 6,
            cursor: 'pointer',
            whiteSpace: 'nowrap',
            flex: '1 1 auto',
            fontSize: 14
          }}
        >
          Solo esenciales
        </button>
        <button
          onClick={accept}
          style={{
            background: 'var(--primary, #FF6B2B)',
            color: '#0a0705',
            fontWeight: 700,
            border: 'none',
            padding: '10px 16px',
            borderRadius: 6,
            cursor: 'pointer',
            whiteSpace: 'nowrap',
            flex: '1 1 auto',
            fontSize: 14
          }}
        >
          Aceptar
        </button>
      </div>
    </div>
  )
}