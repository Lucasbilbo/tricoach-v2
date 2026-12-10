// Publicación de carruseles en Instagram [SCHEDULED: lunes, miércoles y viernes 17:07 UTC].
//
// Lee la cola de scripts/instagram/carruseles.json (cada carrusel tiene su `fecha`), y publica el del
// día de hoy (hora de Madrid) si todavía no se ha publicado nada hoy en la cuenta. Las imágenes
// (static/ig-<id>-<n>.jpg) las genera scripts/instagram/generar.py y se sirven desde getricoach.com.
// Necesita INSTAGRAM_TOKEN en Netlify (token de usuario del sistema, no caduca). Opcionales:
// INSTAGRAM_USER_ID y INSTAGRAM_HOST (si no están, se descubren y `modo=diagnostico` lo cuenta).
// Con la cola vacía para hoy no hace nada. Nunca registra el token.
//
// Invocación manual (header x-internal-secret):
//   ?modo=diagnostico → comprueba token, host y cuenta; no publica.
//   ?modo=simular     → comprueba que el carrusel de hoy (o ?id=<carrusel>) tiene todas sus imágenes; no publica.
//   ?modo=publicar&id=<carrusel> → publica ese carrusel aunque su fecha no sea hoy (si hoy no se ha publicado ya).

const { guardScheduled, isInternalCall } = require('./lib/auth');
const { sendAlertEmail } = require('./lib/email');
const cola = require('../../scripts/instagram/carruseles.json');

const SITIO = 'https://getricoach.com';
const VERSION = 'v21.0';
const HOSTS = ['https://graph.instagram.com', 'https://graph.facebook.com'];
const ESPERA_MS = 2500;
const INTENTOS_ESTADO = 8;

function hoyMadrid(ahora = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' }).format(ahora);
}

function carruselDeHoy(lista, hoy) {
  return lista.find(c => c.fecha === hoy) || null;
}

function urlsImagenes(c) {
  return c.slides.map((_, i) => `${SITIO}/ig-${c.id}-${i + 1}.jpg`);
}

function textoPie(c) {
  return `${c.caption}\n\n${c.hashtags}`;
}

// ¿Alguna de las últimas publicaciones es de este día (Madrid)?
function yaPublicadoHoy(medios, hoy) {
  return Array.isArray(medios) && medios.some(m => m && m.timestamp && hoyMadrid(new Date(m.timestamp)) === hoy);
}

async function api(fetchFn, host, ruta, { method = 'GET', params = {}, token }) {
  const url = new URL(`${host}/${VERSION}/${ruta}`);
  const cuerpo = new URLSearchParams({ ...params, access_token: token });
  let r;
  if (method === 'GET') { url.search = cuerpo.toString(); r = await fetchFn(url, { method }); }
  else r = await fetchFn(url, { method, body: cuerpo });
  let data = null;
  try { data = await r.json(); } catch { /* sin JSON */ }
  return { ok: r.ok, status: r.status, data };
}

