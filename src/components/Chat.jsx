import Icono from './Icons'
import { useState, useEffect, useRef } from 'react'
import { getMessages, saveMessage } from '../lib/messages'
import { canSendMessage, mensajesHoy, limiteDiario, LIMITE_DIARIO } from '../lib/profiles'
import { planEfectivo, enPrueba, diasPruebaRestantes } from '../lib/planEfectivo'
import { track } from '../lib/analytics'
import { buildSystemPrompt } from '../prompts/buildSystemPrompt'
import { updateContext } from '../lib/context'
import { adjustPlan, generatePlan } from '../lib/plans'

export const AJUSTE_RE = /\b(lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo)\b[\s\S]{0,150}\b(correr|bici|nadar|fuerza|brick|descanso|descansar)\b|\b(correr|bici|nadar|fuerza|brick|descanso)\b[\s\S]{0,150}\b(lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo)\b/i
const GENERAR_RE = /generar|empezar|vamos|adelante|\bno\b|\bnada\b/i

function renderMarkdown(text) {
  let html = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')

  // Listas: líneas que empiezan con "- "
  html = html.replace(/((?:^|\n)- .+)+/g, (block) => {
    const items = block.trim().split('\n').map(line =>
      `<li>${line.replace(/^- /, '')}</li>`
    ).join('')
    return `<ul style="margin:6px 0;padding-left:18px">${items}</ul>`
  })

  html = html
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/\n\n/g, '<br/><br/>')
    .replace(/\n/g, '<br/>')

  return html
}

const DEPORTE_LABELS = {
  triatlon: 'Triatlón',
  running: 'Running',
  hyrox: 'Hyrox',
}

const SendIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 2L11 13"/>
    <path d="M22 2L15 22 11 13 2 9l20-7z"/>
  </svg>
)

const MicIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/>
    <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
    <line x1="12" y1="19" x2="12" y2="23"/>
    <line x1="8" y1="23" x2="16" y2="23"/>
  </svg>
)

const soportaVoz = typeof window !== 'undefined' && ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)

// Module-level cache — persists across tab navigation, resets on full page reload
let stravaActivitiesCache = { fetched: false, data: null, ts: 0, userId: null }

function textoLimite(profile) {
  if (enPrueba(profile)) return `Has llegado a los ${LIMITE_DIARIO.pro} mensajes de hoy. Mañana seguimos; te quedan ${diasPruebaRestantes(profile)} días de prueba Pro.`
  if (profile?.plan === 'pro') return `Has llegado a los ${LIMITE_DIARIO.pro} mensajes de hoy. Mañana seguimos.`
  return `Has llegado a los ${LIMITE_DIARIO.free} mensajes diarios del plan Free. Con Pro tienes ${LIMITE_DIARIO.pro} al día.`
}

