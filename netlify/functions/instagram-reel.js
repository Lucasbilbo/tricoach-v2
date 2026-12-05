// Lanzador programado del Reel del día [SCHEDULED: martes, jueves y sábado 17:07 UTC].
// Una función programada se corta a los ~30 s y Instagram tarda más en procesar un vídeo, así que esta solo
// avisa a `instagram-reel-background` (que dispone de varios minutos). No publica nada por sí misma.

const { guardScheduled } = require('./lib/auth');
const cola = require('../../scripts/instagram/carruseles.json');
const { reelDeHoy } = require('./instagram-reel-background');
const { hoyMadrid } = require('./instagram-publicar');

exports.handler = async (event) => {
  const bloqueo = guardScheduled(event);
  if (bloqueo) return bloqueo;
  const secreto = process.env.INTERNAL_API_SECRET;
  if (!secreto) return { statusCode: 200, body: JSON.stringify({ pausado: true, motivo: 'sin INTERNAL_API_SECRET' }) };
  const hoy = hoyMadrid();
  if (!reelDeHoy(cola, hoy)) return { statusCode: 200, body: JSON.stringify({ nada_que_publicar: true, hoy }) };
  const base = process.env.URL || 'https://getricoach.com';
  try {
    const r = await fetch(`${base}/.netlify/functions/instagram-reel-background`, { method: 'POST', headers: { 'x-internal-secret': secreto } });
    return { statusCode: 200, body: JSON.stringify({ lanzado: true, status: r.status }) };
  } catch (e) {
    console.error('[instagram-reel] no se pudo lanzar el segundo plano:', e.message);
    return { statusCode: 502, body: JSON.stringify({ error: 'No se pudo lanzar el Reel' }) };
  }
};
