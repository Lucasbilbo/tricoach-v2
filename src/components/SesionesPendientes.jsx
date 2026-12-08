import { useState } from 'react'

// "¿Hiciste esta sesión?": permite marcar desde Hoy una sesión pasada que se quedó sin marcar.
// onMarcar(dia, rpe) llama a la vía canónica (completarSesion) desde Dashboard.
export default function SesionesPendientes({ sesiones, onMarcar, onDescartar }) {
  const [abierta, setAbierta] = useState(null)
  const [rpe, setRpe] = useState(6)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState(false)

  if (!sesiones?.length) return null

  async function guardar(dia) {
    setGuardando(true)
    setError(false)
    try {
      await onMarcar(dia, rpe)
      setAbierta(null)
    } catch {
      setError(true)
    } finally {
      setGuardando(false)
    }
  }

  return (
    <div data-testid="sesiones-pendientes" style={{
      background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 12,
      padding: '14px 16px', marginBottom: 12,
    }}>
      <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 10 }}>
        ¿Hiciste estas sesiones?
      </p>
      {sesiones.map(s => (
        <div key={s.dia} style={{ borderTop: '1px solid var(--border)', paddingTop: 10, marginTop: 10 }}>
          <p style={{ fontSize: 14, fontWeight: 600, marginBottom: 2 }}>{s.dia} · {s.tipo}{s.subtipo ? ` · ${s.subtipo}` : ''}</p>
          <p style={{ fontSize: 12, color: 'var(--muted-foreground)', marginBottom: 10 }}>{s.duracion_min} min</p>
          {abierta === s.dia ? (
            <div>
              <p style={{ fontSize: 12, color: 'var(--muted-foreground)', marginBottom: 8 }}>¿Qué esfuerzo sentiste? (1 suave, 10 máximo)</p>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => (
                  <button key={n} type="button" aria-label={`Esfuerzo ${n} de 10`} aria-pressed={rpe === n} onClick={() => setRpe(n)}
                    style={{
                      width: 40, height: 40, borderRadius: '50%', fontSize: 14, fontWeight: 700, cursor: 'pointer',
                      background: rpe === n ? 'var(--primary)' : 'var(--secondary)',
                      color: rpe === n ? 'var(--primary-foreground)' : 'var(--muted-foreground)',
                      border: rpe === n ? 'none' : '1px solid var(--border)',
                    }}>{n}</button>
                ))}
              </div>
              {error && <p role="alert" style={{ fontSize: 12, color: 'var(--destructive)', marginBottom: 8 }}>No se pudo guardar. Inténtalo de nuevo.</p>}
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" disabled={guardando} onClick={() => guardar(s.dia)}
                  style={{ flex: 1, minHeight: 44, borderRadius: 99, border: 'none', background: 'var(--success)', color: 'oklch(0.13 0.01 60)', fontWeight: 700, fontSize: 14, cursor: 'pointer' }}>
                  {guardando ? 'Guardando…' : 'Guardar'}
                </button>
                <button type="button" onClick={() => setAbierta(null)}
                  style={{ minHeight: 44, padding: '0 16px', borderRadius: 99, border: '1px solid var(--border)', background: 'var(--secondary)', color: 'var(--muted-foreground)', fontSize: 13, cursor: 'pointer' }}>
                  Cancelar
                </button>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" onClick={() => { setAbierta(s.dia); setError(false) }}
                style={{ flex: 1, minHeight: 44, borderRadius: 99, border: 'none', background: 'var(--primary)', color: 'var(--primary-foreground)', fontWeight: 700, fontSize: 14, cursor: 'pointer' }}>
                Sí, la hice
              </button>
              <button type="button" onClick={() => onDescartar(s.dia)}
                style={{ flex: 1, minHeight: 44, borderRadius: 99, border: '1px solid var(--border)', background: 'var(--secondary)', color: 'var(--muted-foreground)', fontWeight: 600, fontSize: 14, cursor: 'pointer' }}>
                No pude
              </button>
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