// Encuentra host e id de la cuenta. Solo devuelve datos no sensibles.
// Dos tipos de token: de Instagram (graph.instagram.com, `me` es la cuenta) y de Facebook/usuario del
// sistema (graph.facebook.com, `me` es el usuario y la cuenta de Instagram cuelga de una página suya).
async function descubrirCuenta(fetchFn, token, env = process.env) {
  if (env.INSTAGRAM_USER_ID && env.INSTAGRAM_HOST) return { host: env.INSTAGRAM_HOST, userId: env.INSTAGRAM_USER_ID };
  const intentos = [];
  for (const host of env.INSTAGRAM_HOST ? [env.INSTAGRAM_HOST] : HOSTS) {
    const esFacebook = host.includes('graph.facebook.com');
    const r = await api(fetchFn, host, 'me', { params: { fields: esFacebook ? 'id,name' : 'user_id,username' }, token });
    intentos.push({ host, status: r.status, error: r.data?.error?.message?.slice(0, 160) });
    if (!r.ok) continue;
    if (!esFacebook) {
      const id = env.INSTAGRAM_USER_ID || r.data?.user_id || r.data?.id;
      if (id) return { host, userId: String(id), username: r.data.username };
      continue;
    }
    if (env.INSTAGRAM_USER_ID) return { host, userId: env.INSTAGRAM_USER_ID };
    const probar = async (ruta, fields) => {
      const r2 = await api(fetchFn, host, ruta, { params: { fields, limit: '50' }, token });
      intentos.push({ host, paso: ruta, status: r2.status, n: Array.isArray(r2.data?.data) ? r2.data.data.length : null, error: r2.data?.error?.message?.slice(0, 160) });
      return r2.ok && Array.isArray(r2.data?.data) ? r2.data.data : [];
    };
    const IG = 'id,username';
    const deCuenta = c => (c && c.id ? { host, userId: String(c.id), username: c.username } : null);
    // 1) Páginas del usuario con su cuenta de Instagram enlazada.
    const paginas = await probar('me/accounts', `instagram_business_account{${IG}},connected_instagram_account{${IG}}`);
    for (const pg of paginas) {
      const hallada = deCuenta(pg.instagram_business_account) || deCuenta(pg.connected_instagram_account);
      if (hallada) return hallada;
    }
    // 2) Cuentas de Instagram asignadas directamente (usuario del sistema de un Business Manager).
    for (const ruta of ['me/assigned_instagram_accounts', 'me/instagram_accounts']) {
      const hallada = deCuenta((await probar(ruta, IG))[0]);
      if (hallada) return hallada;
    }
    // 3) Business Managers a los que tiene acceso.
    for (const b of (await probar('me/businesses', 'id')).slice(0, 5)) {
      for (const ruta of ['owned_instagram_accounts', 'instagram_business_accounts']) {
        const hallada = deCuenta((await probar(`${b.id}/${ruta}`, IG))[0]);
        if (hallada) return hallada;
      }
    }
  }
  return { intentos };
}

async function esperarContenedor(fetchFn, host, id, token, esperar) {
  for (let i = 0; i < INTENTOS_ESTADO; i++) {
    const r = await api(fetchFn, host, id, { params: { fields: 'status_code' }, token });
    const estado = r.data?.status_code;
    if (estado === 'FINISHED') return true;
    if (estado === 'ERROR' || estado === 'EXPIRED') return false;
    await esperar(ESPERA_MS);
  }
  return false;
}

async function publicarCarrusel({ fetchFn, token, host, userId, carrusel, esperar }) {
  const hijos = [];
  for (const url of urlsImagenes(carrusel)) {
    const r = await api(fetchFn, host, `${userId}/media`, { method: 'POST', params: { image_url: url, is_carousel_item: 'true' }, token });
    if (!r.ok || !r.data?.id) return { ok: false, paso: 'imagen', status: r.status, error: r.data?.error?.message };
    hijos.push(r.data.id);
  }
  for (const id of hijos) {
    if (!(await esperarContenedor(fetchFn, host, id, token, esperar))) return { ok: false, paso: 'procesar-imagen' };
  }
  const padre = await api(fetchFn, host, `${userId}/media`, { method: 'POST', params: { media_type: 'CAROUSEL', children: hijos.join(','), caption: textoPie(carrusel) }, token });
  if (!padre.ok || !padre.data?.id) return { ok: false, paso: 'carrusel', status: padre.status, error: padre.data?.error?.message };
  if (!(await esperarContenedor(fetchFn, host, padre.data.id, token, esperar))) return { ok: false, paso: 'procesar-carrusel' };
  const pub = await api(fetchFn, host, `${userId}/media_publish`, { method: 'POST', params: { creation_id: padre.data.id }, token });
  if (!pub.ok) return { ok: false, paso: 'publicar', status: pub.status, error: pub.data?.error?.message };
  return { ok: true, id: pub.data?.id };
}

async function imagenesDisponibles(fetchFn, carrusel) {
  const faltan = [];
  for (const url of urlsImagenes(carrusel)) {
    try { const r = await fetchFn(url, { method: 'HEAD' }); if (!r.ok) faltan.push(url); } catch { faltan.push(url); }
  }
  return faltan;
}

