// Público (landing): solo los testimonios APROBADOS a mano. Sin ids ni emails. Si no hay ninguno, lista vacía
// y la landing no enseña la sección.
const { corsHeaders } = require('./lib/auth');
const { supa } = require('./lib/supa');
const t = require('./lib/testimonios');

exports.handler = async (event, _ctx, db = supa) => {
  const CORS = { ...corsHeaders(event, 'GET, OPTIONS'), 'Cache-Control': 'public, max-age=300' };
  if (event.httpMethod === 'OPTIONS') return { statusCode: 200, headers: CORS, body: '' };
  if (event.httpMethod !== 'GET') return { statusCode: 405, headers: CORS, body: 'Method Not Allowed' };
  const r = await db('GET', `testimonios?estado=eq.aprobado&select=texto,nombre_publico,deporte&order=aprobado_at.desc&limit=${t.MAX_PUBLICOS}`);
  const lista = r.ok && Array.isArray(r.data) ? r.data.map(t.publico) : [];
  return { statusCode: 200, headers: CORS, body: JSON.stringify({ testimonios: lista }) };
};
