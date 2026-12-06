import { useEffect, useState } from 'react'
import { pedirEstadoTestimonio, enviarTestimonio, retirarTestimonio, cerrarTestimonio } from '../lib/testimonio'
import { track } from '../lib/analytics'

const ETIQUETA = { pendiente: 'En revisión', aprobado: 'Publicada', rechazado: 'No publicada' }

// Pide la opinión a quien ya ha marcado sesiones. variante 'hoy': se puede cerrar (30 días) y desaparece al enviar.
// variante 'perfil': además enseña lo enviado y permite retirarlo. Si el servidor no responde, no pinta nada.
export default function TestimonioCard({ userId, nombreInicial = '', variante }) {
  const [est, setEst] = useState(null)
  const [texto, setTexto] = useState('')
  const [nombre, setNombre] = useState(String(nombreInicial || '').trim().split(/\s+/)[0] || '')
  const [ok, setOk] = useState(false)
  const [acepto, setAcepto] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')
  const [cerrada, setCerrada] = useState(false)
  const enHoy = variante === 'hoy'

  useEffect(() => {
    let vivo = true
    pedirEstadoTestimonio(userId).then(d => { if (vivo) setEst(d) }).catch(() => {})
    return () => { vivo = false }
  }, [userId])

  if (!est || cerrada) return null
  if (est.enviado && enHoy && !ok) return null
  if (!est.enviado && !est.puede) return null

  async function enviar(e) {
    e.preventDefault()
    setError('')
    setEnviando(true)
    try {
      await enviarTestimonio(userId, { texto, nombre, consentimiento: acepto })
      track('testimonio_enviado')
      setOk(true)
      setEst({ enviado: true, estado: 'pendiente', texto, nombre })
    } catch (err) {
      setError(err.message || 'No se pudo enviar')
    }
    setEnviando(false)
  }

  async function retirar() {
    try { await retirarTestimonio(userId); setEst(null); setCerrada(true) } catch { setError('No se pudo retirar') }
  }

  const titulo = est.enviado ? 'Tu opinión' : '¿Qué tal te va con TriCoach?'
  const campo = { width: '100%', background: 'var(--secondary)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--foreground)', fontFamily: 'var(--font-sans)', fontSize: 14, padding: '10px 12px', marginBottom: 10, boxSizing: 'border-box' }

  return (
    <div style={{ marginBottom: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, paddingLeft: 2 }}>
        <p style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--muted-foreground)', fontWeight: 600, margin: 0 }}>{titulo}</p>
        {enHoy && !est.enviado && (
          <button onClick={() => { cerrarTestimonio(); setCerrada(true) }} aria-label="Cerrar" style={{ background: 'none', border: 'none', color: 'var(--muted-foreground)', fontSize: 16, cursor: 'pointer', padding: 4 }}>✕</button>
        )}
      </div>
      <div style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 12, padding: 16 }}>
        {est.enviado ? (
          <>
            <p style={{ fontSize: 13, color: 'var(--foreground)', lineHeight: 1.5, margin: '0 0 8px' }}>
              {ok ? 'Gracias. ' : ''}«{est.texto}»
            </p>
            <p style={{ fontSize: 12, color: 'var(--muted-foreground)', margin: '0 0 10px' }}>
              {ETIQUETA[est.estado] || 'En revisión'}. Solo se publica si la revisamos y la aprobamos, tal cual la escribiste. Puedes retirarla cuando quieras.
            </p>
            {error && <p role="alert" style={{ fontSize: 12, color: 'var(--destructive, #e5484d)', margin: '0 0 8px' }}>{error}</p>}
            {!enHoy && (
              <button onClick={retirar} style={{ background: 'none', border: '1px solid var(--border)', borderRadius: 24, padding: '6px 14px', color: 'var(--muted-foreground)', fontFamily: 'var(--font-sans)', fontSize: 13, cursor: 'pointer' }}>
                Retirar mi opinión
              </button>
            )}
          </>
        ) : (
          <form onSubmit={enviar}>
            <p style={{ fontSize: 13, color: 'var(--muted-foreground)', lineHeight: 1.5, margin: '0 0 12px' }}>
              Ya llevas varias sesiones marcadas. Si quieres, cuéntanos en pocas palabras qué te aporta. Con tu permiso y tras revisarla, podría salir en la web.
            </p>
            <textarea
              value={texto}
              onChange={e => setTexto(e.target.value)}
              maxLength={est.maxTexto}
              rows={3}
              placeholder="Lo que te ha servido, con tus palabras"
              aria-label="Tu opinión"
              style={{ ...campo, resize: 'vertical' }}
            />
            <input
              value={nombre}
              onChange={e => setNombre(e.target.value)}
              maxLength={est.maxNombre}
              placeholder="Cómo quieres aparecer (vacío = anónimo)"
              aria-label="Nombre que se mostrará"
              style={campo}
            />
            <label style={{ display: 'flex', gap: 8, alignItems: 'flex-start', fontSize: 12, color: 'var(--muted-foreground)', lineHeight: 1.4, marginBottom: 12 }}>
              <input type="checkbox" checked={acepto} onChange={e => setAcepto(e.target.checked)} style={{ marginTop: 2 }} />
              <span>Acepto que TriCoach AI publique este texto y el nombre indicado en su web. Puedo retirarlo cuando quiera desde mi perfil.</span>
            </label>
            {error && <p role="alert" style={{ fontSize: 12, color: 'var(--destructive, #e5484d)', margin: '0 0 8px' }}>{error}</p>}
            <button
              type="submit"
              disabled={enviando || !acepto || texto.trim().length < (est.minTexto || 20)}
              style={{ background: 'var(--primary)', color: 'var(--primary-foreground)', border: 'none', borderRadius: 24, padding: '8px 18px', fontFamily: 'var(--font-sans)', fontSize: 14, fontWeight: 700, cursor: 'pointer', opacity: (enviando || !acepto || texto.trim().length < (est.minTexto || 20)) ? 0.5 : 1 }}
            >
              {enviando ? 'Enviando…' : 'Enviar'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
