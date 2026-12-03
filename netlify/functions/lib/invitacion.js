// Referidos (motor F): "invita a un compañero y los dos tenéis 30 días de Pro".
// El código del enlace es el userId del invitador más una firma HMAC de INTERNAL_API_SECRET:
// no se guarda en base de datos y nadie puede fabricar el de otra cuenta.
// Los topes viven aquí; el canje es atómico en la RPC canjear_invitacion (migración 016).
const crypto = require('crypto');

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CODIGO_REGEX = /^[0-9a-f]{48}$/;
const DIAS_PREMIO = 30;
const MAX_INVITADOS = 30; // canjes por enlace (el coste de IA de cada mes regalado es real)
const MAX_PREMIOS = 3;    // meses que puede ganar quien invita
const RESULTADOS = ['ok', 'propia', 'invalida', 'no_elegible', 'ya_canjeada', 'agotada'];

function firma(id) {
  const secret = process.env.INTERNAL_API_SECRET;
  if (!secret) return null;
  return crypto.createHmac('sha256', secret).update(`inv:${id}`).digest('hex').slice(0, 16);
}

function crearCodigo(userId) {
  if (!UUID_REGEX.test(userId || '')) return null;
  const id = userId.toLowerCase();
  const f = firma(id);
  return f ? id.replace(/-/g, '') + f : null;
}

// Devuelve el userId del invitador, o null si el código no es auténtico.
function leerCodigo(codigo) {
  if (typeof codigo !== 'string' || !CODIGO_REGEX.test(codigo)) return null;
  const h = codigo.slice(0, 32);
  const id = `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
  const esperado = crearCodigo(id);
  if (!esperado) return null;
  return crypto.timingSafeEqual(Buffer.from(codigo), Buffer.from(esperado)) ? id : null;
}

function urlInvitacion(userId) {
  const c = crearCodigo(userId);
  return c ? `https://getricoach.com/app?inv=${c}` : null;
}

module.exports = { crearCodigo, leerCodigo, urlInvitacion, DIAS_PREMIO, MAX_INVITADOS, MAX_PREMIOS, RESULTADOS };
