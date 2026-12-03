// Referidos: accion 'enlace' (mi enlace y cuántas veces se ha usado) y 'canjear' (cuenta nueva
// que llegó con un enlace). El usuario sale siempre del token; los topes los aplica el servidor.
const { authenticate, corsHeaders } = require('./lib/auth');
const { supa } = require('./lib/supa');
const inv = require('./lib/invitacion');

async function enlace(userId, db) {
  const url = inv.urlInvitacion(userId);
  if (!url) return { status: 500, body: { error: 'Invitaciones no configuradas' } };
  const r = await db('GET', `invitaciones?invitador_id=eq.${userId}&select=premio_invitador&limit=1000`);
  if (!r.ok || !Array.isArray(r.data)) {
    console.error('[invitacion] no se pudo leer invitaciones — status:', r.status);
    return { status: 500, body: { error: 'No se pudo cargar' } };
  }
  return {
    status: 200,
    body: {
      url,
      invitados: r.data.length,
      premios: r.data.filter(f => f.premio_invitador).length,
      maxInvitados: inv.MAX_INVITADOS,
      maxPremios: inv.MAX_PREMIOS,
      dias: inv.DIAS_PREMIO,
    },
  };
}

async function canjear(userId, codigo, db) {
  const invitador = inv.leerCodigo(codigo);
  if (!invitador) return { status: 200, body: { resultado: 'invalida' } };
  const r = await db('POST', 'rpc/canjear_invitacion', {
    p_invitado: userId,
    p_invitador: invitador,
    p_dias: inv.DIAS_PREMIO,
    p_max_invitados: inv.MAX_INVITADOS,
    p_max_premios: inv.MAX_PREMIOS,
  }, { devolver: true });
  if (!r.ok || !inv.RESULTADOS.includes(r.data)) {
    console.error('[invitacion] fallo al canjear — status:', r.status);
    return { status: 500, body: { error: 'No se pudo canjear' } };
  }
  return { status: 200, body: { resultado: r.data, dias: inv.DIAS_PREMIO } };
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
  if (parsed.accion === 'enlace') r = await enlace(auth.userId, supa);
  else if (parsed.accion === 'canjear') r = await canjear(auth.userId, parsed.codigo, supa);
  else r = { status: 400, body: { error: 'Acción no válida' } };
  return { statusCode: r.status, headers: CORS, body: JSON.stringify(r.body) };
};

exports.enlace = enlace;
exports.canjear = canjear;
