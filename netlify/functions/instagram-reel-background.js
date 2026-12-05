// Publica en Instagram el Reel del día (función en segundo plano: Instagram tarda en procesar el vídeo y una
// función normal se corta a los pocos segundos). La lanza `instagram-reel` (programada) con x-internal-secret.
//
// El Reel es el vídeo de un carrusel (static/ig-reel-<id>.mp4, lo genera scripts/instagram/generar-reels.py) y se
// publica el DÍA SIGUIENTE a la fecha de ese carrusel: mismo contenido, otro formato, más alcance fuera de los seguidores.
// Misma cuenta y mismo token que el carrusel; nunca se registra el token. Avisa por email si falla.
//   ?modo=diagnostico → solo comprueba cuenta y qué Reel toca hoy.   ?modo=simular → comprueba que el MP4 está publicado.

const { isInternalCall } = require('./lib/auth');
const { sendAlertEmail } = require('./lib/email');
const ig = require('./instagram-publicar');
const cola = require('../../scripts/instagram/carruseles.json');

const SITIO = 'https://getricoach.com';
const ESPERA_MS = 4000;
const INTENTOS_VIDEO = 40; // hasta ~2,5 min de procesado

function sumarDia(fecha, n = 1) {
  const d = new Date(`${fecha}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
function reelDeHoy(lista, hoy) { return lista.find(c => sumarDia(c.fecha, 1) === hoy) || null; }
const urlVideo = c => `${SITIO}/ig-reel-${c.id}.mp4`;

async function esperarVideo(fetchFn, host, id, token, esperar) {
  for (let i = 0; i < INTENTOS_VIDEO; i++) {
    const r = await ig.api(fetchFn, host, id, { params: { fields: 'status_code' }, token });
    const estado = r.data?.status_code;
    if (estado === 'FINISHED') return true;
    if (estado === 'ERROR' || estado === 'EXPIRED') return false;
    await esperar(ESPERA_MS);
  }
  return false;
}

async function ejecutar({ fetchFn = fetch, env = process.env, ahora = new Date(), modo = 'auto', id, lista = cola, esperar = ms => new Promise(r => setTimeout(r, ms)) }) {
  const token = env.INSTAGRAM_TOKEN;
  if (!token) return { status: 200, cuerpo: { pausado: true, motivo: 'sin INSTAGRAM_TOKEN' } };
  const hoy = ig.hoyMadrid(ahora);
  const carrusel = id ? lista.find(c => c.id === id) : reelDeHoy(lista, hoy);
  const cuenta = await ig.descubrirCuenta(fetchFn, token, env);
  if (!cuenta.userId) return { status: 502, cuerpo: { error: 'No se pudo identificar la cuenta de Instagram' } };
  if (modo === 'diagnostico') return { status: 200, cuerpo: { ok: true, usuario: cuenta.username || null, hoy, reel_hoy: reelDeHoy(lista, hoy)?.id || null } };
  if (!carrusel) return { status: 200, cuerpo: { nada_que_publicar: true, hoy } };
  try {
    const r = await fetchFn(urlVideo(carrusel), { method: 'HEAD' });
    if (!r.ok) return { status: 500, cuerpo: { error: 'Falta el vídeo publicado', video: `ig-reel-${carrusel.id}.mp4` } };
  } catch { return { status: 500, cuerpo: { error: 'No se pudo comprobar el vídeo' } }; }
  if (modo === 'simular') return { status: 200, cuerpo: { ok: true, simulacro: true, reel: carrusel.id } };
  const previos = await ig.api(fetchFn, cuenta.host, `${cuenta.userId}/media`, { params: { fields: 'timestamp', limit: '5' }, token });
  if (!previos.ok) return { status: 502, cuerpo: { error: 'No se pudo comprobar lo ya publicado', status: previos.status } };
  if (!id && ig.yaPublicadoHoy(previos.data?.data, hoy)) return { status: 200, cuerpo: { ya_publicado_hoy: true, hoy } };
  const cont = await ig.api(fetchFn, cuenta.host, `${cuenta.userId}/media`, {
    method: 'POST', token,
    params: { media_type: 'REELS', video_url: urlVideo(carrusel), caption: ig.textoPie(carrusel), share_to_feed: 'true' },
  });
  if (!cont.ok || !cont.data?.id) return { status: 502, cuerpo: { error: 'Fallo al crear el Reel', paso: 'contenedor', status: cont.status, detalle: cont.data?.error?.message } };
  if (!(await esperarVideo(fetchFn, cuenta.host, cont.data.id, token, esperar))) return { status: 502, cuerpo: { error: 'Instagram no pudo procesar el vídeo', paso: 'procesar-video' } };
  const pub = await ig.api(fetchFn, cuenta.host, `${cuenta.userId}/media_publish`, { method: 'POST', params: { creation_id: cont.data.id }, token });
  if (!pub.ok) return { status: 502, cuerpo: { error: 'Fallo al publicar el Reel', paso: 'publicar', status: pub.status, detalle: pub.data?.error?.message } };
  return { status: 200, cuerpo: { publicado: true, reel: carrusel.id } };
}

exports.handler = async (event) => {
  if (!isInternalCall(event)) return { statusCode: 401, body: JSON.stringify({ error: 'No autorizado' }) };
  const q = event.queryStringParameters || {};
  const r = await ejecutar({ modo: q.modo || 'auto', id: q.id });
  if (r.status >= 500) {
    console.error('[instagram-reel] fallo', JSON.stringify(r.cuerpo));
    await sendAlertEmail('⚠️ TriCoach: Instagram no ha podido publicar el Reel', `<p>La publicación del Reel de hoy ha fallado.</p><p><code>${JSON.stringify(r.cuerpo).replace(/</g, '&lt;')}</code></p><p>Revisa los logs de <code>instagram-reel-background</code> en Netlify.</p>`);
  }
  return { statusCode: r.status, body: JSON.stringify(r.cuerpo) };
};
exports.ejecutar = ejecutar;
exports.reelDeHoy = reelDeHoy;
exports.sumarDia = sumarDia;