async function ejecutar({ fetchFn = fetch, env = process.env, ahora = new Date(), modo = 'auto', id, lista = cola, esperar = ms => new Promise(r => setTimeout(r, ms)) }) {
  const token = env.INSTAGRAM_TOKEN;
  if (!token) return { status: 200, cuerpo: { pausado: true, motivo: 'sin INSTAGRAM_TOKEN' } };
  const hoy = hoyMadrid(ahora);
  const carrusel = id ? lista.find(c => c.id === id) : carruselDeHoy(lista, hoy);
  const cuenta = await descubrirCuenta(fetchFn, token, env);
  if (!cuenta.userId) {
    console.error('[instagram-publicar] no se pudo identificar la cuenta', JSON.stringify(cuenta.intentos));
    return { status: 502, cuerpo: { error: 'No se pudo identificar la cuenta de Instagram', intentos: cuenta.intentos } };
  }
  if (modo === 'diagnostico') return { status: 200, cuerpo: { ok: true, host: cuenta.host, usuario: cuenta.username || null, hoy, carrusel_hoy: carruselDeHoy(lista, hoy)?.id || null } };
  if (!carrusel) return { status: 200, cuerpo: { nada_que_publicar: true, hoy } };
  const faltan = await imagenesDisponibles(fetchFn, carrusel);
  if (faltan.length) return { status: 500, cuerpo: { error: 'Faltan imágenes publicadas', faltan: faltan.length } };
  if (modo === 'simular') return { status: 200, cuerpo: { ok: true, simulacro: true, carrusel: carrusel.id, imagenes: carrusel.slides.length } };
  const previos = await api(fetchFn, cuenta.host, `${cuenta.userId}/media`, { params: { fields: 'timestamp', limit: '5' }, token });
  if (!previos.ok) {
    console.error('[instagram-publicar] no se pudo comprobar lo ya publicado, status', previos.status, previos.data?.error?.message?.slice(0, 160) || '');
    return { status: 502, cuerpo: { error: 'No se pudo comprobar lo ya publicado', status: previos.status } };
  }
  if (yaPublicadoHoy(previos.data?.data, hoy)) return { status: 200, cuerpo: { ya_publicado_hoy: true, hoy } };
  const r = await publicarCarrusel({ fetchFn, token, host: cuenta.host, userId: cuenta.userId, carrusel, esperar });
  if (!r.ok) {
    console.error('[instagram-publicar] fallo en el paso', r.paso, 'status', r.status, r.error || '');
    return { status: 502, cuerpo: { error: 'Fallo al publicar', paso: r.paso } };
  }
  return { status: 200, cuerpo: { publicado: true, carrusel: carrusel.id } };
}

exports.handler = async (event) => {
  const bloqueo = guardScheduled(event);
  if (bloqueo) return bloqueo;
  const q = event.queryStringParameters || {};
  const manual = isInternalCall(event);
  const r = await ejecutar({ modo: manual ? (q.modo || 'auto') : 'auto', id: manual ? q.id : undefined });
  if (!manual && r.status >= 500) {
    // Un fallo el día de publicación se avisa en el momento (no esperar al vigilante del día siguiente).
    await sendAlertEmail('⚠️ TriCoach: Instagram no ha podido publicar', `<p>La publicación programada de hoy ha fallado.</p><p><code>${JSON.stringify(r.cuerpo).replace(/</g, '&lt;')}</code></p><p>Revisa los logs de <code>instagram-publicar</code> en Netlify. Si es el token, genera uno nuevo (no caduca si es de usuario del sistema).</p>`);
  }
  return { statusCode: r.status, body: JSON.stringify(r.cuerpo) };
};

exports.hoyMadrid = hoyMadrid;
exports.carruselDeHoy = carruselDeHoy;
exports.urlsImagenes = urlsImagenes;
exports.textoPie = textoPie;
exports.yaPublicadoHoy = yaPublicadoHoy;
exports.descubrirCuenta = descubrirCuenta;
exports.ejecutar = ejecutar;
exports.api = api;
exports.esperarContenedor = esperarContenedor;
