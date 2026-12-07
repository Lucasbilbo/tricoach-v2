import { useEscape } from '../lib/useEscape'
import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { enPrueba, diasPruebaRestantes } from '../lib/planEfectivo'
import { LIMITE_DIARIO, recordatoriosActivados, cambioRecordatorios } from '../lib/profiles'

const inputStyle = {
  display: 'block',
  width: '100%',
  background: '#141414',
  border: '1px solid #2a2a2a',
  borderRadius: 10,
  color: '#e0e0e0',
  fontFamily: 'var(--font-sans)',
  fontSize: 14,
  padding: '12px 16px',
  marginTop: 6,
  marginBottom: 14,
  outline: 'none',
}

const labelStyle = {
  display: 'block',
  fontSize: '11px',
  fontWeight: 600,
  letterSpacing: '1px',
  color: '#666',
  textTransform: 'uppercase',
}

const DEPORTES_EDIT = [
  { value: 'triatlon', label: '🏊 Triatlón' },
  { value: 'running', label: '🏃 Running' },
  { value: 'natacion', label: '🏊 Natación' },
  { value: 'hyrox', label: '💪 Hyrox' },
]

function initDeportesSeleccionados(profile) {
  if (profile.deportes && profile.deportes.length > 0) {
    return profile.deportes.map(d => d.deporte || d)
  }
  return profile.deporte ? [profile.deporte] : []
}

function carreraAHaCambiado(prevCarreras, nextCarreras) {
  const prevA = (prevCarreras || []).find(c => c.prioridad === 'A')
  const nextA = (nextCarreras || []).find(c => c.prioridad === 'A')
  if (!prevA && !nextA) return false
  if (!prevA || !nextA) return true
  return prevA.fecha !== nextA.fecha || prevA.nombre !== nextA.nombre
}

