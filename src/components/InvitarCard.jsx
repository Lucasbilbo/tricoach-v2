import { useEffect, useState } from 'react'
import { pedirEnlace, cerrarInvitacionHoy } from '../lib/invitacion'
import { track } from '../lib/analytics'

// Tarjeta "Invita a un compañero" del perfil. Si el enlace no se puede cargar, no se pinta nada.
export default function InvitarCard({ userId, esProDePago, variante }) {
  const [datos, setDatos] = useState(null)
  const [copiado, setCopiado] = useState(false)
  const [cerrada, setCerrada] = useState(false)
  const enHoy = variante === 'hoy'

  useEffect(() => {
    let vivo = true
    pedirEnlace(userId).then(d => { if (vivo && d?.url) setDatos(d) }).catch(() => {})
    return () => { vivo = false }
  }, [userId])

  if (!datos || cerrada) return null

  async function compartir() {
    track('invitacion_compartida', enHoy ? { desde: 'hoy' } : undefined)
    const texto = `Prueba TriCoach AI: con mi enlace tienes ${datos.dias} días más de Pro, sin tarjeta.`
    if (navigator.share) {
      try { await navigator.share({ text: texto, url: datos.url }) } catch { /* cancelado */ }
      return
    }
    try { await navigator.clipboard.writeText(datos.url); setCopiado(true) } catch { /* se puede copiar a mano */ }
  }

  const premio = esProDePago
    ? `Quien se registre con tu enlace tiene ${datos.dias} días de Pro además de su prueba. Tú ya tienes Pro, así que tu suscripción no cambia.`
    : `Quien se registre con tu enlace tiene ${datos.dias} días de Pro además de su prueba, y tú ganas otros ${datos.dias} por cada una de las ${datos.maxPremios} primeras personas.`

  return (
    <div style={{ marginBottom: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, paddingLeft: 2 }}>
        <p style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--muted-foreground)', fontWeight: 600, margin: 0 }}>
          {enHoy ? '¿Entrenas con alguien?' : 'Invita a un compañero'}
        </p>
        {enHoy && (
          <button
            onClick={() => { cerrarInvitacionHoy(); setCerrada(true) }}
            aria-label="Cerrar"
            style={{ background: 'none', border: 'none', color: 'var(--muted-foreground)', fontSize: 16, cursor: 'pointer', padding: 4 }}
          >
            ✕
          </button>
        )}
      </div>
      <div style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 12, padding: 16 }}>
        <p style={{ fontSize: 13, color: 'var(--muted-foreground)', lineHeight: 1.5, marginBottom: 12 }}>
          {premio} Sin tarjeta. Máximo {datos.maxInvitados} personas por enlace.
        </p>
        <input
          readOnly
          value={datos.url}
          aria-label="Tu enlace de invitación"
          onFocus={e => e.target.select()}
          style={{ width: '100%', background: 'var(--secondary)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--foreground)', fontFamily: 'var(--font-sans)', fontSize: 13, padding: '10px 12px', marginBottom: 12 }}
        />
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <button
            onClick={compartir}
            style={{ background: 'var(--primary)', color: 'var(--primary-foreground)', border: 'none', borderRadius: 24, padding: '8px 18px', fontFamily: 'var(--font-sans)', fontSize: 14, fontWeight: 700, cursor: 'pointer' }}
          >
            {copiado ? 'Enlace copiado' : 'Compartir enlace'}
          </button>
          {typeof navigator !== 'undefined' && !navigator.share && (
            <a
              href={`https://wa.me/?text=${encodeURIComponent(`Prueba TriCoach AI: con mi enlace tienes ${datos.dias} días más de Pro, sin tarjeta. ${datos.url}`)}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => track('invitacion_compartida', { via: 'whatsapp', ...(enHoy ? { desde: 'hoy' } : {}) })}
              style={{ fontSize: 13, color: 'var(--primary)', fontWeight: 600, textDecoration: 'none' }}
            >
              Enviar por WhatsApp
            </a>
          )}
          <span style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>
            {datos.invitados} {datos.invitados === 1 ? 'registro' : 'registros'} con tu enlace
            {!esProDePago && datos.premios > 0 ? ` · ${datos.premios * datos.dias} días ganados` : ''}
          </span>
        </div>
      </div>
    </div>
  )
}
