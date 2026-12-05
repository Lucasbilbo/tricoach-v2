// Cliente mínimo de Google (CommonJS, sin dependencias) para Search Console y GA4 con la cuenta de servicio.
// GOOGLE_SA_JSON = {"client_email": "...", "private_key": "..."} (solo esos dos campos, para caber en los 4 KB
// de variables de Lambda). Solo lectura. Nunca registra la clave ni devuelve el token.

const crypto = require('crypto');

const SCOPES = [
  'https://www.googleapis.com/auth/webmasters.readonly',
  'https://www.googleapis.com/auth/analytics.readonly',
];
const SITIO_SC = 'https://getricoach.com/';
const PROPIEDAD_GA4 = '528477636';

function b64url(x) {
  return Buffer.from(x).toString('base64url');
}

function leerCuenta(env = process.env) {
  try {
    const c = JSON.parse(env.GOOGLE_SA_JSON || '');
    if (c.client_email && c.private_key) return { email: c.client_email, clave: c.private_key };
  } catch { /* JSON inválido */ }
  return null;
}

// JWT firmado (RS256) para el flujo de cuenta de servicio. Pura salvo por `ahora`.
function crearAsercion(cuenta, ahora = Date.now()) {
  const iat = Math.floor(ahora / 1000);
  const cabecera = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const cuerpo = b64url(JSON.stringify({ iss: cuenta.email, scope: SCOPES.join(' '), aud: 'https://oauth2.googleapis.com/token', iat, exp: iat + 3000 }));
  const firma = crypto.sign('RSA-SHA256', Buffer.from(`${cabecera}.${cuerpo}`), cuenta.clave).toString('base64url');
  return `${cabecera}.${cuerpo}.${firma}`;
}

async function obtenerToken(fetchFn, cuenta, ahora = Date.now()) {
  const r = await fetchFn('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: crearAsercion(cuenta, ahora) }),
  });
  const d = await r.json().catch(() => null);
  if (!r.ok || !d?.access_token) return { ok: false, status: r.status, error: d?.error_description || d?.error };
  return { ok: true, token: d.access_token };
}

async function post(fetchFn, url, token, cuerpo) {
  const r = await fetchFn(url, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) });
  const data = await r.json().catch(() => null);
  return { ok: r.ok, status: r.status, data, error: data?.error?.message };
}

function consultaSearchConsole(fetchFn, token, { inicio, fin, dimensiones, limite = 25 }) {
  const url = `https://searchconsole.googleapis.com/webmasters/v3/sites/${encodeURIComponent(SITIO_SC)}/searchAnalytics/query`;
  return post(fetchFn, url, token, { startDate: inicio, endDate: fin, dimensions: dimensiones, rowLimit: limite });
}

function informeGa4(fetchFn, token, cuerpo) {
  return post(fetchFn, `https://analyticsdata.googleapis.com/v1beta/properties/${PROPIEDAD_GA4}:runReport`, token, cuerpo);
}

module.exports = { SCOPES, SITIO_SC, PROPIEDAD_GA4, leerCuenta, crearAsercion, obtenerToken, consultaSearchConsole, informeGa4 };