export default function EditProfile({ profile, onUpdate, onClose, onShowUpgrade, onCycleUpdated }) {
  const [nombre, setNombre] = useState(profile.nombre || '')
  const [deporte, setDeporte] = useState(profile.deporte || '')
  const [deportesSeleccionados, setDeportesSeleccionados] = useState(() => initDeportesSeleccionados(profile))
  const [nivel, setNivel] = useState(profile.nivel || '')
  const [objetivo, setObjetivo] = useState(profile.objetivo || '')
  const [fechaCarrera, setFechaCarrera] = useState(profile.fecha_carrera || '')
  const [nombreCoach, setNombreCoach] = useState(profile.nombre_coach || '')
  const [historialDeportivo, setHistorialDeportivo] = useState(profile.historial_deportivo || '')
  const [lesiones, setLesiones] = useState(profile.lesiones || '')
  const [disponibilidad, setDisponibilidad] = useState(profile.disponibilidad || '')
  const [personalidad, setPersonalidad] = useState(profile.personalidad || 'cercano')
  const [recordatorios, setRecordatorios] = useState(recordatoriosActivados(profile))
  const [edad, setEdad] = useState(profile.edad || '')
  const [fcMaxima, setFcMaxima] = useState(profile.fc_maxima || '')
  // Nutrición
  const [peso, setPeso] = useState(profile.peso || '')
  const [objetivoNutricional, setObjetivoNutricional] = useState(profile.objetivo_nutricional || '')
  const [preferenciasAlimentarias, setPreferenciasAlimentarias] = useState(profile.preferencias_alimentarias || '')
  const [intolerancias, setIntolerancias] = useState(profile.intolerancias || '')
  // Intervals.icu
  const [pace5k, setPace5k] = useState(profile.pace_5k || '')
  const [pace10k, setPace10k] = useState(profile.pace_10k || '')
  const [ftpBici, setFtpBici] = useState(profile.ftp_bici || '')
  const [ritmoNatacion, setRitmoNatacion] = useState(profile.ritmo_natacion_100m || '')
  const [intervalsAthleteId, setIntervalsAthleteId] = useState(profile.intervals_athlete_id || '')
  const [intervalsApiKey, setIntervalsApiKey] = useState(profile.intervals_api_key || '')
  const [showIntervalsKey, setShowIntervalsKey] = useState(false)
  const [intervalsSaving, setIntervalsSaving] = useState(false)
  const [intervalsConnected, setIntervalsConnected] = useState(!!(profile.intervals_athlete_id && profile.intervals_api_key))
  const [carreras, setCarreras] = useState(profile.carreras || [])
  const [nuevaCarrera, setNuevaCarrera] = useState({ nombre: '', fecha: '', tipo: 'running' })
  const [saving, setSaving] = useState(false)
  const [abriendoPortal, setAbriendoPortal] = useState(false)
  const [cancelando, setCancelando] = useState(false) // paso propio antes del portal: ¿por qué te vas?
  const [motivoBaja, setMotivoBaja] = useState('')
  const [comentarioBaja, setComentarioBaja] = useState('')
  useEscape(() => setCancelando(false))
  const [savingRendimiento, setSavingRendimiento] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [toast, setToast] = useState(null) // { msg, type: 'success'|'error' }

  function showToast(msg, type) {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3500)
  }

  // Portal de cliente de Stripe: tarjeta, facturas y cancelación
  async function handlePortal() {
    setAbriendoPortal(true)
    try {
      const res = await fetch('/.netlify/functions/create-portal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: profile.id }),
      })
      const data = await res.json().catch(() => null)
      if (res.ok && data?.url) {
        window.location.href = data.url
        return
      }
      showToast('No se pudo abrir la gestión de la suscripción. Escribe a coach@getricoach.com.', 'error')
    } catch {
      showToast('No se pudo abrir la gestión de la suscripción. Escribe a coach@getricoach.com.', 'error')
    }
    setAbriendoPortal(false)
  }

  // Cuenta el motivo (opcional) y sigue al portal de Stripe. Si guardar falla, no se bloquea la cancelación.
  async function continuarCancelacion(contar) {
    if (contar && (motivoBaja || comentarioBaja.trim())) {
      try {
        await fetch('/.netlify/functions/motivo-baja', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId: profile.id, motivo: motivoBaja, comentario: comentarioBaja }),
        })
      } catch { /* el motivo es opcional */ }
    }
    setCancelando(false)
    handlePortal()
  }

  async function handleSave() {
    setSaving(true)
    const deportesParaGuardar = deportesSeleccionados.map(d => ({
      deporte: d,
      nivel: profile.deportes?.find(x => (x.deporte || x) === d)?.nivel || nivel,
    }))
    const { data, error } = await supabase
      .from('profiles')
      .update({
        nombre,
        deporte: deportesSeleccionados[0] || deporte,
        deportes: deportesParaGuardar.length > 0 ? deportesParaGuardar : null,
        nivel,
        objetivo,
        fecha_carrera: fechaCarrera,
        nombre_coach: nombreCoach,
        historial_deportivo: historialDeportivo,
        lesiones,
        disponibilidad,
        personalidad,
        ...cambioRecordatorios(profile, recordatorios),
        edad: edad !== '' ? parseInt(edad) : null,
        fc_maxima: fcMaxima !== '' ? parseInt(fcMaxima) : null,
        peso: peso !== '' ? parseFloat(peso) : null,
        objetivo_nutricional: objetivoNutricional || null,
        preferencias_alimentarias: preferenciasAlimentarias || null,
        intolerancias: intolerancias || null,
        // pass-through jsonb fields unchanged
        equipamiento: profile.equipamiento ?? null,
        carreras: carreras.length > 0 ? carreras : null,
        contexto: profile.contexto ?? null,
      })
      .eq('id', profile.id)
      .select()
      .single()

    setSaving(false)

    if (error) {
      console.error('[EditProfile] Error al guardar:', error)
      showToast('Error al guardar. Inténtalo de nuevo.', 'error')
      return
    }

    onUpdate(data)

    // Recalcular ciclo si cambió la carrera A
    if (onCycleUpdated && carreraAHaCambiado(profile.carreras, carreras)) {
      fetch('/.netlify/functions/recalculate-cycle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: profile.id }),
      })
        .then(r => r.json())
        .then(res => {
          if (res.cycle) {
            onCycleUpdated(res.cycle)
            showToast('Tu plan de temporada se ha actualizado con la nueva fecha de carrera', 'success')
          }
        })
        .catch(err => console.error('[EditProfile] recalculate-cycle error:', err))
      return // toast shown async above
    }

    showToast('Perfil actualizado', 'success')
    setTimeout(() => onClose(), 1200)
  }

  async function handleDelete() {
    setDeleting(true)
    try {
      const res = await fetch('/.netlify/functions/delete-account', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ userId: profile.id })
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        showToast(data.error || 'No se pudo eliminar la cuenta. Inténtalo de nuevo.', 'error')
        return
      }
      await supabase.auth.signOut()
    } catch (error) {
      console.error('Error borrando cuenta:', error)
    } finally {
      setDeleting(false)
    }
  }

  async function handleSaveIntervals() {
    setIntervalsSaving(true)
    const { error } = await supabase
      .from('profiles')
      .update({ intervals_athlete_id: intervalsAthleteId || null, intervals_api_key: intervalsApiKey || null })
      .eq('id', profile.id)
    setIntervalsSaving(false)
    if (error) {
      showToast('Error al guardar. Inténtalo de nuevo.', 'error')
      return
    }
    setIntervalsConnected(!!(intervalsAthleteId && intervalsApiKey))
    showToast('Intervals.icu guardado', 'success')
  }

  async function handleSaveRendimiento() {
    setSavingRendimiento(true)
    const { data, error } = await supabase
      .from('profiles')
      .update({
        fc_maxima: fcMaxima !== '' ? parseInt(fcMaxima) : null,
        pace_5k: pace5k || null,
        pace_10k: pace10k || null,
        ftp_bici: ftpBici !== '' ? parseInt(ftpBici) : null,
        ritmo_natacion_100m: ritmoNatacion || null,
      })
      .eq('id', profile.id)
      .select()
      .single()
    setSavingRendimiento(false)
    if (error) {
      console.error('[EditProfile] Error al guardar rendimiento:', error)
      showToast('Error al guardar. Inténtalo de nuevo.', 'error')
      return
    }
    onUpdate(data)
    showToast('Datos de rendimiento guardados', 'success')
  }

  async function handleDisconnectIntervals() {
    setIntervalsSaving(true)

    // Calcular lunes de la semana actual
    const now = new Date()
    const day = now.getUTCDay()
    const diff = day === 0 ? -6 : 1 - day
    const lunes = new Date(now)
    lunes.setUTCDate(now.getUTCDate() + diff)
    const semanaActual = lunes.toISOString().split('T')[0]

    // Borrar eventos Intervals del plan actual (best-effort, no bloquea)
    try {
      const { data: planes } = await supabase
        .from('plans')
        .select('intervals_event_ids')
        .eq('user_id', profile.id)
        .eq('semana', semanaActual)
        .maybeSingle()

      const eventIds = planes?.intervals_event_ids
      if (Array.isArray(eventIds) && eventIds.length > 0) {
        await Promise.all(
          eventIds.map(item =>
            fetch(`/.netlify/functions/intervals?userId=${profile.id}&id=${item.id}`, {
              method: 'DELETE',
              headers: { },
            }).catch(() => {})
          )
        )
      }
    } catch {
      // Si falla el borrado de eventos, continuar igualmente con la desconexión
    }

    // Limpiar credenciales en profiles
    const { error } = await supabase
      .from('profiles')
      .update({ intervals_athlete_id: null, intervals_api_key: null })
      .eq('id', profile.id)

    // Limpiar intervals_event_ids del plan actual
    supabase
      .from('plans')
      .update({ intervals_event_ids: null })
      .eq('user_id', profile.id)
      .eq('semana', semanaActual)
      .then(({ error: planError }) => {
        if (planError) console.error('[intervals] Error limpiando event IDs del plan:', planError.message)
      })

    setIntervalsSaving(false)
    if (!error) {
      setIntervalsAthleteId('')
      setIntervalsApiKey('')
      setIntervalsConnected(false)
      showToast('Intervals.icu desconectado', 'success')
    }
  }

  const esFree = !profile?.plan || profile?.plan === 'free'

  return (
    <div style={{ padding: '0 16px 16px' }}>
      {/* Toast */}
      {toast && (
        <div style={{
          position: 'fixed',
          top: 16,
          left: '50%',
          transform: 'translateX(-50%)',
          background: toast.type === 'success' ? 'oklch(0.45 0.2 140)' : 'var(--destructive)',
          color: '#fff',
          borderRadius: 'var(--radius)',
          padding: '10px 20px',
          fontWeight: 600,
          fontSize: 14,
          zIndex: 200,
          fontFamily: 'var(--font-sans)',
          boxShadow: '0 4px 20px oklch(0 0 0 / 0.3)',
          whiteSpace: 'nowrap',
        }}>
          {toast.msg}
        </div>
      )}

      {/* Upgrade banner */}
      {esFree && onShowUpgrade && (
        <div style={{
          background: 'oklch(0.7 0.18 45 / 0.1)',
          border: '1px solid oklch(0.7 0.18 45 / 0.4)',
          borderRadius: 'var(--radius)',
          padding: '16px 18px',
          marginBottom: 12,
        }}>
          <p style={{ fontWeight: 700, fontSize: 14, color: 'var(--foreground)', marginBottom: 4 }}>
            {enPrueba(profile)
              ? `Estás en la prueba Pro · te quedan ${diasPruebaRestantes(profile)} ${diasPruebaRestantes(profile) === 1 ? 'día' : 'días'}`
              : 'Estás en el plan gratuito'}
          </p>
          <p style={{ fontSize: 13, color: 'var(--muted-foreground)', marginBottom: 14, lineHeight: 1.5 }}>
            {enPrueba(profile)
              ? `Al terminar pasarás al plan gratuito (${LIMITE_DIARIO.free} mensajes al día). Hazte Pro para que el coach siga leyendo todos tus entrenos, con plan nuevo cada lunes y revisión semanal.`
              : `Hazte Pro: el coach lee todos tus entrenos y ajusta el plan con ellos. Plan nuevo cada lunes, revisión semanal y ${LIMITE_DIARIO.pro} mensajes al día.`}
          </p>
          <button
            onClick={onShowUpgrade}
            style={{
              background: 'var(--primary)',
              color: 'var(--primary-foreground)',
              border: 'none',
              borderRadius: 24,
              padding: '10px 20px',
              fontFamily: 'var(--font-sans)',
              fontSize: 14,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Hazte Pro — 14,99€/mes
          </button>
        </div>
      )}

      {/* Datos del perfil */}
      <div style={{
        background: 'var(--card)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius)',
        padding: 16,
        marginBottom: 12,
      }}>
        <p style={{ fontSize: 13, color: 'var(--muted-foreground)', marginBottom: 14, fontWeight: 600 }}>Datos del perfil</p>

        {enPrueba(profile) && (
          <span style={{
            display: 'inline-block',
            background: 'oklch(0.7 0.18 45 / 0.2)',
            border: '1px solid var(--primary)',
            color: 'var(--primary)',
            borderRadius: 999,
            padding: '4px 12px',
            fontSize: 12,
            fontWeight: 700,
            marginBottom: 14,
          }}>
            ✦ Prueba Pro · te quedan {diasPruebaRestantes(profile)} {diasPruebaRestantes(profile) === 1 ? 'día' : 'días'}
          </span>
        )}

        {profile?.plan === 'pro' && (
          <span style={{
            display: 'inline-block',
            background: 'oklch(0.7 0.18 45 / 0.2)',
            border: '1px solid var(--primary)',
            color: 'var(--primary)',
            borderRadius: 999,
            padding: '4px 12px',
            fontSize: 12,
            fontWeight: 700,
            marginBottom: 14,
          }}>
            ✦ Pro
          </span>
        )}

        {profile?.plan === 'pro' && profile?.stripe_customer_id && (
          <div style={{ marginBottom: 14 }}>
            <button
              onClick={handlePortal}
              disabled={abriendoPortal}
              style={{
                background: 'var(--secondary)',
                color: 'var(--foreground)',
                border: '1px solid var(--border)',
                borderRadius: 8,
                padding: '8px 14px',
                fontFamily: 'var(--font-sans)',
                fontSize: 13,
                fontWeight: 600,
                cursor: abriendoPortal ? 'not-allowed' : 'pointer',
              }}
            >
              {abriendoPortal ? 'Abriendo...' : 'Gestionar suscripción'}
            </button>
            <p style={{ fontSize: 12, color: 'var(--muted-foreground)', marginTop: 6 }}>
              Tarjeta, facturas y cancelación, en la página segura de Stripe.
            </p>
            <button
              onClick={() => setCancelando(true)}
              disabled={abriendoPortal}
              style={{ background: 'none', border: 'none', padding: 0, color: 'var(--muted-foreground)', fontFamily: 'var(--font-sans)', fontSize: 12, textDecoration: 'underline', cursor: 'pointer' }}
            >
              Quiero cancelar mi suscripción
            </button>
            {cancelando && (
              <div role="dialog" aria-modal="true" aria-labelledby="cancelar-titulo" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
                <div style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 12, padding: 20, width: '100%', maxWidth: 420 }}>
                  <h2 id="cancelar-titulo" style={{ fontSize: 22, marginBottom: 6 }}>Sentimos que te vayas</h2>
                  <p style={{ fontSize: 13, color: 'var(--muted-foreground)', marginBottom: 12 }}>
                    Si quieres, cuéntanos por qué. Lo leemos y nos ayuda a mejorar. Es opcional.
                  </p>
                  <label htmlFor="baja-motivo" style={labelStyle}>Motivo</label>
                  <select id="baja-motivo" style={inputStyle} value={motivoBaja} onChange={e => setMotivoBaja(e.target.value)}>
                    <option value="">Prefiero no decirlo</option>
                    <option value="too_expensive">Es demasiado caro</option>
                    <option value="unused">No lo uso lo suficiente</option>
                    <option value="missing_features">Faltan funciones que necesito</option>
                    <option value="low_quality">La calidad no me convence</option>
                    <option value="too_complex">Es demasiado complicado</option>
                    <option value="switched_service">Me paso a otro servicio</option>
                    <option value="other">Otro motivo</option>
                  </select>
                  <label htmlFor="baja-comentario" style={{ ...labelStyle, marginTop: 10 }}>
                    {motivoBaja === 'other' ? 'Cuéntanos cuál' : 'Algo más que quieras decirnos'}
                  </label>
                  <textarea id="baja-comentario" style={{ ...inputStyle, minHeight: 80, resize: 'vertical' }} maxLength={600} value={comentarioBaja} onChange={e => setComentarioBaja(e.target.value)} />
                  <div style={{ display: 'flex', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
                    <button onClick={() => continuarCancelacion(true)} style={{ background: 'var(--primary)', color: '#fff', border: 'none', borderRadius: 8, padding: '10px 14px', fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>
                      Continuar a Stripe
                    </button>
                    <button onClick={() => setCancelando(false)} style={{ background: 'var(--secondary)', color: 'var(--foreground)', border: '1px solid var(--border)', borderRadius: 8, padding: '10px 14px', fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
                      Volver
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        <label htmlFor="perfil-campo-1" style={labelStyle}>Nombre</label>
        <input id="perfil-campo-1" style={inputStyle} value={nombre} onChange={e => setNombre(e.target.value)} />

        <label style={labelStyle}>Deportes</label>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 14 }}>
          {DEPORTES_EDIT.map(({ value, label }) => {
            const checked = deportesSeleccionados.includes(value)
            return (
              <label key={value} style={{
                display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer',
                padding: '8px 12px',
                background: checked ? 'oklch(0.7 0.18 45 / 0.1)' : 'var(--secondary)',
                border: `1px solid ${checked ? 'var(--primary)' : 'var(--border)'}`,
                borderRadius: 8,
              }}>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={e => {
                    const next = e.target.checked
                      ? [...deportesSeleccionados, value]
                      : deportesSeleccionados.filter(d => d !== value)
                    setDeportesSeleccionados(next)
                    if (next.length > 0) setDeporte(next[0])
                  }}
                  style={{ width: 16, height: 16, accentColor: 'var(--primary)', flexShrink: 0 }}
                />
                <span style={{ fontSize: 14, fontWeight: checked ? 600 : 400, color: checked ? 'var(--primary)' : 'var(--foreground)' }}>
                  {label}
                </span>
              </label>
            )
          })}
        </div>

        <label htmlFor="perfil-campo-2" style={labelStyle}>Nivel</label>
        <select id="perfil-campo-2" style={inputStyle} value={nivel} onChange={e => setNivel(e.target.value)}>
          <option value="principiante">Principiante</option>
          <option value="intermedio">Intermedio</option>
          <option value="avanzado">Avanzado</option>
        </select>

        <label htmlFor="perfil-campo-3" style={labelStyle}>Objetivo</label>
        <input id="perfil-campo-3" style={inputStyle} value={objetivo} onChange={e => setObjetivo(e.target.value)} />

        <label htmlFor="perfil-campo-4" style={labelStyle}>Fecha de carrera</label>
        <input id="perfil-campo-4" type="date" style={inputStyle} value={fechaCarrera} onChange={e => setFechaCarrera(e.target.value)} />

        <label htmlFor="perfil-campo-5" style={labelStyle}>Nombre del coach</label>
        <input id="perfil-campo-5" style={inputStyle} value={nombreCoach} onChange={e => setNombreCoach(e.target.value)} placeholder="Ej: Alex" />

        <label style={labelStyle}>Estilo del coach</label>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 14 }}>
          {[
            { value: 'cercano', label: '😊 Cercano' },
            { value: 'estricto', label: '💪 Estricto' },
            { value: 'gracioso', label: '😄 Gracioso' },
            { value: 'motivador', label: '🔥 Motivador' },
            { value: 'cientifico', label: '🔬 Científico' },
          ].map(({ value, label }) => (
            <button
              key={value}
              type="button"
              onClick={() => setPersonalidad(value)}
              style={{
                background: personalidad === value ? 'rgba(255,107,53,0.1)' : '#141414',
                border: personalidad === value ? '2px solid #FF6B35' : '1px solid #2a2a2a',
                borderRadius: 10,
                color: personalidad === value ? '#FF6B35' : 'var(--muted-foreground)',
                fontFamily: 'var(--font-sans)',
                fontSize: 13,
                fontWeight: personalidad === value ? 600 : 400,
                padding: '8px 14px',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              {label}
            </button>
          ))}
        </div>

        <label style={labelStyle}>Recordatorios por email</label>
        <button
          type="button"
          role="switch"
          aria-checked={recordatorios}
          onClick={() => setRecordatorios(v => !v)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            width: '100%',
            background: '#141414',
            border: '1px solid #2a2a2a',
            borderRadius: 10,
            color: '#e0e0e0',
            fontFamily: 'var(--font-sans)',
            fontSize: 14,
            padding: '12px 16px',
            marginTop: 6,
            marginBottom: 6,
            cursor: 'pointer',
            textAlign: 'left',
          }}
        >
          <svg width="36" height="20" viewBox="0 0 36 20" aria-hidden="true" style={{ flexShrink: 0 }}>
            <rect x="1" y="1" width="34" height="18" rx="9" fill={recordatorios ? '#FF6B35' : '#2a2a2a'} stroke={recordatorios ? '#FF6B35' : '#444'} strokeWidth="1" />
            <circle cx={recordatorios ? 26 : 10} cy="10" r="7" fill="#f5f0e8" />
          </svg>
          <span>{recordatorios ? 'Activados' : 'Desactivados'}</span>
        </button>
        <p style={{ fontSize: 12, color: 'var(--muted-foreground)', marginBottom: 14 }}>
          Un email por la tarde los días que tengas una sesión sin marcar. Se guarda al pulsar Guardar.
        </p>

        <label htmlFor="perfil-campo-11" style={labelStyle}>Historial deportivo</label>
        <textarea id="perfil-campo-11"
          style={{ ...inputStyle, resize: 'vertical', minHeight: 72 }}
          value={historialDeportivo}
          onChange={e => setHistorialDeportivo(e.target.value)}
          placeholder="Ej: 3 años corriendo, primer triatlón en 2023..."
        />

        <label htmlFor="perfil-campo-12" style={labelStyle}>Lesiones o limitaciones</label>
        <textarea id="perfil-campo-12"
          style={{ ...inputStyle, resize: 'vertical', minHeight: 56 }}
          value={lesiones}
          onChange={e => setLesiones(e.target.value)}
          placeholder="Ej: Tendinitis rodilla derecha, evitar impactos altos"
        />

        <label htmlFor="perfil-campo-13" style={labelStyle}>Disponibilidad semanal</label>
        <input id="perfil-campo-13"
          style={inputStyle}
          value={disponibilidad}
          onChange={e => setDisponibilidad(e.target.value)}
          placeholder="Ej: 8 horas/semana, mañanas entre semana"
        />

        <label htmlFor="perfil-campo-14" style={labelStyle}>Edad</label>
        <input id="perfil-campo-14"
          type="number"
          min={18}
          max={80}
          style={inputStyle}
          value={edad}
          onChange={e => setEdad(e.target.value)}
          placeholder="Tu edad"
        />

        {/* Mis carreras */}
        <div style={{ borderTop: '1px solid var(--border)', paddingTop: 16, marginBottom: 14 }}>
          <p style={{ fontSize: 13, color: 'var(--muted-foreground)', fontWeight: 600, marginBottom: 12 }}>
            🏁 Mis carreras
          </p>

          {/* Cards de carreras existentes */}
          {carreras.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 12 }}>
              {carreras.map((c, i) => (
                <div key={i} style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  background: '#141414',
                  border: '1px solid #2a2a2a',
                  borderRadius: 8,
                  padding: '8px 12px',
                  gap: 8,
                }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ fontSize: 13, fontWeight: 600, color: '#e0e0e0', display: 'block' }}>{c.nombre}</span>
                    <span style={{ fontSize: 11, color: '#666' }}>
                      {c.tipo}{c.fecha ? ` · ${c.fecha}` : ''}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCarreras(prev => prev.filter((_, idx) => idx !== i))}
                    aria-label="Quitar carrera"
                    style={{
                      background: 'none',
                      border: '1px solid #2a2a2a',
                      borderRadius: 6,
                      color: '#666',
                      fontFamily: 'var(--font-sans)',
                      fontSize: 13,
                      lineHeight: 1,
                      padding: '4px 8px',
                      cursor: 'pointer',
                      flexShrink: 0,
                    }}
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Formulario añadir carrera */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <input
              style={{ ...inputStyle, marginTop: 0, marginBottom: 0 }}
              placeholder="Nombre de la carrera"
              value={nuevaCarrera.nombre}
              onChange={e => setNuevaCarrera(prev => ({ ...prev, nombre: e.target.value }))}
            />
            <div style={{ display: 'flex', gap: 6 }}>
              <input
                type="date"
                style={{ ...inputStyle, marginTop: 0, marginBottom: 0, flex: 1 }}
                value={nuevaCarrera.fecha}
                onChange={e => setNuevaCarrera(prev => ({ ...prev, fecha: e.target.value }))}
              />
              <select
                style={{ ...inputStyle, marginTop: 0, marginBottom: 0, flex: 1, colorScheme: 'dark' }}
                value={nuevaCarrera.tipo}
                onChange={e => setNuevaCarrera(prev => ({ ...prev, tipo: e.target.value }))}
              >
                {DEPORTES_EDIT.map(({ value, label }) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={() => {
                if (!nuevaCarrera.nombre.trim() || !nuevaCarrera.fecha) return
                setCarreras(prev => [...prev, {
                  nombre: nuevaCarrera.nombre.trim(),
                  fecha: nuevaCarrera.fecha,
                  tipo: nuevaCarrera.tipo,
                }])
                setNuevaCarrera({ nombre: '', fecha: '', tipo: 'running' })
              }}
              style={{
                background: '#141414',
                border: '1px solid #2a2a2a',
                borderRadius: 8,
                color: 'var(--primary)',
                fontFamily: 'var(--font-sans)',
                fontSize: 13,
                fontWeight: 600,
                padding: '9px 16px',
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              + Añadir carrera
            </button>
          </div>
        </div>

        {/* Nutrición */}
        <p style={{ fontSize: 13, color: 'var(--muted-foreground)', fontWeight: 600, marginBottom: 14, marginTop: 4, borderTop: '1px solid var(--border)', paddingTop: 16 }}>
          🥗 Nutrición
        </p>

        <label htmlFor="perfil-campo-15" style={labelStyle}>Peso actual (kg)</label>
        <input id="perfil-campo-15"
          type="number"
          min={30}
          max={200}
          step={0.1}
          style={inputStyle}
          value={peso}
          onChange={e => setPeso(e.target.value)}
          placeholder="Ej: 72.5 — para personalizar gramos"
        />

        <label htmlFor="perfil-campo-6" style={labelStyle}>Objetivo nutricional</label>
        <select id="perfil-campo-6" style={inputStyle} value={objetivoNutricional} onChange={e => setObjetivoNutricional(e.target.value)}>
          <option value="">Sin preferencia</option>
          <option value="rendimiento">Rendimiento deportivo</option>
          <option value="perdida_grasa">Pérdida de grasa + rendimiento</option>
          <option value="mantenimiento">Mantenimiento</option>
          <option value="ganancia_muscular">Ganancia muscular</option>
        </select>

        <label htmlFor="perfil-campo-16" style={labelStyle}>Preferencias alimentarias</label>
        <textarea id="perfil-campo-16"
          style={{ ...inputStyle, resize: 'vertical', minHeight: 56 }}
          value={preferenciasAlimentarias}
          onChange={e => setPreferenciasAlimentarias(e.target.value)}
          placeholder="Ej: mediterránea, vegetariana, no me gusta el picante..."
        />

        <label htmlFor="perfil-campo-17" style={labelStyle}>Intolerancias / alergias</label>
        <textarea id="perfil-campo-17"
          style={{ ...inputStyle, resize: 'vertical', minHeight: 56, marginBottom: 20 }}
          value={intolerancias}
          onChange={e => setIntolerancias(e.target.value)}
          placeholder="Ej: intolerante al gluten, alérgico a los frutos secos..."
        />

        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <button
            onClick={onClose}
            disabled={saving || deleting}
            style={{
              background: 'var(--secondary)',
              border: '1px solid var(--border)',
              borderRadius: 8,
              color: 'var(--foreground)',
              fontFamily: 'var(--font-sans)',
              fontSize: 14,
              padding: '8px 16px',
              cursor: 'pointer',
            }}
          >
            Cancelar
          </button>
          <button
            onClick={handleSave}
            disabled={saving || deleting}
            style={{
              background: 'var(--primary)',
              border: 'none',
              borderRadius: 8,
              color: 'var(--primary-foreground)',
              fontFamily: 'var(--font-sans)',
              fontSize: 14,
              fontWeight: 600,
              padding: '8px 20px',
              cursor: saving ? 'not-allowed' : 'pointer',
            }}
          >
            {saving ? 'Guardando...' : 'Guardar'}
          </button>
        </div>
      </div>

      {/* Datos de rendimiento */}
      <div style={{
        background: 'var(--card)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius)',
        padding: 16,
        marginBottom: 12,
      }}>
        <p style={{ fontSize: 13, color: 'var(--muted-foreground)', marginBottom: 8, fontWeight: 600 }}>
          ⚡ Datos de rendimiento
        </p>
        <p style={{ fontSize: 12, color: 'var(--muted-foreground)', marginBottom: 14, lineHeight: 1.5 }}>
          Estos datos permiten al coach calcular tus zonas de entrenamiento exactas. Cuantos más rellenes, más precisas serán las sesiones y los consejos.
        </p>

        {!fcMaxima && (
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            background: 'oklch(0.7 0.18 45 / 0.12)',
            border: '1px solid oklch(0.7 0.18 45 / 0.4)',
            color: 'oklch(0.65 0.18 45)',
            borderRadius: 999,
            padding: '4px 10px',
            fontSize: 12,
            fontWeight: 600,
            marginBottom: 16,
          }}>
            ⚡ Añade tu FC máxima para personalizar las zonas
          </div>
        )}

        <label htmlFor="perfil-campo-18" style={labelStyle}>FC máxima (bpm)</label>
        <input id="perfil-campo-18"
          type="number"
          min={150}
          max={220}
          style={{ ...inputStyle, marginBottom: 4 }}
          value={fcMaxima}
          onChange={e => setFcMaxima(e.target.value)}
          placeholder="Ej: 185"
        />
        <p style={{ fontSize: 12, color: 'var(--muted-foreground)', marginBottom: 14, marginTop: 0 }}>
          Si no la sabes, haz un test de 20min a máximo esfuerzo
        </p>

        <label htmlFor="perfil-campo-19" style={labelStyle}>Pace 5K (min:seg/km)</label>
        <input id="perfil-campo-19"
          style={{ ...inputStyle, marginBottom: 4 }}
          value={pace5k}
          onChange={e => setPace5k(e.target.value)}
          placeholder="Ej: 4:30"
        />
        <p style={{ fontSize: 12, color: 'var(--muted-foreground)', marginBottom: 14, marginTop: 0 }}>
          Tu mejor tiempo reciente en 5K
        </p>

        <label htmlFor="perfil-campo-20" style={labelStyle}>Pace 10K (min:seg/km)</label>
        <input id="perfil-campo-20"
          style={inputStyle}
          value={pace10k}
          onChange={e => setPace10k(e.target.value)}
          placeholder="Ej: 4:50"
        />

        {deportesSeleccionados.includes('triatlon') && (
          <>
            <label htmlFor="perfil-campo-21" style={labelStyle}>FTP bici (vatios)</label>
            <input id="perfil-campo-21"
              type="number"
              min={50}
              max={600}
              style={inputStyle}
              value={ftpBici}
              onChange={e => setFtpBici(e.target.value)}
              placeholder="Ej: 220"
            />
          </>
        )}

        {(deportesSeleccionados.includes('triatlon') || deportesSeleccionados.includes('natacion')) && (
          <>
            <label htmlFor="perfil-campo-22" style={labelStyle}>Ritmo natación cada 100m (min:seg)</label>
            <input id="perfil-campo-22"
              style={inputStyle}
              value={ritmoNatacion}
              onChange={e => setRitmoNatacion(e.target.value)}
              placeholder="Ej: 1:45"
            />
          </>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 4 }}>
          <button
            onClick={handleSaveRendimiento}
            disabled={savingRendimiento}
            style={{
              background: 'var(--primary)',
              border: 'none',
              borderRadius: 8,
              color: 'var(--primary-foreground)',
              fontFamily: 'var(--font-sans)',
              fontSize: 14,
              fontWeight: 600,
              padding: '8px 20px',
              cursor: savingRendimiento ? 'not-allowed' : 'pointer',
            }}
          >
            {savingRendimiento ? 'Guardando...' : 'Guardar datos de rendimiento'}
          </button>
        </div>
      </div>

      {/* Intervals.icu — solo Pro */}
      {!esFree && (
        <div style={{
          background: 'var(--card)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius)',
          padding: 16,
          marginBottom: 12,
        }}>
          <p style={{ fontSize: 13, color: 'var(--muted-foreground)', marginBottom: 14, fontWeight: 600 }}>
            ⌚ Intervals.icu
          </p>
          {intervalsConnected ? (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 14, color: '#10B981', fontWeight: 600 }}>
                ✓ Intervals conectado
              </span>
              <button
                onClick={handleDisconnectIntervals}
                disabled={intervalsSaving}
                style={{
                  background: 'none',
                  border: '1px solid var(--border)',
                  borderRadius: 6,
                  color: 'var(--muted-foreground)',
                  fontFamily: 'var(--font-sans)',
                  fontSize: 13,
                  padding: '6px 14px',
                  cursor: intervalsSaving ? 'not-allowed' : 'pointer',
                }}
              >
                {intervalsSaving ? '...' : 'Desconectar'}
              </button>
            </div>
          ) : (
            <>
              <label htmlFor="perfil-campo-23" style={labelStyle}>Athlete ID</label>
              <input id="perfil-campo-23"
                style={inputStyle}
                value={intervalsAthleteId}
                onChange={e => setIntervalsAthleteId(e.target.value)}
                placeholder="Ej: i524242"
              />
              <label style={labelStyle}>API Key</label>
              <div style={{ position: 'relative', marginBottom: 4 }}>
                <input
                  type={showIntervalsKey ? 'text' : 'password'}
                  style={{ ...inputStyle, marginBottom: 0, paddingRight: 44 }}
                  value={intervalsApiKey}
                  onChange={e => setIntervalsApiKey(e.target.value)}
                  placeholder="Tu API key de Intervals.icu"
                />
                <button
                  type="button"
                  onClick={() => setShowIntervalsKey(v => !v)}
                  style={{
                    position: 'absolute',
                    right: 10,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: 15,
                    color: 'var(--muted-foreground)',
                    padding: 4,
                  }}
                >
                  {showIntervalsKey ? '🙈' : '👁'}
                </button>
              </div>
              <p style={{ fontSize: 12, color: 'var(--muted-foreground)', marginBottom: 14, marginTop: 6 }}>
                Encuéntralo en intervals.icu → Settings → API
              </p>
              <button
                onClick={handleSaveIntervals}
                disabled={intervalsSaving || !intervalsAthleteId || !intervalsApiKey}
                style={{
                  background: 'var(--primary)',
                  border: 'none',
                  borderRadius: 8,
                  color: 'var(--primary-foreground)',
                  fontFamily: 'var(--font-sans)',
                  fontSize: 14,
                  fontWeight: 600,
                  padding: '8px 20px',
                  cursor: (intervalsSaving || !intervalsAthleteId || !intervalsApiKey) ? 'not-allowed' : 'pointer',
                  opacity: (!intervalsAthleteId || !intervalsApiKey) ? 0.5 : 1,
                }}
              >
                {intervalsSaving ? 'Guardando...' : 'Guardar'}
              </button>
            </>
          )}
        </div>
      )}

      {/* Zona de peligro */}
      <div style={{
        background: 'var(--card)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius)',
        padding: 16,
        marginBottom: 12,
      }}>
        <p style={{ fontSize: 13, color: 'var(--muted-foreground)', marginBottom: 12 }}>
          Zona de peligro — esta acción es irreversible.
        </p>
        {!confirmDelete ? (
          <button
            onClick={() => setConfirmDelete(true)}
            style={{
              background: 'none',
              border: '1px solid var(--destructive)',
              borderRadius: 8,
              color: 'var(--destructive)',
              fontFamily: 'var(--font-sans)',
              fontSize: 13,
              padding: '7px 14px',
              cursor: 'pointer',
            }}
          >
            Eliminar mi cuenta
          </button>
        ) : (
          <div>
            <p style={{ fontSize: 13, color: 'var(--destructive)', marginBottom: 10 }}>
              ¿Seguro? Se borrarán todos tus datos y conversaciones.
            </p>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                onClick={() => setConfirmDelete(false)}
                disabled={deleting}
                style={{
                  background: 'var(--secondary)',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  color: 'var(--foreground)',
                  fontFamily: 'var(--font-sans)',
                  fontSize: 13,
                  padding: '7px 14px',
                  cursor: 'pointer',
                }}
              >
                Cancelar
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                style={{
                  background: 'var(--destructive)',
                  border: 'none',
                  borderRadius: 8,
                  color: 'var(--destructive-foreground)',
                  fontFamily: 'var(--font-sans)',
                  fontSize: 13,
                  fontWeight: 600,
                  padding: '7px 14px',
                  cursor: deleting ? 'not-allowed' : 'pointer',
                }}
              >
                {deleting ? 'Eliminando...' : 'Sí, eliminar cuenta'}
              </button>
            </div>
          </div>
        )}
      </div>

      <div style={{ textAlign: 'center', paddingBottom: 8 }}>
        <a
          href="https://tally.so/r/VL8pyl"
          target="_blank"
          rel="noreferrer"
          style={{ fontSize: 12, color: 'var(--muted-foreground)', textDecoration: 'none' }}
        >
          ¿Algo no funciona? → Reportar problema
        </a>
      </div>
    </div>
  )
}
