// Motivo de cancelación contado en la app, antes de ir al portal de Stripe. Opcional: la persona puede saltarlo.
// El usuario sale del token. Solo Pro de pago con cliente de Stripe (los demás no cancelan nada).
const { authenticate, corsHeaders } = require('./lib/auth');
const { supa } = require('./lib/supa');
const { sendAlertEmail } = require('./lib/email');
const m = require('./lib/motivos-baja');

async function guardar(userId, p, db, avisar) {
  const v = m.validar(p);
  if (!v.ok) return { status: 400, body: { error: v.error } };
  const r = await db('POST', 'motivos_baja', { user_id: userId, origen: 'app', motivo: v.motivo, comentario: v.comentario });
  if (!r.ok) { console.error('[motivo-baja] no se pudo guardar — status:', r.status); return { status: 500, body: { error: 'No se pudo guardar' } }; }
  await avisar('TriCoach: motivo de una cancelación', m.htmlAviso({ origen: 'app', motivo: v.motivo, comentario: v.comentario }));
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
  const r = await guardar(auth.userId, parsed, supa, sendAlertEmail);
  return { statusCode: r.status, headers: { ...CORS, 'Content-Type': 'application/json' }, body: JSON.stringify(r.body) };
};

exports.guardar = guardar;