export default function Chat({ userId, profile, activeCycle, plan, planProximaSemana, historialPlanes, personalidad, onPersonalidadChange, onShowUpgrade, onPlanUpdate, onNavigate, prefillMessage }) {
  const [messages, setMessages] = useState([])
  const [enviadosHoy, setEnviadosHoy] = useState(0) // mensajes enviados en esta sesión (el perfil cargado no se refresca)
  const [welcomeOnboarding, setWelcomeOnboarding] = useState(null) // nombre del usuario si viene de onboarding
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [stravaData, setStravaData] = useState(null)
  const [wellnessData, setWellnessData] = useState(null)
  const [adjustLoading, setAdjustLoading] = useState(false)
  const [adjustApplied, setAdjustApplied] = useState(false)
  const [adjustToast, setAdjustToast] = useState(null)
  const [escuchando, setEscuchando] = useState(false)
  const [shouldAutoSend, setShouldAutoSend] = useState(false)
  const [vozActiva, setVozActiva] = useState(() => localStorage.getItem('tricoach_voz_activa') !== 'false')
  const bottomRef = useRef(null)
  const inputRef = useRef(null)
  const recognitionRef = useRef(null)
  const transcriptRef = useRef('')
  const vozActivaRef = useRef(vozActiva)
  const prevPlanRef = useRef(null)
  const localContextoRef = useRef(profile?.contexto)

  function showAdjustToast(msg, type) {
    setAdjustToast({ msg, type })
    setTimeout(() => setAdjustToast(null), 3500)
  }

  async function handleApplyAdjust() {
    if (!plan?.id || adjustLoading) return
    const lastAssistant = [...messages].reverse().find(m => m.role === 'assistant')
    if (!lastAssistant) return

    setAdjustLoading(true)
    try {
      const planActualizado = await adjustPlan(userId, plan.id, 'libre', lastAssistant.content.slice(0, 200))
      if (planActualizado?.sesiones) {
        onPlanUpdate?.(planActualizado)
        setAdjustApplied(true)
        showAdjustToast('✅ Plan actualizado', 'success')
      } else {
        showAdjustToast('No se pudo actualizar el plan. Inténtalo de nuevo.', 'error')
      }
    } catch {
      showAdjustToast('Error al actualizar el plan. Inténtalo de nuevo.', 'error')
    } finally {
      setAdjustLoading(false)
    }
  }

  async function sendMessage() {
    if (!input.trim()) return

    const userMessage = input

    // Flujo de bienvenida tras onboarding: la primera respuesta SIEMPRE genera el plan.
    // Lo que cuente el usuario (lesiones, disponibilidad...) se pasa como contexto de la
    // semana. Antes, si respondía con información en vez de "generar", el plan no se
    // generaba y lo que contaba no llegaba al plan.
    if (welcomeOnboarding) {
      setWelcomeOnboarding(null)
      localStorage.removeItem('onboarding_just_completed')
      const texto = userMessage.trim()
      const soloConfirmacion = GENERAR_RE.test(texto) && texto.split(/\s+/).length <= 3
      const esPregunta = texto.includes('?')
      setInput('')
      setLoading(true)
      if (!esPregunta) setMessages(prev => [...prev, { role: 'user', content: userMessage, local: true }])
      try {
        const generated = await generatePlan(userId, null, null, soloConfirmacion ? null : texto.slice(0, 1000))
        if (generated?.sesiones) {
          onPlanUpdate?.(generated)
          track('first_plan_generated')
          const aviso = '✅ ¡Tu plan está listo! Empieza por tu primera sesión: al terminarla, márcala como completada y tu coach ajustará el resto de la semana.'
          setMessages(prev => [...prev, { role: 'assistant', content: aviso, local: true, cta: 'ver-sesion' }])
          // Guardar la conversación de bienvenida: así el coach recuerda lo que contó el atleta
          // (lesiones, semanas con poca disponibilidad) en chats posteriores. Si hizo una pregunta,
          // el flujo normal de abajo guarda su mensaje.
          if (!esPregunta && !soloConfirmacion) {
            try {
              await saveMessage(userId, 'user', texto)
              await saveMessage(userId, 'assistant', aviso)
            } catch (e) { console.error('[welcome] no se pudo guardar la conversación:', e?.message) }
          }
        } else {
          setMessages(prev => [...prev, { role: 'assistant', content: 'No pude generar el plan ahora. Puedes generarlo desde la pestaña **Plan**.', local: true }])
        }
      } catch {
        setMessages(prev => [...prev, { role: 'assistant', content: 'Hubo un error al generar el plan. Puedes generarlo desde la pestaña **Plan**.', local: true }])
      } finally {
        setLoading(false)
      }
      if (!esPregunta) return
      // Si además preguntaba algo, sigue el flujo normal y el coach le responde
    }

    const canSend = await canSendMessage(profile, enviadosHoy)
    if (!canSend) {
      setMessages((prev) => [...prev, { role: 'assistant', content: textoLimite(profile), local: true }])
      return
    }

    setInput('')
    setLoading(true)
    setAdjustApplied(false)

    try {
      if (userMessage) await saveMessage(userId, 'user', userMessage)
      const updatedMessages = [...messages, { role: 'user', content: userMessage }]
      setMessages(prev => [...prev, { role: 'user', content: userMessage }])

      const profileActualizado = { ...profile, contexto: localContextoRef.current }
      const systemPrompt = buildSystemPrompt(profileActualizado, profile.personalidad || 'cercano', stravaData, plan, planProximaSemana, historialPlanes || [], activeCycle || null, wellnessData)

      // Build messages: merge consecutive same-role (fixes Anthropic validation),
      // then drop any leading assistant messages (coach intro is saved as assistant
      // in Supabase and would be the first item — Anthropic requires first msg = user).
      const rawMessages = [
        ...messages.filter(m => !m.local && !m.system).slice(-10).map(m => ({ role: m.role, content: m.content })),
        { role: 'user', content: userMessage }
      ].reduce((acc, m) => {
        const last = acc[acc.length - 1]
        if (last && last.role === m.role) {
          return [...acc.slice(0, -1), { ...last, content: last.content + '\n' + m.content }]
        }
        return [...acc, m]
      }, [])
      const firstUserIdx = rawMessages.findIndex(m => m.role === 'user')
      const apiMessages = firstUserIdx > 0 ? rawMessages.slice(firstUserIdx) : rawMessages

      const response = await fetch('/.netlify/functions/claude', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          userId,
          system: systemPrompt,
          messages: apiMessages,
        }),
      })

      const data = await response.json().catch(() => ({}))

      if (response.status === 429) {
        setEnviadosHoy(limiteDiario(profile))
        setMessages((prev) => [...prev, { role: 'assistant', content: textoLimite(profile), local: true }])
        return
      }

      const assistantMessage = response.ok ? (data.text || data.content?.find?.(b => b.type === 'text')?.text || '') : ''

      // Si el coach falla, se avisa en pantalla pero NO se guarda como respuesta del coach
      // (antes se guardaba "Error al responder" y se reenviaba como historial).
      if (!assistantMessage) {
        const aviso = data.error || 'El coach no está disponible ahora mismo. Inténtalo en un rato.'
        setMessages((prev) => [...prev, { role: 'assistant', content: `⚠️ ${aviso}`, local: true }])
        return
      }

      setEnviadosHoy(n => n + 1)
      await saveMessage(userId, 'assistant', assistantMessage)
      track('coach_reply')

      const finalMessages = [...updatedMessages, { role: 'assistant', content: assistantMessage }]
      setMessages(prev => [...prev, { role: 'assistant', content: assistantMessage }])
      leerEnVoz(assistantMessage)

      updateContext(userId, finalMessages.filter(m => !m.system && !m.local), localContextoRef.current).then(nuevoContexto => {
        if (nuevoContexto) localContextoRef.current = nuevoContexto
      }).catch(() => {})

    } catch (error) {
      console.error('Error:', error)
      setMessages((prev) => [...prev, { role: 'assistant', content: 'Hubo un error al conectar con el coach. Inténtalo de nuevo.', local: true }])
    } finally {
      setLoading(false)
      // En móvil, deshabilitar el campo cerraba el teclado tras cada mensaje
      inputRef.current?.focus({ preventScroll: true })
    }
  }

  // Keep local context ref in sync when profile prop updates (e.g. initial load)
  useEffect(() => {
    localContextoRef.current = profile?.contexto
  }, [profile?.contexto])

  useEffect(() => {
    getMessages(userId).then(msgs => {
      setMessages(msgs)
    })
  }, [userId])

  useEffect(() => {
    const nombre = localStorage.getItem('onboarding_just_completed')
    if (nombre) {
      // Se borra al enviar el primer mensaje (no aquí): la guía de bienvenida recorre otras pestañas y el chat se vuelve a montar.
      setWelcomeOnboarding(nombre)
    }
  }, [])

  useEffect(() => {
    if (!userId || !profile?.intervals_athlete_id || !profile?.intervals_api_key) return
    const controller = new AbortController()
    fetch(`/.netlify/functions/intervals?action=wellness&userId=${userId}`, {
      method: 'GET',
      headers: { },
      signal: controller.signal,
    })
      .then(r => r.json())
      .then(data => {
        const w = Array.isArray(data) ? data[0] : data
        if (w && !w.error && (w.hrv != null || w.atl != null || w.tsb != null)) {
          setWellnessData(w)
        }
      })
      .catch(err => { if (err.name !== 'AbortError') console.error('[Chat] intervals wellness error:', err) })
    return () => controller.abort()
  }, [userId, profile?.intervals_athlete_id])

  useEffect(() => {
    if (!userId) return
    const CACHE_MS = 5 * 60 * 1000 // 5 minutes
    if (stravaActivitiesCache.fetched && stravaActivitiesCache.userId === userId && Date.now() - stravaActivitiesCache.ts < CACHE_MS) {
      setStravaData(stravaActivitiesCache.data)
      return
    }
    const controller = new AbortController()
    fetch('/.netlify/functions/strava-activities', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ userId }),
      signal: controller.signal,
    })
      .then(r => r.json())
      .then(data => {
        if (!data.error) {
          const value = data.sinStrava ? null : data
          stravaActivitiesCache = { fetched: true, data: value, ts: Date.now(), userId }
          setStravaData(value)
        }
      })
      .catch(err => { if (err.name !== 'AbortError') console.error('[Chat] strava-activities error:', err) })
    return () => controller.abort()
  }, [userId])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  useEffect(() => {
    const vv = window.visualViewport
    if (!vv) return
    function onResize() {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
    vv.addEventListener('resize', onResize)
    return () => vv.removeEventListener('resize', onResize)
  }, [])

  useEffect(() => {
    if (prefillMessage) setInput(prefillMessage)
  }, [prefillMessage])

  useEffect(() => {
    if (shouldAutoSend && input.trim() && !loading) {
      setShouldAutoSend(false)
      transcriptRef.current = ''
      sendMessage()
    }
  }, [shouldAutoSend, input])

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop()
      window.speechSynthesis?.cancel()
    }
  }, [])

  // Inyectar mensaje de sistema invisible cuando el plan cambia durante la conversación
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    const prevPlan = prevPlanRef.current
    prevPlanRef.current = plan

    if (!plan || !prevPlan || prevPlan.id !== plan.id || messages.length === 0) return

    const prevSesiones = prevPlan.sesiones || []
    const currSesiones = plan.sesiones || []

    const newlyCompleted = currSesiones.filter(s => {
      const prev = prevSesiones.find(ps => ps.dia === s.dia)
      return s.completada && prev && !prev.completada
    })

    const adjusted = currSesiones
      .filter(s => {
        const prev = prevSesiones.find(ps => ps.dia === s.dia)
        return prev && (s.tipo !== prev.tipo || s.descripcion !== prev.descripcion)
      })
      .map(s => {
        const prev = prevSesiones.find(ps => ps.dia === s.dia)
        return `${prev.tipo} → ${s.tipo} el ${s.dia}`
      })

    if (newlyCompleted.length === 0 && adjusted.length === 0) return

    const parts = []
    if (newlyCompleted.length > 0) {
      parts.push(`Sesiones completadas: ${newlyCompleted.map(s => `${s.tipo} el ${s.dia} ✓`).join(', ')}`)
    }
    if (adjusted.length > 0) {
      parts.push(`Ajuste aplicado: ${adjusted.join(', ')}`)
    }

    setMessages(prev => [...prev, {
      role: 'user',
      content: `[SISTEMA: El plan ha sido actualizado. ${parts.join('. ')}.]`,
      system: true,
    }])
  }, [plan])


  const usadosHoy = mensajesHoy(profile, enviadosHoy)
  const esFree = planEfectivo(profile) === 'free'
  // La oferta de Pro se enseña a todo el que no paga, también durante la prueba
  const noPaga = profile?.plan !== 'pro'
  const limitAlcanzado = usadosHoy >= limiteDiario(profile)
  const nombreCoach = profile?.nombre_coach || 'Coach'

  const remaining = limiteDiario(profile) - usadosHoy
  const showCounter = !limitAlcanzado && (esFree ? remaining < 8 : remaining < 20)

  const visibleMessages = messages.filter(m => !m.system)
  const lastAssistantIdx = visibleMessages.reduce((last, m, i) => m.role === 'assistant' ? i : last, -1)

  const DIAS_SEMANA_CHAT = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
  const diaHoy = DIAS_SEMANA_CHAT[new Date().getDay()]
  const sesionHoy = plan?.sesiones?.find(s => s.dia === diaHoy && s.tipo?.toLowerCase() !== 'descanso') || null
  const sugerencias = sesionHoy
    ? [
        `¿Cómo ha ido el ${sesionHoy.tipo.toLowerCase()} de hoy?`,
        `Tengo dudas sobre la sesión de ${sesionHoy.tipo.toLowerCase()} de hoy`,
        'Resumen de la semana',
      ]
    : [
        'Resumen de la semana',
        'Necesito ajustar el plan',
        '¿Cómo está mi progreso?',
      ]

  const coachInitial = (nombreCoach[0] || 'C').toUpperCase()

  function toggleVoz() {
    const next = !vozActiva
    setVozActiva(next)
    vozActivaRef.current = next
    localStorage.setItem('tricoach_voz_activa', next ? 'true' : 'false')
    if (!next) window.speechSynthesis?.cancel()
  }

  function leerEnVoz(texto) {
    if (!window.speechSynthesis || !vozActivaRef.current) return
    window.speechSynthesis.cancel()
    const textoLimpio = texto
      .replace(/\*\*/g, '')
      .replace(/\*/g, '')
      .replace(/#{1,6} /g, '')
      .replace(/^- /gm, '')
      .replace(/<[^>]+>/g, '')
      .trim()
    if (!textoLimpio) return
    const utterance = new SpeechSynthesisUtterance(textoLimpio)
    utterance.lang = 'es-ES'
    utterance.rate = 1.1
    utterance.pitch = 1
    window.speechSynthesis.speak(utterance)
  }

  async function toggleMic() {
    if (!soportaVoz) return
    if (escuchando) {
      recognitionRef.current?.stop()
      setEscuchando(false)
      return
    }
    window.speechSynthesis?.cancel()

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      stream.getTracks().forEach(t => t.stop())
    } catch (err) {
      console.error('[Voz] Permiso denegado:', err)
      alert('Necesitas permitir el acceso al micrófono en tu navegador')
      return
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    const recognition = new SpeechRecognition()
    recognition.lang = 'es-ES'
    recognition.continuous = true
    recognition.interimResults = true
    recognition.onresult = (event) => {
      const transcript = Array.from(event.results)
        .map(r => r[0].transcript)
        .join('')
      transcriptRef.current = transcript
      setInput(transcript)
    }
    recognition.onerror = (event) => {
      console.error('[Voz] Error:', event.error)
      if (event.error === 'not-allowed') {
        alert('Necesitas permitir el acceso al micrófono en tu navegador')
      }
      setEscuchando(false)
      transcriptRef.current = ''
    }
    recognition.onend = () => {
      setEscuchando(false)
      if (transcriptRef.current.trim()) {
        setShouldAutoSend(true)
      }
    }
    recognitionRef.current = recognition
    transcriptRef.current = ''
    try {
      recognition.start()
      setEscuchando(true)
    } catch (e) {
      console.error('[Voz] Error al iniciar:', e)
    }
  }

  return (
    <div className="screen-enter" style={{
      display: 'flex',
      flexDirection: 'column',
      height: 'calc(100vh - 64px)',
      background: 'var(--background)',
    }}>
      {/* Adjust toast */}
      {adjustToast && (
        <div style={{
          position: 'fixed',
          top: 16,
          left: '50%',
          transform: 'translateX(-50%)',
          background: adjustToast.type === 'success' ? 'oklch(0.45 0.2 140)' : 'var(--destructive)',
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
          {adjustToast.msg}
        </div>
      )}

      {/* Header */}
      <div style={{
        background: 'var(--background)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        borderBottom: '1px solid var(--border)',
        padding: '16px 20px',
        flexShrink: 0,
        position: 'sticky',
        top: 0,
        zIndex: 50,
      }}>
        <div style={{ maxWidth: 640, margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontFamily: 'var(--font-serif)', fontWeight: 600, fontSize: 18, color: 'var(--foreground)' }}>
              {nombreCoach}
            </div>
            <div style={{ fontSize: 13, color: 'var(--muted-foreground)', marginTop: 1 }}>
              {DEPORTE_LABELS[profile?.deporte] || profile?.deporte || ''}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {soportaVoz && (
              <button
                onClick={toggleVoz}
                title={vozActiva ? 'Silenciar respuestas' : 'Activar respuestas en voz'}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: 18,
                  lineHeight: 1,
                  padding: '4px 6px',
                  borderRadius: 6,
                  opacity: vozActiva ? 1 : 0.35,
                  transition: 'opacity 0.2s',
                  flexShrink: 0,
                }}
              >
                <Icono nombre={vozActiva ? 'altavoz' : 'silencio'} size={20} color="var(--foreground)" />
              </button>
            )}
            {noPaga && onShowUpgrade && (
              <button
                onClick={onShowUpgrade}
                style={{
                  background: 'var(--primary)',
                  color: 'var(--primary-foreground)',
                  border: 'none',
                  borderRadius: 24,
                  padding: '5px 12px',
                  fontFamily: 'var(--font-sans)',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                {enPrueba(profile) ? '✦ Seguir en Pro' : '✦ Hazte Pro'}
              </button>
            )}
            {onPersonalidadChange && (
              <select
                value={personalidad || 'cercano'}
                onChange={onPersonalidadChange}
                style={{
                  background: 'var(--input)',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  color: 'var(--foreground)',
                  padding: '4px 8px',
                  fontFamily: 'var(--font-sans)',
                  fontSize: 13,
                  cursor: 'pointer',
                }}
              >
                <option value="cercano">Cercano</option>
                <option value="estricto">Estricto</option>
                <option value="gracioso">Gracioso</option>
                <option value="motivador">Motivador</option>
                <option value="cientifico">Científico</option>
              </select>
            )}
          </div>
        </div>
      </div>

      {/* Messages */}
      <div role="log" aria-live="polite" aria-label="Conversación con el coach" style={{
        flex: 1,
        overflowY: 'auto',
        padding: '16px',
        paddingBottom: 'calc(16px + env(safe-area-inset-bottom, 0px))',
      }}>
        <div style={{ maxWidth: 640, margin: '0 auto' }}>
          {welcomeOnboarding ? (
            <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'flex-start', alignItems: 'flex-end', gap: 8 }}>
              <div style={{
                width: 36, height: 36, borderRadius: '50%',
                background: 'var(--primary)', color: 'var(--primary-foreground)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 13, fontWeight: 700, flexShrink: 0,
                boxShadow: '0 0 12px rgba(255,107,53,0.3)',
              }}>
                {(profile?.nombre_coach || 'C')[0].toUpperCase()}
              </div>
              <div style={{
                background: '#1C1C1E',
                border: '1px solid var(--border)',
                borderTop: '2px solid rgba(255,107,53,0.3)',
                borderRadius: '4px 18px 18px 18px',
                padding: '14px 16px',
                maxWidth: '80%',
                fontSize: 15,
                lineHeight: 1.6,
                color: 'var(--foreground)',
              }}
                dangerouslySetInnerHTML={{ __html: renderMarkdown(
                  `¡Bienvenido/a ${welcomeOnboarding}! Ya tengo toda la info que necesito para prepararte el plan. Antes de generarlo, ¿hay algo más que deba saber? Lesiones recientes, semanas con menos disponibilidad o cualquier cosa relevante: lo tendré en cuenta en el plan. Si no, pulsa el botón y empezamos.`
                )}}
              />
            </div>
          ) : visibleMessages.length === 0 && (
            <div style={{ textAlign: 'center', color: 'var(--muted-foreground)', marginTop: 48 }}>
              <div style={{ marginBottom: 12, display: 'flex', justifyContent: 'center', color: 'var(--muted-foreground)' }}><Icono nombre="chat" size={40} strokeWidth={1.5} /></div>
              <p style={{ fontSize: 15, marginBottom: 20 }}>Cuéntame cómo va el entrenamiento</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'center' }}>
                {sugerencias.map((s, i) => (
                  <button
                    key={i}
                    onClick={() => { setInput(s); setShouldAutoSend(true) }}
                    style={{
                      background: 'var(--card)',
                      border: '1px solid var(--border)',
                      borderRadius: 20,
                      color: 'var(--foreground)',
                      fontFamily: 'var(--font-sans)',
                      fontSize: 14,
                      padding: '8px 16px',
                      cursor: 'pointer',
                      maxWidth: 280,
                      textAlign: 'center',
                    }}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}
          {welcomeOnboarding && !loading && (
            <div style={{ margin: '0 0 16px 44px' }}>
              <button
                onClick={() => { setInput('generar'); setShouldAutoSend(true) }}
                style={{
                  background: 'var(--primary)',
                  color: 'var(--primary-foreground)',
                  border: 'none',
                  borderRadius: 24,
                  padding: '12px 24px',
                  fontFamily: 'var(--font-sans)',
                  fontSize: 15,
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 0 24px rgba(255,107,53,0.3)',
                }}
              >
                Crear mi plan ahora
              </button>
              <p style={{ fontSize: 12, color: 'var(--muted-foreground)', marginTop: 8 }}>
                O cuéntame antes lo que quieras que tenga en cuenta.
              </p>
            </div>
          )}
          {visibleMessages.map((msg, i) => (
            <div key={i} className="message-enter" style={{
              marginBottom: 16,
              display: 'flex',
              justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start',
              alignItems: 'flex-end',
              gap: 8,
            }}>
              {msg.role === 'assistant' && (
                <div style={{
                  width: 36, height: 36,
                  borderRadius: '50%',
                  background: 'var(--primary)',
                  color: 'var(--primary-foreground)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 13, fontWeight: 700,
                  flexShrink: 0,
                  marginBottom: 2,
                  boxShadow: '0 0 12px rgba(255,107,53,0.3)',
                }}>
                  {coachInitial}
                </div>
              )}
              <div style={{ maxWidth: '80%' }}>
                {msg.role === 'assistant' && (
                  <div style={{ fontSize: 10, color: 'var(--muted-foreground)', marginBottom: 3, marginLeft: 2, letterSpacing: '0.04em', opacity: 0.7 }}>
                    {nombreCoach}
                  </div>
                )}
                {msg.role === 'assistant' ? (
                  <span
                    style={{
                      background: '#1C1C1E',
                      color: 'var(--foreground)',
                      border: '1px solid var(--border)',
                      borderTop: '2px solid rgba(255,107,53,0.3)',
                      padding: '14px 16px',
                      borderRadius: '4px 18px 18px 18px',
                      display: 'inline-block',
                      fontSize: 14,
                      lineHeight: 1.6,
                    }}
                    dangerouslySetInnerHTML={{ __html: renderMarkdown(msg.content) }}
                  />
                ) : (
                  <span style={{
                    background: 'rgba(255, 107, 43, 0.1)',
                    color: 'var(--foreground)',
                    border: '1px solid rgba(255, 107, 43, 0.18)',
                    padding: '9px 13px',
                    borderRadius: '16px 16px 4px 16px',
                    display: 'inline-block',
                    fontSize: 14,
                    lineHeight: 1.6,
                    whiteSpace: 'pre-wrap',
                  }}>
                    {msg.role === 'user' && msg.content === 'generar' ? 'Crear mi plan' : msg.content}
                  </span>
                )}
                {msg.cta === 'ver-sesion' && onNavigate && (
                  <div style={{ marginTop: 8, marginLeft: 4 }}>
                    <button
                      onClick={() => onNavigate('dashboard')}
                      style={{
                        background: 'var(--primary)',
                        color: 'var(--primary-foreground)',
                        border: 'none',
                        borderRadius: 20,
                        fontFamily: 'var(--font-sans)',
                        fontSize: 14,
                        fontWeight: 700,
                        padding: '10px 18px',
                        cursor: 'pointer',
                      }}
                    >
                      Ver mi primera sesión
                    </button>
                  </div>
                )}
                {/* Botón aplicar cambio al plan */}
                {plan?.id
                  && i === lastAssistantIdx
                  && msg.role === 'assistant'
                  && !adjustApplied
                  && !loading
                  && AJUSTE_RE.test(msg.content)
                  && (
                  <div style={{ marginTop: 8, marginLeft: 4 }}>
                    <button
                      onClick={handleApplyAdjust}
                      disabled={adjustLoading}
                      style={{
                        background: 'var(--card)',
                        border: '1px solid var(--primary)',
                        borderRadius: 20,
                        color: 'var(--primary)',
                        fontFamily: 'var(--font-sans)',
                        fontSize: 13,
                        fontWeight: 600,
                        padding: '6px 14px',
                        cursor: adjustLoading ? 'not-allowed' : 'pointer',
                        opacity: adjustLoading ? 0.7 : 1,
                      }}
                    >
                      {adjustLoading ? '⏳ Aplicando...' : '🔄 Aplicar cambio al plan'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
          {loading && (
            <div style={{ display: 'flex', justifyContent: 'flex-start', marginBottom: 12 }}>
              <div>
                <div style={{ fontSize: 11, color: 'var(--muted-foreground)', marginBottom: 3, marginLeft: 4 }}>
                  {nombreCoach}
                </div>
                <div className="typing-indicator">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>
      </div>

      {/* Upgrade banner when limit reached */}
      {limitAlcanzado && noPaga && (
        <div style={{
          background: 'oklch(0.7 0.18 45 / 0.08)',
          borderTop: '1px solid oklch(0.7 0.18 45 / 0.35)',
          padding: '10px 16px',
          flexShrink: 0,
          textAlign: 'center',
        }}>
          <button
            onClick={onShowUpgrade}
            style={{
              background: 'var(--primary)',
              color: 'var(--primary-foreground)',
              border: 'none',
              borderRadius: 24,
              padding: '8px 20px',
              fontFamily: 'var(--font-sans)',
              fontSize: 14,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Hazte Pro — el coach lee todos tus entrenos y {LIMITE_DIARIO.pro} mensajes al día
          </button>
        </div>
      )}

      {/* Message counter */}
      {showCounter && (
        <div style={{
          textAlign: 'center',
          color: 'var(--muted-foreground)',
          fontSize: 12,
          padding: '6px 16px',
          background: 'var(--card)',
          borderTop: '1px solid var(--border)',
          flexShrink: 0,
        }}>
          {remaining} mensajes restantes hoy
        </div>
      )}

      {/* Input */}
      <div style={{
        background: 'oklch(0.15 0.01 60 / 0.95)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        borderTop: showCounter ? 'none' : '1px solid var(--border)',
        padding: '12px 16px',
        flexShrink: 0,
      }}>
        <div style={{ maxWidth: 640, margin: '0 auto' }}>
          {escuchando && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 7,
              marginBottom: 8,
              paddingLeft: 4,
            }}>
              <span style={{
                display: 'inline-block',
                width: 8, height: 8,
                borderRadius: '50%',
                background: 'rgb(239,68,68)',
                animation: 'dotPulse 1s ease-in-out infinite',
                flexShrink: 0,
              }} />
              <span style={{
                fontSize: 13,
                color: 'rgb(239,68,68)',
                fontFamily: 'var(--font-sans)',
                fontWeight: 500,
              }}>
                Escuchando...
              </span>
            </div>
          )}
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            {soportaVoz && (
              <button
                onClick={toggleMic}
                aria-label={escuchando ? 'Detener grabación' : 'Hablar con el coach'}
                disabled={loading}
                title={escuchando ? 'Detener grabación' : 'Hablar con el coach'}
                style={{
                  width: 44, height: 44,
                  background: escuchando ? 'rgba(239,68,68,0.12)' : 'var(--secondary)',
                  border: escuchando ? '1px solid rgba(239,68,68,0.45)' : '1px solid var(--border)',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  flexShrink: 0,
                  transition: 'all 0.2s',
                  color: escuchando ? 'rgb(239,68,68)' : 'var(--muted-foreground)',
                  opacity: loading ? 0.4 : 1,
                  animation: escuchando ? 'dotPulse 1.5s ease-in-out infinite' : 'none',
                }}
              >
                <MicIcon />
              </button>
            )}
            <input
              style={{
                flex: 1,
                background: escuchando ? 'rgba(239,68,68,0.04)' : '#1C1C1E',
                border: escuchando ? '1px solid rgba(239,68,68,0.3)' : '1px solid #2a2a2a',
                borderRadius: 24,
                color: 'var(--foreground)',
                fontFamily: 'var(--font-sans)',
                fontSize: 15,
                padding: '11px 18px',
                outline: 'none',
                opacity: loading ? 0.6 : 1,
                transition: 'border-color 0.2s, background 0.2s',
              }}
              ref={inputRef}
              aria-label="Mensaje para tu coach"
              enterKeyHint="send"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && !e.nativeEvent.isComposing && !loading && !escuchando && sendMessage()}
              placeholder={escuchando ? '🎙 Escuchando tu voz...' : 'Escribe un mensaje...'}
              readOnly={loading}
            />
            <button
              onClick={sendMessage}
              aria-label="Enviar mensaje"
              disabled={loading || !input.trim()}
              style={{
                width: 44, height: 44,
                background: loading || !input.trim() ? 'var(--secondary)' : 'var(--primary)',
                color: loading || !input.trim() ? 'var(--muted-foreground)' : 'var(--primary-foreground)',
                border: loading || !input.trim() ? '1px solid var(--border)' : 'none',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: loading || !input.trim() ? 'not-allowed' : 'pointer',
                transition: 'all 0.2s',
                flexShrink: 0,
                boxShadow: !loading && input.trim() ? '0 0 16px rgba(255,107,43,0.25)' : 'none',
              }}
            >
              <SendIcon />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
