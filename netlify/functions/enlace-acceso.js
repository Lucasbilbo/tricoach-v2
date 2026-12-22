// Entrar o crear cuenta con el email, sin contraseña (dic-2026). Hasta ahora solo se podía con Google, que además
// bloquea su login dentro del navegador de Instagram, el único canal social de la marca.
// Supabase genera un código de un solo uso y aquí se manda por Resend. El código y el enlace NUNCA vuelven en la
// respuesta: solo los ve quien tiene acceso a ese buzón. La respuesta es la misma exista o no la cuenta.
const https = require('https');
const { corsHeaders, isAllowedOrigin } = require('./lib/auth');
const { sendEmail } = require('./lib/email');
const { normalizarEmail } = require('./lib/suscripcion');

const ESPERA_MS = 60 * 1000;           // un envío por email y minuto
const VENTANA_IP_MS = 10 * 60 * 1000;  // y pocos por IP (en memoria: frena ráfagas, no es exacto entre instancias)
const MAX_POR_IP = 6;
const PARAMS = ['utm_source', 'utm_medium', 'utm_campaign', 'inv', 'semana'];
const porIp = new Map();

function authAdmin(method, path, body) {
  const hostname = new URL(process.env.SUPABASE_URL).hostname;
  const key = process.env.SUPABASE_SERVICE_KEY;
  const bodyStr = body ? JSON.stringify(body) : null;
  return new Promise((resolve) => {
    const headers = { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' };
    if (bodyStr) headers['Content-Length'] = Buffer.byteLength(bodyStr);
    const req = https.request({ hostname, path: `/auth/v1/admin/${path}`, method, headers }, (r) => {
      let d = '';
      r.on('data', c => d += c);
      r.on('end', () => {
        let data = null;
        try { data = JSON.parse(d); } catch { /* sin cuerpo JSON */ }
        resolve({ ok: r.statusCode >= 200 && r.statusCode < 300, status: r.statusCode, data });
      });
    });
    req.setTimeout(6000, () => { req.destroy(); resolve({ ok: false, status: 0, data: null }); });
    req.on('error', () => resolve({ ok: false, status: 0, data: null }));
    if (bodyStr) req.write(bodyStr);
    req.end();
  });
}

function demasiadosPorIp(ip, ahora) {
  if (!ip) return false;
  const usos = (porIp.get(ip) || []).filter(t => ahora - t < VENTANA_IP_MS);
  if (usos.length >= MAX_POR_IP) return true;
  if (porIp.size > 5000) porIp.clear();
  porIp.set(ip, [...usos, ahora]);
  return false;
}

// Conserva de dónde viene la persona (y su semana de muestra): el enlace suele abrirse en otro navegador.
function urlEntrada(base, params, hash) {
  const q = new URLSearchParams();
  for (const k of PARAMS) {
    const v = params && typeof params[k] === 'string' ? params[k] : '';
    if (/^[\w.-]{1,120}$/.test(v)) q.set(k, v);
  }
  const s = q.toString();
  return `${base}/app${s ? `?${s}` : ''}#acceso=${encodeURIComponent(hash)}`;
}

function html(codigo, url) {
  return `<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head>
<body style="background:#080808;color:#f5f0e8;font-family:'Helvetica Neue',Arial,sans-serif;margin:0;padding:0;">
<div style="max-width:520px;margin:0 auto;padding:32px 24px;">
<p style="font-size:36px;font-weight:900;margin:0 0 16px;text-align:center;">T<span style="color:#FF6B2B;">·</span></p>
<h1 style="font-size:22px;margin:0 0 12px;">Tu código para entrar</h1>
<p style="color:#d0cbc2;font-size:15px;line-height:1.6;">Escríbelo en la pantalla donde lo has pedido:</p>
<p style="font-size:34px;font-weight:700;letter-spacing:6px;text-align:center;margin:20px 0;color:#fff;">${codigo}</p>
<p style="color:#d0cbc2;font-size:15px;line-height:1.6;">O entra directamente desde aquí:</p>
<p style="text-align:center;margin:20px 0 28px;"><a href="${url.replace(/&/g, '&amp;')}" style="background:#FF6B2B;color:#fff;padding:13px 28px;border-radius:24px;font-weight:700;font-size:15px;text-decoration:none;display:inline-block;">Entrar en TriCoach AI</a></p>
<p style="color:#888;font-size:12px;line-height:1.5;">Sirve una sola vez y caduca pronto. Si no lo has pedido tú, ignora este mensaje: nadie puede entrar sin él.</p>
</div></body></html>`;
}

async function manejar(event, { admin = authAdmin, enviar = sendEmail, ahora = Date.now() } = {}) {
  const CORS = corsHeaders(event);
  const responder = (statusCode, body) => ({ statusCode, headers: CORS, body: JSON.stringify(body) });
  if (event.httpMethod === 'OPTIONS') return { statusCode: 200, headers: CORS, body: '' };
  if (event.httpMethod !== 'POST') return { statusCode: 405, headers: CORS, body: 'Method Not Allowed' };
  let p;
  try { p = JSON.parse(event.body || '{}') || {}; } catch { return responder(400, { error: 'JSON inválido' }); }

  if (p.website) return responder(200, { ok: true }); // campo trampa para bots
  const email = normalizarEmail(p.email);
  if (!email) return responder(400, { error: 'Revisa el email' });
  const ip = event.headers?.['x-nf-client-connection-ip'] || '';
  if (demasiadosPorIp(ip, ahora)) return responder(429, { error: 'Demasiados intentos. Espera unos minutos.' });

  // Si se acaba de mandar un código a este email, no se manda otro (el anterior sigue valiendo).
  const prev = await admin('GET', `users?filter=${encodeURIComponent(email)}&per_page=20`);
  const usuario = (prev.data?.users || []).find(u => String(u.email).toLowerCase() === email);
  const ultimo = Math.max(0, ...[usuario?.recovery_sent_at, usuario?.confirmation_sent_at].map(f => Date.parse(f || '') || 0));
  if (ahora - ultimo < ESPERA_MS) return responder(200, { ok: true });

  const r = await admin('POST', 'generate_link', { type: 'magiclink', email });
  if (!r.ok || !r.data?.hashed_token || !r.data?.email_otp) {
    console.error('[enlace-acceso] Supabase no generó el código — status:', r.status);
    return responder(500, { error: 'No se pudo enviar el código' });
  }
  const origen = event.headers?.origin || event.headers?.Origin || '';
  const base = isAllowedOrigin(origen) ? origen : 'https://getricoach.com';
  const envio = await enviar(email, `${r.data.email_otp} es tu código de TriCoach AI`, html(r.data.email_otp, urlEntrada(base, p.params, r.data.hashed_token)), { force: true });
  if (!(envio.status >= 200 && envio.status < 300)) {
    console.error('[enlace-acceso] Resend no aceptó el código — status:', envio.status);
    return responder(500, { error: 'No se pudo enviar el código' });
  }
  return responder(200, { ok: true });
}

exports.handler = (event) => manejar(event);
exports.manejar = manejar;
exports.urlEntrada = urlEntrada;
