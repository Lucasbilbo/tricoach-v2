// Iconos SVG sueltos (regla del proyecto: nunca emojis como iconos en la UI).
const PATHS = {
  run: ['M22 12h-4l-3 9L9 3l-3 9H2'],
  bike: ['M15 6a1 1 0 1 0 0-2 1 1 0 0 0 0 2z', 'M12 17.5V14l-3-3 4-3 2 3h2', 'M5.5 14a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z', 'M18.5 14a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z'],
  swim: ['M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1', 'M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1', 'M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1'],
  fuerza: ['M6.5 6.5v11', 'M17.5 6.5v11', 'M3.5 9v6', 'M20.5 9v6', 'M6.5 12h11'],
  brote: ['M7 20h10', 'M10 20c5.5-2.5.8-6.4 3-10', 'M9.5 9.4c1.1.8 1.8 2.2 2.3 3.7-2 .4-3.5.4-4.8-.3-1.2-.6-2.3-1.9-3-4.2 2.8-.5 4.4 0 5.5.8z', 'M14.1 6a7 7 0 0 0-1.1 4c1.9-.1 3.3-.6 4.3-1.4 1-1 1.6-2.3 1.7-4.6-2.7.1-4 1-4.9 2z'],
  llama: ['M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z'],
  rayo: ['M13 2 3 14h9l-1 8 10-12h-9l1-8z'],
  casa: ['m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z', 'M9 22V12h6v10'],
  calendario: ['M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z', 'M16 2v4', 'M8 2v4', 'M3 10h18'],
  grafico: ['M3 3v18h18', 'M7 15v3', 'M12 10v8', 'M17 6v12'],
  chat: ['M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z'],
  usuario: ['M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2', 'M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8z'],
  altavoz: ['M11 5 6 9H2v6h4l5 4V5z', 'M15.5 8.5a5 5 0 0 1 0 7'],
  silencio: ['M11 5 6 9H2v6h4l5 4V5z', 'M23 9l-6 6', 'M17 9l6 6'],
}

export default function Icono({ nombre, size = 20, color = 'currentColor', strokeWidth = 1.8, style }) {
  const paths = PATHS[nombre]
  if (!paths) return null
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}
      strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
      style={{ flexShrink: 0, ...style }}>
      {paths.map((d, i) => <path key={i} d={d} />)}
    </svg>
  )
}

// Deporte → icono (Triatlón = natación + bici + running).
export function IconoDeporte({ deporte, size = 20, color = 'currentColor' }) {
  if (deporte === 'triatlon') {
    return (
      <span style={{ display: 'inline-flex', gap: 2, alignItems: 'center' }}>
        {['swim', 'bike', 'run'].map(n => <Icono key={n} nombre={n} size={Math.round(size * 0.72)} color={color} />)}
      </span>
    )
  }
  const nombre = { running: 'run', natacion: 'swim', hyrox: 'fuerza', ciclismo: 'bike' }[deporte]
  return nombre ? <Icono nombre={nombre} size={size} color={color} /> : null
}
