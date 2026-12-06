// Enlaces internos (7-dic-2026): ningún enlace de una guía o de la landing apunta a una página que no existe.
import { describe, it, expect } from 'vitest'
import { readdirSync, readFileSync, existsSync } from 'fs'
import { join } from 'path'

const raiz = join(__dirname, '../..')
const paginas = readdirSync(raiz).filter(f => f.endsWith('.html') && f !== 'index.html')
const existe = ruta => {
  const limpia = ruta.split('#')[0].split('?')[0].replace(/^\//, '')
  if (limpia === '') return true
  if (existsSync(join(raiz, `${limpia}.html`))) return true
  if (existsSync(join(raiz, 'static', limpia)) || existsSync(join(raiz, 'public', limpia))) return true
  return ['app', 'privacidad', 'terminos'].some(p => limpia === p || limpia.startsWith(p + '/'))
}

describe('enlaces internos', () => {
  for (const f of paginas) {
    it(`${f}: todos los enlaces internos existen`, () => {
      const html = readFileSync(join(raiz, f), 'utf8')
      const rotos = [...html.matchAll(/href="(\/[^"]*)"/g)].map(m => m[1]).filter(h => !h.startsWith('//') && !existe(h))
      expect(rotos).toEqual([])
    })
  }
})
