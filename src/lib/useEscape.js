import { useEffect } from 'react'

// Cierra un modal con la tecla Escape (accesibilidad con teclado).
export function useEscape(onClose) {
  useEffect(() => {
    const h = (e) => { if (e.key === 'Escape') onClose?.() }
    document.addEventListener('keydown', h)
    return () => document.removeEventListener('keydown', h)
  }, [onClose])
}
