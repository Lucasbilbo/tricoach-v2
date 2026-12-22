import { useState, useEffect, useRef, lazy, Suspense } from 'react'
import { supabase } from './lib/supabase'
import { getProfile, createProfile, updateProfile } from './lib/profiles'
import { getPlanActual, getPlanProximaSemana, getHistorialPlanes, generatePlan, completarSesion, getNextWeekStart, esFormatoAntiguo } from './lib/plans'
import { esCicloCompletado, semanaDelCiclo } from './lib/cycles'
import { getHoyMadrid } from './lib/fechas'
import Login from './components/Login'
const Onboarding = lazy(() => import('./components/Onboarding'))
const Chat = lazy(() => import('./components/Chat'))
const WeeklyPlan = lazy(() => import('./components/WeeklyPlan'))
const EditProfile = lazy(() => import('./components/EditProfile'))
import StravaConnect from './components/StravaConnect'
import BottomNav from './components/BottomNav'
import CookieBanner from './components/CookieBanner'
const UpgradeModal = lazy(() => import('./components/UpgradeModal'))
import Dashboard from './components/Dashboard'
const Progress = lazy(() => import('./components/Progress'))
const SessionDetail = lazy(() => import('./components/SessionDetail'))
import ErrorBoundary from './components/ErrorBoundary'
const WelcomeGuide = lazy(() => import('./components/WelcomeGuide'))
import { enPrueba, diasPruebaRestantes } from './lib/planEfectivo'
import TrialBanner from './components/TrialBanner'
import { track } from './lib/analytics'
import InvitarCard from './components/InvitarCard'
import TestimonioCard from './components/TestimonioCard'
import { guardarInvitacion, canjearPendiente } from './lib/invitacion'
import { recordarOrigen } from './lib/origen'
import { guardarSemana } from './lib/semanaPrevia'

// Enlace del email de acceso (function enlace-acceso): /app#acceso=<código de un solo uso>
const codigoAcceso = () => /^#acceso=([\w-]{16,200})$/.exec(window.location.hash)?.[1] || null

