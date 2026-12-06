// Testimonios: acciones 'estado' (¿puede opinar? ¿ya lo hizo?), 'enviar' y 'retirar'.
// El usuario sale del token. Se guarda como 'pendiente': nada se publica sin aprobación manual.
const { authenticate, corsHeaders } = require('./lib/auth');
const { supa } = require('./lib/supa');
const t = require('./lib/testimonios');

async function sesionesMarcadas(userId, db) {
  const r = await db('GET', `plans?user_id=eq.${userId}&select=sesiones&order=semana.desc&limit=60`);
  if (!r.ok || !Array.isArray(r.data)) return null;
  return t.contarSesiones(r.data);
}

async function propio(userId, db) {
  const r = await db('GET', `testimonios?user_id=eq.${userId}&select=texto,nombre_publico,estado&limit=1`);
  if (!r.ok || !Array.isArray(r.data)) return undefined;
  return r.data[0] || null;
}

async function estado(userId, db) {
  const mio = await propio(userId, db);
  if (mio === undefined) return { status: 500, body: { error: 'No se pudo cargar' } };
  if (mio) return { status: 200, body: { enviado: true, estado: mio.estado, texto: mio.texto, nombre: mio.nombre_publico } };
  const n = await sesionesMarcadas(userId, db);
  if (n === null) return { status: 500, body: { error: 'No se pudo cargar' } };
  return { status: 200, body: { enviado: false, puede: n >= t.MIN_SESIONES, maxTexto: t.MAX_TEXTO, minTexto: t.MIN_TEXTO, maxNombre: t.MAX_NOMBRE } };
}

async function enviar(userId, p, db) {
  const v = t.validar(p);
  if (!v.ok) return { status: 400, body: { error: v.error } };
  const mio = await propio(userId, db);
  if (mio === undefined) return { status: 500, body: { error: 'No se pudo guardar' } };
  if (mio) return { status: 409, body: { error: 'Ya nos enviaste tu opinión' } };
  const n = await sesionesMarcadas(userId, db);
  if (n === null) return { status: 500, body: { error: 'No se pudo guardar' } };
  if (n < t.MIN_SESIONES) return { status: 403, body: { error: 'Aún no puedes opinar' } };
  const perfil = await db('GET', `profiles?id=eq.${userId}&select=deporte&limit=1`);
  const deporte = perfil.ok && perfil.data?.[0]?.deporte ? String(perfil.data[0].deporte).slice(0, 40) : null;
  const r = await db('POST', 'testimonios', {
    user_id: userId, texto: v.texto, nombre_publico: v.nombre, deporte, consentimiento_at: new Date().toISOString(),
  });
  if (!r.ok) { console.error('[testimonio] no se pudo guardar — status:', r.status); return { status: 500, body: { error: 'No se pudo guardar' } }; }
  return { status: 200, body: { ok: true } };
}

async function retirar(userId, db) {
  const r = await db('DELETE', `testimonios?user_id=eq.${userId}`);
  if (!r.ok) { console.error('[testimonio] no se pudo retirar — status:', r.status); return { status: 500, body: { error: 'No se pudo retirar' } }; }
  return { status: 200, body: { ok: true } };
}

exports.handler = async (event) => {
  const CORS = corsHeaders(event);
  if (event.httpMethod === 'OPTIONS') return { statusCode: 200, headers: CORS, body: '' };
  if (event.httpMethod !== 'POST') return { statusCode: 405, headers: CORS, body: 'Method Not Allowed' };
  let parsed;
  try { parsed = JSON.parse(event.body || '{}'); } catch { return { statusCode: 400, headers: CORS, body: JSON.stringify({ error: 'JSON inválido' }) }; }
  const auth = await authenticate(event, { cors: CORS, bodyUserId: parsed.userId });
  if (!auth.ok) return auth.response;

  let r;
  if (parsed.accion === 'estado') r = await estado(auth.userId, supa);
  else if (parsed.accion === 'enviar') r = await enviar(auth.userId, parsed, supa);
  else if (parsed.accion === 'retirar') r = await retirar(auth.userId, supa);
  else r = { status: 400, body: { error: 'Acción no válida' } };
  return { statusCode: r.status, headers: CORS, body: JSON.stringify(r.body) };
};

exports.estado = estado;
exports.enviar = enviar;
exports.retirar = retirar;
