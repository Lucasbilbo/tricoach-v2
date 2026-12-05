// Aviso a IndexNow (Bing, Yandex, Seznam, Naver) tras cada despliegue de producción.
// Netlify llama a una función con este nombre automáticamente cuando un deploy termina bien.
// Envía solo las URLs del sitemap con `lastmod` de los últimos 7 días (no reenvía lo que no ha cambiado).
// La clave es el fichero público static/<clave>.txt; no es un secreto.

const SITIO = 'https://getricoach.com';
const CLAVE = '3baca9a4aa25b023b4e6335c85899efd';
const DIAS = 7;

function urlsRecientes(xml, ahora = new Date()) {
  const limite = ahora.getTime() - DIAS * 86400000;
  const out = [];
  for (const m of String(xml).matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    const loc = /<loc>\s*([^<\s]+)\s*<\/loc>/.exec(m[1])?.[1];
    const mod = /<lastmod>\s*([^<\s]+)\s*<\/lastmod>/.exec(m[1])?.[1];
    if (!loc || !loc.startsWith(SITIO + '/') && loc !== SITIO + '/') continue;
    const t = Date.parse(mod || '');
    if (Number.isFinite(t) && t >= limite) out.push(loc);
  }
  return out;
}

exports.urlsRecientes = urlsRecientes;

exports.handler = async (event) => {
  try {
    let contexto = '';
    try { contexto = JSON.parse(event?.body || '{}')?.payload?.context || ''; } catch { /* sin payload */ }
    if (contexto && contexto !== 'production') return { statusCode: 200, body: 'no es producción' };

    const r = await fetch(`${SITIO}/sitemap.xml`);
    if (!r.ok) return { statusCode: 200, body: `sitemap ${r.status}` };
    const urls = urlsRecientes(await r.text());
    if (!urls.length) return { statusCode: 200, body: 'nada reciente' };

    const res = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ host: 'getricoach.com', key: CLAVE, keyLocation: `${SITIO}/${CLAVE}.txt`, urlList: urls }),
    });
    console.log(`indexnow: ${urls.length} URLs, respuesta ${res.status}`);
    return { statusCode: 200, body: `indexnow ${res.status} (${urls.length})` };
  } catch (e) {
    console.log('indexnow error', e.message);
    return { statusCode: 200, body: 'error' };
  }
};