function App() {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [activeCycle, setActiveCycle] = useState(null)
  const [plan, setPlan] = useState(null)
  const [planProximaSemana, setPlanProximaSemana] = useState(null)
  const [historialPlanes, setHistorialPlanes] = useState([])
  const [planActualizadoPorCoach, setPlanActualizadoPorCoach] = useState(null)
  const [planLoading, setPlanLoading] = useState(true)
  const [loading, setLoading] = useState(true)
  const [perfilEstado, setPerfilEstado] = useState('cargando') // cargando | listo | error
  const [accediendo, setAccediendo] = useState(() => !!codigoAcceso())
  const [avisoAcceso, setAvisoAcceso] = useState('')
  const [currentScreen, setCurrentScreen] = useState('dashboard')
  const [showUpgradeModal, setShowUpgradeModal] = useState(false)
  const [upgradeSuccess, setUpgradeSuccess] = useState(false)
  const [selectedSession, setSelectedSession] = useState(null)
  const [chatPrefill, setChatPrefill] = useState('')
  const [planActualizando, setPlanActualizando] = useState(false)
  const [cicloCompletado, setCicloCompletado] = useState(false)
  const [cicloRenovadoSuccess, setCicloRenovadoSuccess] = useState(false)
  const [renovandoCiclo, setRenovandoCiclo] = useState(false)
  const [cuentaEliminada, setCuentaEliminada] = useState(false)
  const stravaSyncedRef = useRef(false)
  const invitacionRef = useRef(false)
  const [avisoInvitacion, setAvisoInvitacion] = useState(null)
  const [stravaSyncToast, setStravaSyncToast] = useState(null)
  const [stravaCallbackCode, setStravaCallbackCode] = useState(null)

  async function loadOrCreateProfile(user) {
    let profile = await getProfile(user.id)
    if (profile?.deleted_at) {
      await supabase.auth.signOut()
      setCuentaEliminada(true)
      return
    }
    if (!profile) {
      profile = await createProfile(user)
      const method = user.app_metadata?.provider === 'email' ? 'codigo' : 'google'
      if (profile) track('sign_up', { method })
      else profile = await getProfile(user.id) // otra carga simultánea ya lo había creado
    }
    // Sin perfil no se enseña el onboarding: a quien ya tiene cuenta le haría rellenar (y pisar) sus datos por un fallo de red.
    if (!profile) { setPerfilEstado('error'); return }
    setProfile(profile)
    setPerfilEstado('listo')
    // El macrociclo se crea cuando el onboarding está hecho (deporte + carreras).
    // Antes se creaba al iniciar sesión con el perfil vacío y salía genérico, sin carrera.
    if (profile?.deporte) loadOrCreateCycle(user.id, profile)
  }

  function tieneCarreraFutura(profile) {
    const hoy = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' })
    return Array.isArray(profile?.carreras) &&
      profile.carreras.some(c => /^\d{4}-\d{2}-\d{2}$/.test(c?.fecha || '') && c.fecha > hoy)
  }

  // Ciclos creados sin carrera aunque el usuario tenga una (bug hasta nov-2026):
  // se recalculan una vez para que el plan apunte a su carrera.
  async function repararCicloSinCarrera(cycle, profile) {
    if (!cycle || cycle.fecha_carrera || !tieneCarreraFutura(profile)) return cycle
    try {
      const res = await fetch('/.netlify/functions/recalculate-cycle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: profile.id }),
      })
      const data = await res.json().catch(() => ({}))
      return res.ok && data.cycle ? data.cycle : cycle
    } catch {
      return cycle
    }
  }

  async function loadOrCreateCycle(userId, profile) {
    try {
      if (profile?.active_cycle_id) {
        // Ciclo ya existe — obtenerlo de Supabase
        const { data } = await supabase
          .from('training_cycles')
          .select('*')
          .eq('id', profile.active_cycle_id)
          .maybeSingle()
        if (data) setActiveCycle(await repararCicloSinCarrera(data, profile))
      } else {
        // Crear ciclo nuevo
        const res = await fetch('/.netlify/functions/create-cycle', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId }),
        })
        const data = await res.json().catch(() => ({}))
        if (res.ok && data.cycle) setActiveCycle(data.cycle)
        else if (!res.ok) console.error('[App] create-cycle failed:', res.status, data.error)
      }
    } catch (e) {
      console.error('[App] loadOrCreateCycle error:', e)
    }
  }

  useEffect(() => {
    if (!activeCycle) { setCicloCompletado(false); return }
    setCicloCompletado(esCicloCompletado(activeCycle, semanaDelCiclo(activeCycle.fecha_inicio, getHoyMadrid())))
  }, [activeCycle])

  useEffect(() => {
    if (!session?.user?.id || !plan || !profile?.strava_token || stravaSyncedRef.current) return
    stravaSyncedRef.current = true
    fetch('/.netlify/functions/strava-sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: session.user.id })
    })
      .then(r => r.json())
      .then(data => {
        if (data.sincronizadas > 0 && data.sesiones) {
          setPlan(prev => prev ? { ...prev, sesiones: data.sesiones } : prev)
          setStravaSyncToast(`✓ ${data.sincronizadas} sesión${data.sincronizadas > 1 ? 'es' : ''} sincronizada${data.sincronizadas > 1 ? 's' : ''} con Strava`)
          setTimeout(() => setStravaSyncToast(null), 4000)
        }
      })
      .catch(() => {})
  }, [session?.user?.id, plan?.id, profile?.strava_token]) // eslint-disable-line react-hooks/exhaustive-deps

  async function handleRenovarCiclo() {
    if (!session?.user?.id) return
    setRenovandoCiclo(true)
    try {
      // Marcar ciclo actual como completado
      if (activeCycle?.id) {
        await supabase.from('training_cycles').update({ estado: 'completed' }).eq('id', activeCycle.id)
      }
      // Crear nuevo ciclo
      const res = await fetch('/.netlify/functions/create-cycle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: session.user.id }),
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok && data.cycle) {
        setActiveCycle(data.cycle)
        setCicloCompletado(false)
        setCicloRenovadoSuccess(true)
        setTimeout(() => setCicloRenovadoSuccess(false), 4000)
      }
    } catch (e) {
      console.error('[App] handleRenovarCiclo error:', e)
    } finally {
      setRenovandoCiclo(false)
    }
  }

  function handleNavigate(screen) {
    window.scrollTo(0, 0)
    // Each screen uses its own overflow-y:auto container (.screen-enter) — reset its scroll too
    document.querySelectorAll('.screen-enter').forEach(el => { el.scrollTop = 0 })
    setCurrentScreen(screen)
  }

  function handleCoachPlanUpdate(updated) {
    setPlan(updated)
    setPlanActualizadoPorCoach(Date.now())
  }

  async function handlePersonalidadChange(e) {
    const nueva = e.target.value
    await supabase.from('profiles').update({ personalidad: nueva }).eq('id', session.user.id)
    setProfile({ ...profile, personalidad: nueva })
  }

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    recordarOrigen({ search: window.location.search, referrer: document.referrer, host: window.location.host, invitacion: !!params.get('inv') })
    if (params.get('upgrade') === 'success') {
      setUpgradeSuccess(true)
      track('upgrade_success')
      window.history.replaceState({}, '', window.location.pathname)
      setTimeout(() => setUpgradeSuccess(false), 12000)
    }
    if (params.get('semana')) guardarSemana(params.get('semana'))
    // Enlace de invitación: guardar el código antes del login (Google recarga la página)
    if (params.get('inv')) {
      guardarInvitacion(params.get('inv'))
      window.history.replaceState({}, '', window.location.pathname)
    }
    // Detectar callback OAuth de Strava — limpiar URL inmediatamente
    const code = params.get('code')
    const state = params.get('state')
    if (code && state === 'strava') {
      setStravaCallbackCode(code)
      window.history.replaceState({}, '', window.location.pathname)
    }
  }, [])

  // Entrar con el enlace del email. El código se quita de la URL antes de usarlo.
  useEffect(() => {
    const hash = codigoAcceso()
    if (!hash) return
    window.history.replaceState({}, '', window.location.pathname)
    supabase.auth.verifyOtp({ token_hash: hash, type: 'email' })
      .catch(error => ({ error }))
      .then(({ error }) => {
        if (error) {
          console.error('Enlace de acceso rechazado:', error)
          setAvisoAcceso('Ese enlace ya se ha usado o ha caducado. Pide un código nuevo.')
        }
        setAccediendo(false)
      })
  }, [])

  // Al volver de pagar, Stripe puede tardar unos segundos en confirmarlo: se vuelve a leer el perfil hasta ver el Pro.
  useEffect(() => {
    if (!upgradeSuccess || !session?.user || profile?.plan === 'pro') return
    const t = setInterval(() => { loadOrCreateProfile(session.user) }, 3000)
    const fin = setTimeout(() => clearInterval(t), 20000)
    return () => { clearInterval(t); clearTimeout(fin) }
  }, [upgradeSuccess, session?.user?.id, profile?.plan]) // eslint-disable-line react-hooks/exhaustive-deps

  // Canjear la invitación cuando la cuenta ya ha terminado la configuración
  useEffect(() => {
    if (!session?.user?.id || !profile?.deporte || invitacionRef.current) return
    invitacionRef.current = true
    canjearPendiente(session.user.id).then(r => {
      if (r?.resultado !== 'ok') return
      track('invitacion_canjeada')
      loadOrCreateProfile(session.user)
      setAvisoInvitacion(`Invitación activada: ${r.dias} días más de Pro`)
      setTimeout(() => setAvisoInvitacion(null), 6000)
    })
  }, [session?.user?.id, profile?.deporte]) // eslint-disable-line react-hooks/exhaustive-deps

  // Procesar callback de Strava en cuanto la sesión esté disponible
  useEffect(() => {
    if (!stravaCallbackCode || !session?.user?.id) return
    setCurrentScreen('profile')
    setStravaSyncToast('Conectando Strava...')
    fetch('/.netlify/functions/strava-auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: stravaCallbackCode, userId: session.user.id, redirectUri: import.meta.env.VITE_APP_URL || window.location.origin }),
    })
      .then(r => r.json())
      .then(data => {
        setStravaCallbackCode(null)
        if (data.ok) {
          track('strava_connected')
          loadOrCreateProfile(session.user)
          setStravaSyncToast('✓ Strava conectado')
          setTimeout(() => setStravaSyncToast(null), 4000)
        } else {
          setStravaSyncToast(null)
        }
      })
      .catch(() => {
        setStravaCallbackCode(null)
        setStravaSyncToast(null)
      })
  }, [stravaCallbackCode, session?.user?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      setSession(session)
      if (session) {
        await loadOrCreateProfile(session.user)
        getPlanActual(session.user.id).then(async (p) => {
          if (p && esFormatoAntiguo(p.sesiones)) {
            setPlanActualizando(true)
            // forzar: migración de formato antiguo — debe reemplazar el plan existente
            const regenerado = await generatePlan(session.user.id, null, null, null, true).catch(() => null)
            setPlan(regenerado?.sesiones ? regenerado : p)
            setPlanActualizando(false)
          } else {
            setPlan(p)
          }
          setPlanLoading(false)
        }).catch(() => setPlanLoading(false))
        getPlanProximaSemana(session.user.id).then(setPlanProximaSemana).catch(() => {})
        getHistorialPlanes(session.user.id).then(setHistorialPlanes).catch(() => {})
      } else {
        setPlanLoading(false)
      }
      setLoading(false)
    })

    // Supabase emite SIGNED_IN cada vez que la pestaña recupera el foco y TOKEN_REFRESHED cada hora:
    // solo se recarga perfil y plan si cambia la persona, y se cancela la suscripción al desmontar.
    let uidActual = null
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(prev => (prev?.user?.id === session?.user?.id && session ? prev : session))
      if (!session) {
        // Con el código por email se puede salir y entrar con otra cuenta sin recargar: no dejar nada de la anterior.
        uidActual = null
        setProfile(null)
        setPerfilEstado('cargando')
        setPlan(null)
        setPlanProximaSemana(null)
        setHistorialPlanes([])
        setActiveCycle(null)
        setCurrentScreen('dashboard')
        invitacionRef.current = false
      }
      if (session && session.user.id !== uidActual) {
        uidActual = session.user.id
        loadOrCreateProfile(session.user)
        getPlanActual(session.user.id).then(setPlan).catch(() => {})
        getPlanProximaSemana(session.user.id).then(setPlanProximaSemana).catch(() => {})
        getHistorialPlanes(session.user.id).then(setHistorialPlanes).catch(() => {})
      }
    })
    return () => sub?.subscription?.unsubscribe?.()
  }, [])

  useEffect(() => {
    if (!session?.user?.id) return
    const uid = session.user.id
    const channel = supabase
      .channel(`plans:${uid}`)
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'plans',
        filter: `user_id=eq.${uid}`
      }, (payload) => {
        const updated = payload.new
        if (!updated?.semana) return
        const nextMonday = getNextWeekStart()
        if (updated.semana === nextMonday) {
          setPlanProximaSemana(updated)
        } else {
          const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' })
          const sixDaysAgo = new Date()
          sixDaysAgo.setDate(sixDaysAgo.getDate() - 6)
          if (updated.semana <= today && updated.semana >= sixDaysAgo.toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' })) {
            setPlan(updated)
          }
        }
      })
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [session?.user?.id])

  if (loading || (accediendo && !session) || (session && !profile && perfilEstado === 'cargando' && !cuentaEliminada)) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', color: 'var(--muted-foreground)' }}>
      Cargando...
    </div>
  )

  if (cuentaEliminada) return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100vh', padding: 24, textAlign: 'center', color: 'var(--foreground)' }}>
      <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: 22, fontWeight: 700, marginBottom: 12 }}>Cuenta eliminada</h2>
      <p style={{ color: 'var(--muted-foreground)', fontSize: 15, maxWidth: 300 }}>Esta cuenta ha sido eliminada y ya no está disponible.</p>
    </div>
  )

  if (!session) return <Login aviso={avisoAcceso} />

  if (!profile) return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', gap: 16, padding: 24, textAlign: 'center' }}>
      <p role="alert" style={{ fontSize: 16, maxWidth: 300, lineHeight: 1.5 }}>No hemos podido cargar tu cuenta. Revisa la conexión e inténtalo de nuevo.</p>
      <button
        onClick={() => { setPerfilEstado('cargando'); loadOrCreateProfile(session.user) }}
        style={{ background: 'var(--primary)', color: 'var(--primary-foreground)', border: 'none', borderRadius: 24, minHeight: 44, padding: '10px 24px', fontFamily: 'var(--font-sans)', fontSize: 15, fontWeight: 700, cursor: 'pointer' }}
      >
        Reintentar
      </button>
    </div>
  )

  if (!profile?.deporte) {
    return (
      <Suspense fallback={null}>
        <Onboarding
          userId={session.user.id}
          onComplete={async () => {
            await loadOrCreateProfile(session.user)
            setCurrentScreen('coach')
          }}
        />
      </Suspense>
    )
  }

  return (
    <div style={{ background: 'var(--background)', minHeight: '100vh' }}>
      <Suspense fallback={null}>
      {upgradeSuccess && (
        <div style={{
          position: 'fixed',
          top: 16,
          left: '50%',
          transform: 'translateX(-50%)',
          background: 'var(--success)',
          color: 'oklch(0.13 0.01 60)',
          borderRadius: 'var(--radius)',
          padding: '10px 20px',
          fontWeight: 600,
          fontSize: 14,
          zIndex: 200,
          fontFamily: 'var(--font-sans)',
          boxShadow: '0 4px 20px oklch(0 0 0 / 0.3)',
        }}>
          {profile.plan === 'pro' ? 'Ya eres Pro. Gracias por confiar en tu coach.' : 'Pago recibido. Activando tu Pro…'}
        </div>
      )}

      {avisoInvitacion && (
        <div role="status" style={{ position: 'fixed', top: 16, left: '50%', transform: 'translateX(-50%)', background: 'var(--success)', color: 'oklch(0.13 0.01 60)', borderRadius: 'var(--radius)', padding: '10px 20px', fontWeight: 600, fontSize: 14, zIndex: 200, width: 'max-content', maxWidth: 'calc(100% - 32px)', fontFamily: 'var(--font-sans)' }}>
          {avisoInvitacion}
        </div>
      )}

      {cicloRenovadoSuccess && (
        <div style={{
          position: 'fixed',
          top: 16,
          left: '50%',
          transform: 'translateX(-50%)',
          background: 'var(--success)',
          color: 'oklch(0.13 0.01 60)',
          borderRadius: 'var(--radius)',
          padding: '10px 20px',
          fontWeight: 600,
          fontSize: 14,
          zIndex: 200,
          fontFamily: 'var(--font-sans)',
          boxShadow: '0 4px 20px oklch(0 0 0 / 0.3)',
          whiteSpace: 'nowrap',
        }}>
          {`Nuevo ciclo iniciado${activeCycle?.semanas_totales ? `: semana 1 de ${activeCycle.semanas_totales}` : ''}`}
        </div>
      )}

      {stravaSyncToast && (
        <div style={{
          position: 'fixed',
          top: 16,
          left: '50%',
          transform: 'translateX(-50%)',
          background: 'var(--success)',
          color: 'oklch(0.13 0.01 60)',
          borderRadius: 'var(--radius)',
          padding: '10px 20px',
          fontWeight: 600,
          fontSize: 14,
          zIndex: 200,
          fontFamily: 'var(--font-sans)',
          boxShadow: '0 4px 20px oklch(0 0 0 / 0.3)',
          whiteSpace: 'nowrap',
        }}>
          {stravaSyncToast}
        </div>
      )}

      {planActualizando && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0,
          background: 'var(--card)',
          borderBottom: '1px solid var(--border)',
          textAlign: 'center',
          padding: '10px 16px',
          fontSize: 13,
          color: 'var(--muted-foreground)',
          fontFamily: 'var(--font-sans)',
          zIndex: 100,
        }}>
          Actualizando tu plan con el nuevo formato...
        </div>
      )}

      {currentScreen === 'dashboard' && (
        <TrialBanner profile={profile} onShowUpgrade={() => setShowUpgradeModal(true)} />
      )}

      {currentScreen === 'dashboard' && (
        <ErrorBoundary fallbackMessage="No se pudo cargar el entrenamiento de hoy">
          <Dashboard
            userId={session.user.id}
            plan={plan}
            profile={profile}
            activeCycle={activeCycle}
            loading={planLoading}
            onPlanUpdate={setPlan}
            onNavigate={handleNavigate}
            ultimoPlan={historialPlanes[0] || null}
            cicloCompletado={cicloCompletado}
            onRenovarCiclo={handleRenovarCiclo}
            renovandoCiclo={renovandoCiclo}
          />
        </ErrorBoundary>
      )}

      {currentScreen === 'coach' && (
        <ErrorBoundary fallbackMessage="No se pudo cargar el chat con tu coach">
          <Chat
            userId={session.user.id}
            profile={profile}
            activeCycle={activeCycle}
            plan={plan}
            planProximaSemana={planProximaSemana}
            historialPlanes={historialPlanes}
            personalidad={profile?.personalidad || 'cercano'}
            onPersonalidadChange={handlePersonalidadChange}
            onShowUpgrade={() => setShowUpgradeModal(true)}
            onPlanUpdate={handleCoachPlanUpdate}
            onNavigate={handleNavigate}
            prefillMessage={chatPrefill}
          />
        </ErrorBoundary>
      )}

      {currentScreen === 'plan' && (
        <ErrorBoundary fallbackMessage="No se pudo cargar el plan semanal">
          <WeeklyPlan
            userId={session.user.id}
            profile={profile}
            plan={plan}
            onPlanUpdate={setPlan}
            onSessionDetail={setSelectedSession}
            onNavigate={handleNavigate}
            onPlanProximaSemanaUpdate={setPlanProximaSemana}
            planActualizadoPorCoach={planActualizadoPorCoach}
            planProximaSemana={planProximaSemana}
            onShowUpgrade={() => setShowUpgradeModal(true)}
          />
        </ErrorBoundary>
      )}

      {currentScreen === 'progress' && (
        <Progress
          userId={session.user.id}
          profile={profile}
          activeCycle={activeCycle}
          plan={plan}
          onNavigate={handleNavigate}
        />
      )}

      {currentScreen === 'profile' && (
        <div style={{ paddingBottom: 'calc(80px + env(safe-area-inset-bottom, 16px))' }}>
          {/* Profile header */}
          <div style={{
            background: 'var(--background)',
            borderBottom: '1px solid var(--border)',
            padding: '20px 20px 18px',
          }}>
            <div style={{ maxWidth: 640, margin: '0 auto', display: 'flex', alignItems: 'center', gap: 14 }}>
              <div style={{
                width: 44, height: 44, borderRadius: '50%',
                background: 'var(--primary)',
                color: 'var(--primary-foreground)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontFamily: 'var(--font-serif)',
                fontSize: 20, fontWeight: 700, flexShrink: 0,
              }}>
                {(profile?.nombre?.[0] || session.user.email?.[0] || 'U').toUpperCase()}
              </div>
              <div>
                <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: 20, fontWeight: 700, lineHeight: 1.2 }}>
                  {profile?.nombre || 'Mi perfil'}
                </h2>
                <p style={{ fontSize: 12, color: 'var(--muted-foreground)', marginTop: 2 }}>
                  {profile?.plan === 'pro' ? '✦ Plan Pro' : enPrueba(profile) ? `✦ Prueba Pro · ${diasPruebaRestantes(profile)} d` : 'Plan Free'}
                  {profile?.deporte ? ` · ${profile.deporte}` : ''}
                </p>
              </div>
            </div>
          </div>

          <div style={{ maxWidth: 640, margin: '0 auto', padding: '16px 16px 0' }}>
            {/* Coach style section */}
            <div style={{ marginBottom: 8 }}>
              <p style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--muted-foreground)', fontWeight: 600, marginBottom: 10, paddingLeft: 2 }}>
                Estilo del coach
              </p>
              <div style={{
                background: 'var(--card)',
                border: '1px solid var(--border)',
                borderRadius: 12,
                padding: '4px',
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 4,
              }}>
                {[
                  { value: 'cercano', label: '😊 Cercano' },
                  { value: 'estricto', label: '💪 Estricto' },
                  { value: 'gracioso', label: '😄 Gracioso' },
                  { value: 'motivador', label: '🔥 Motivador' },
                ].map(({ value, label }) => {
                  const isActive = (profile?.personalidad || 'cercano') === value
                  return (
                    <button
                      key={value}
                      onClick={() => handlePersonalidadChange({ target: { value } })}
                      style={{
                        background: isActive ? 'var(--primary)' : 'transparent',
                        border: 'none',
                        borderRadius: 8,
                        color: isActive ? 'var(--primary-foreground)' : 'var(--muted-foreground)',
                        fontFamily: 'var(--font-sans)',
                        fontSize: 14,
                        fontWeight: isActive ? 700 : 400,
                        padding: '10px 12px',
                        cursor: 'pointer',
                        transition: 'all 0.2s',
                        textAlign: 'center',
                      }}
                    >
                      {label}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Solo para quien ya tiene Strava conectado: cerrado a conexiones nuevas */}
            {profile?.strava_token && (
            <div style={{ marginBottom: 8 }}>
              <p style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--muted-foreground)', fontWeight: 600, marginBottom: 10, paddingLeft: 2 }}>
                Integraciones
              </p>
              <div style={{
                background: 'var(--card)',
                border: '1px solid var(--border)',
                borderRadius: 12,
                padding: 16,
              }}>
                <StravaConnect
                  key={profile?.strava_token ? 'strava-on' : 'strava-off'}
                  userId={session.user.id}
                />
              </div>
            </div>
            )}

            <InvitarCard userId={session.user.id} esProDePago={profile?.plan === 'pro'} />
            <TestimonioCard userId={session.user.id} nombreInicial={profile?.nombre} variante="perfil" />
          </div>

          <EditProfile
            profile={profile}
            onUpdate={(updated) => setProfile(updated)}
            onClose={() => handleNavigate('coach')}
            onShowUpgrade={() => setShowUpgradeModal(true)}
            onCycleUpdated={setActiveCycle}
          />

          <div style={{ maxWidth: 640, margin: '0 auto', padding: '8px 16px 16px', textAlign: 'center' }}>
            <button
              onClick={() => supabase.auth.signOut()}
              style={{
                background: 'transparent',
                border: '1px solid var(--border)',
                borderRadius: 99,
                color: 'var(--muted-foreground)',
                padding: '10px 28px',
                cursor: 'pointer',
                fontFamily: 'var(--font-sans)',
                fontSize: 14,
                transition: 'border-color 0.2s, color 0.2s',
              }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--destructive)'; e.currentTarget.style.color = 'var(--foreground)' }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--muted-foreground)' }}
            >
              Cerrar sesión
            </button>
          </div>
        </div>
      )}

      {profile && !profile.onboarding_visto && (
        <WelcomeGuide
          onNavigate={setCurrentScreen}
          volverA={currentScreen}
          onComplete={async () => {
            await updateProfile(session.user.id, { onboarding_visto: true })
            setProfile(prev => ({ ...prev, onboarding_visto: true }))
          }}
        />
      )}

      <BottomNav currentScreen={currentScreen} onNavigate={handleNavigate} />
      {/* Mientras dura la guía de bienvenida el aviso de cookies espera: tapaba la barra inferior que la guía señala */}
      {!(profile && !profile.onboarding_visto) && <CookieBanner />}

      {selectedSession && (
        <SessionDetail
          sesion={selectedSession}
          profile={profile}
          onClose={() => setSelectedSession(null)}
          onAskCoach={(text) => {
            setSelectedSession(null)
            setChatPrefill(text)
            handleNavigate('coach')
          }}
          onComplete={async (rpe) => {
            if (plan?.id) {
              const updated = await completarSesion(plan.id, selectedSession.dia, { rpe }).catch(() => null)
              if (updated) setPlan(updated)
            }
            setSelectedSession(null)
          }}
        />
      )}

      {showUpgradeModal && (
        <UpgradeModal
          userId={session.user.id}
          onClose={() => setShowUpgradeModal(false)}
        />
      )}
      </Suspense>
    </div>
  )
}

export default App
