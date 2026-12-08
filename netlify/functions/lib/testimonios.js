// Testimonios reales (dic-2026): lógica pura. Solo se pide opinión a quien ya ha usado el producto
// (sesiones marcadas), solo se guarda con consentimiento explícito y solo se publica lo aprobado a mano.
const MIN_SESIONES = 4;
const MIN_TEXTO = 20;
const MAX_TEXTO = 600;
const MAX_NOMBRE = 30;
const MAX_PUBLICOS = 6;

const esDescanso = s => ['descanso', 'rest'].includes(String(s?.tipo || '').toLowerCase());

// planes: filas de `plans` ({ sesiones }). Cuenta sesiones marcadas que no son descanso.
function contarSesiones(planes) {
  let n = 0;
  for (const p of Array.isArray(planes) ? planes : []) {
    for (const s of Array.isArray(p?.sesiones) ? p.sesiones : []) {
      if (s?.completada && !esDescanso(s)) n++;
    }
  }
  return n;
}

const limpiar = (v, max) => String(v ?? '').replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);

// Devuelve { ok:true, texto, nombre } o { ok:false, error }.
function validar({ texto, nombre, consentimiento }) {
  if (consentimiento !== true) return { ok: false, error: 'Falta tu consentimiento para publicarlo' };
  const t = limpiar(texto, MAX_TEXTO + 1);
  if (t.length < MIN_TEXTO) return { ok: false, error: `Cuéntanos un poco más (mínimo ${MIN_TEXTO} caracteres)` };
  if (t.length > MAX_TEXTO) return { ok: false, error: `Máximo ${MAX_TEXTO} caracteres` };
  const n = limpiar(nombre, MAX_NOMBRE);
  return { ok: true, texto: t, nombre: n || null };
}

// Lo único que sale a la web pública: texto, nombre elegido y deporte. Nunca ids ni emails.
function publico(fila) {
  return { texto: fila.texto, nombre: fila.nombre_publico || 'Anónimo', deporte: fila.deporte || null };
}

module.exports = { MIN_SESIONES, MIN_TEXTO, MAX_TEXTO, MAX_NOMBRE, MAX_PUBLICOS, contarSesiones, validar, publico };
