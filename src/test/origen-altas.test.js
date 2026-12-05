// Origen de cada alta (dic-2026): captura en el navegador, escritura al crear la cuenta y migración 019.
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { readFileSync } from 'fs'
import { join } from 'path'
import { construirOrigen, recordarOrigen, origenPendiente, olvidarOrigen } from '../lib/origen'

const insertados = []
let fallarConOrigen = false
vi.mock('../lib/supabase', () => ({
  supabase: {
    from: vi.fn(() => ({
      insert: vi.fn((filas) => {
        insertados.push(filas[0])
        const falla = fallarConOrigen && 'origen' in filas[0]
        return { select: () => ({ single: () => ({ data: falla ? null : { id: filas[0].id }, error: falla ? { message: 'x' } : null }) }) }
      }),
    })),
  },
}))
const { createProfile } = await import('../lib/profiles')
const raiz = join(__dirname, '../../')

describe('construirOrigen', () => {
  it('guarda utm saneados', () => {
    expect(construirOrigen({ search: '?utm_source=Instagram&utm_medium=bio&utm_campaign=zona 2!' })).toEqual({ utm_source: 'instagram', utm_medium: 'bio', utm_campaign: 'zona2' })
  })
  it('de otra web solo el dominio; de nuestras páginas la ruta sin parámetros', () => {
    expect(construirOrigen({ referrer: 'https://www.google.com/search?q=mi+nombre', host: 'getricoach.com' })).toEqual({ ref: 'www.google.com' })
    expect(construirOrigen({ referrer: 'https://getricoach.com/entrenamiento-zona-2?x=1#a', host: 'getricoach.com' })).toEqual({ pagina: '/entrenamiento-zona-2' })
  })
  it('ignora recargas dentro de la app y referrers inválidos', () => {
    expect(construirOrigen({ referrer: 'https://getricoach.com/app/privacidad', host: 'getricoach.com' })).toBeNull()
    expect(construirOrigen({ referrer: 'no es una url' })).toBeNull()
  })
  it('marca la invitación sin guardar el código', () => {
    const o = construirOrigen({ invitacion: true, search: '?inv=' + 'a'.repeat(48) })
    expect(o).toEqual({ inv: true })
  })
  it('sin nada devuelve null (no se guarda nada)', () => {
    expect(construirOrigen({ search: '', referrer: '' })).toBeNull()
  })
  it('no incluye el email ni otros parámetros', () => {
    const o = construirOrigen({ search: '?email=a@b.com&utm_source=x&code=1' })
    expect(JSON.stringify(o)).not.toMatch(/@|email|code/)
  })
})

describe('recordar y crear el perfil', () => {
  beforeEach(() => { sessionStorage.clear(); insertados.length = 0; fallarConOrigen = false })
  it('el primer contacto de la pestaña manda', () => {
    recordarOrigen({ search: '?utm_source=instagram' })
    recordarOrigen({ search: '?utm_source=otro' })
    expect(origenPendiente()).toEqual({ utm_source: 'instagram' })
  })
  it('createProfile incluye el origen y lo olvida después', async () => {
    recordarOrigen({ search: '?utm_source=instagram' })
    await createProfile({ id: 'u1', email: 'a@b.com' })
    expect(insertados[0].origen).toEqual({ utm_source: 'instagram' })
    expect(origenPendiente()).toBeNull()
  })
  it('sin origen, la fila es la de siempre', async () => {
    await createProfile({ id: 'u1', email: 'a@b.com' })
    expect(insertados[0]).toEqual({ id: 'u1', email: 'a@b.com', plan: 'free' })
  })
  it('si el origen falla, la cuenta se crea igualmente sin él', async () => {
    fallarConOrigen = true
    recordarOrigen({ search: '?utm_source=instagram' })
    const p = await createProfile({ id: 'u1', email: 'a@b.com' })
    expect(p).toEqual({ id: 'u1' })
    expect(insertados).toHaveLength(2)
    expect('origen' in insertados[1]).toBe(false)
  })
  it('olvidarOrigen limpia', () => {
    recordarOrigen({ search: '?utm_source=x' }); olvidarOrigen()
    expect(origenPendiente()).toBeNull()
  })
})

describe('migración 019 y textos', () => {
  const sql = readFileSync(join(raiz, 'supabase/migrations/019_origen_altas.sql'), 'utf8')
  it('añade una columna anulable, limita su forma y la protege en UPDATE', () => {
    expect(sql).toMatch(/ADD COLUMN IF NOT EXISTS origen jsonb;/)
    expect(sql).toMatch(/length\(origen::text\) <= 600/)
    expect(sql).toMatch(/NEW\.origen := OLD\.origen;/)
    expect(sql).not.toMatch(/NEW\.origen := NULL/) // en INSERT el navegador puede dar su origen
    expect(sql).not.toMatch(/DROP COLUMN|DROP TABLE|DELETE FROM|UPDATE profiles/)
  })
  it('la función conserva todas las protecciones anteriores', () => {
    const anterior = readFileSync(join(raiz, 'supabase/migrations/011_trial_reactivacion.sql'), 'utf8')
    for (const campo of anterior.match(/NEW\.\w+ := OLD\.\w+;/g)) expect(sql).toContain(campo)
  })
  it('Privacidad lo cuenta y está fechada hoy', () => {
    const p = readFileSync(join(raiz, 'src/pages/Privacidad.jsx'), 'utf8')
    expect(p).toContain('De dónde vienes al registrarte')
    expect(p).toContain('5 de diciembre de 2026')
  })
  it('build-static añade a las páginas públicas el script que conserva los utm, sin cookies', () => {
    const b = readFileSync(join(raiz, 'scripts/build-static.js'), 'utf8')
    expect(b).toContain('/*utm*/')
    expect(b).not.toMatch(/document\.cookie|localStorage|sessionStorage/)
  })
})

describe('captura de email en las calculadoras y landing en iPhone (dic-2026)', () => {
  const { readdirSync } = require('fs')
  const calcs = readdirSync(raiz).filter(f => /^calculadora-.*\.html$/.test(f))
  it('las 7 calculadoras llevan el formulario de la lista, con trampa anti-bots y origen de la página', () => {
    expect(calcs.length).toBeGreaterThanOrEqual(7)
    for (const f of calcs) {
      const h = readFileSync(join(raiz, f), 'utf8')
      expect(h, f).toContain('suscribir-plan')
      expect(h, f).toContain('name="website"')
      expect(h, f).toContain('location.pathname')
      expect(h.match(/id="sub-box"/g), f).toHaveLength(1)
    }
  })
  it('la tabla comparativa de la landing se adapta a menos de 640 px', () => {
    const h = readFileSync(join(raiz, 'landing.html'), 'utf8')
    expect(h).toMatch(/@media \(max-width: 640px\) \{\s*\.diff-table \{ table-layout: fixed/)
  })
})
