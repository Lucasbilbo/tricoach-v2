const tabs = [
  {
    id: 'dashboard',
    label: 'Hoy',
    icon: (active) => (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none"
        stroke={active ? 'var(--primary)' : 'var(--muted-foreground)'}
        strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
        <polyline points="9 22 9 12 15 12 15 22"/>
      </svg>
    ),
  },
  {
    id: 'plan',
    label: 'Plan',
    icon: (active) => (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none"
        stroke={active ? 'var(--primary)' : 'var(--muted-foreground)'}
        strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="4" width="18" height="18" rx="2"/>
        <line x1="16" y1="2" x2="16" y2="6"/>
        <line x1="8" y1="2" x2="8" y2="6"/>
        <line x1="3" y1="10" x2="21" y2="10"/>
      </svg>
    ),
  },
  {
    id: 'progress',
    label: 'Progreso',
    icon: (active) => (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none"
        stroke={active ? 'var(--primary)' : 'var(--muted-foreground)'}
        strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <line x1="18" y1="20" x2="18" y2="10"/>
        <line x1="12" y1="20" x2="12" y2="4"/>
        <line x1="6" y1="20" x2="6" y2="14"/>
      </svg>
    ),
  },
  {
    id: 'coach',
    label: 'Coach',
    icon: (active) => (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none"
        stroke={active ? 'var(--primary)' : 'var(--muted-foreground)'}
        strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
      </svg>
    ),
  },
  {
    id: 'profile',
    label: 'Perfil',
    icon: (active) => (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none"
        stroke={active ? 'var(--primary)' : 'var(--muted-foreground)'}
        strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
        <circle cx="12" cy="7" r="4"/>
      </svg>
    ),
  },
]

export default function BottomNav({ currentScreen, onNavigate, hasNewMessages = false }) {
  return (
    <nav aria-label="Navegación principal" style={{
      position: 'fixed',
      bottom: 0, left: 0, right: 0,
      background: 'oklch(0.13 0.01 60 / 0.96)',
      backdropFilter: 'blur(24px)',
      WebkitBackdropFilter: 'blur(24px)',
      borderTop: '1px solid var(--border)',
      display: 'flex',
      zIndex: 100,
      paddingBottom: 'env(safe-area-inset-bottom, 12px)',
    }}>
      {tabs.map(({ id, icon, label }) => {
        const active = currentScreen === id
        const isCoach = id === 'coach'
        return (
          <button
            key={id}
            onClick={() => onNavigate(id)}
            aria-current={active ? 'page' : undefined}
            aria-label={isCoach && hasNewMessages ? `${label} (mensaje nuevo)` : label}
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 3,
              height: 58,
              background: 'none',
              border: 'none',
              borderRadius: 0,
              cursor: 'pointer',
              fontFamily: 'var(--font-sans)',
              fontSize: 10,
              fontWeight: active ? 600 : 400,
              padding: 0,
              letterSpacing: '0.04em',
              color: active ? 'var(--primary)' : 'var(--muted-foreground)',
              transition: 'color 0.18s ease',
              position: 'relative',
            }}
          >
            {isCoach && hasNewMessages && (
              <span style={{
                position: 'absolute',
                top: 6,
                left: '50%',
                marginLeft: 6,
                width: 6,
                height: 6,
                borderRadius: 99,
                background: '#FF6B2B',
                display: 'block',
              }} />
            )}
            {icon(active)}
            <span>{label}</span>
          </button>
        )
      })}
    </nav>
  )
}
