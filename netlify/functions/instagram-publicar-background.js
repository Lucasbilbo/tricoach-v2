// Publica en Instagram el carrusel del día (función en segundo plano: procesar 7 imágenes tarda más de lo que
// aguanta una función programada). La lanza `instagram-publicar` (programada) con x-internal-secret.
// Misma lógica y mismos candados que antes (`ejecutar` de instagram-publicar). Avisa por email si falla.

const { isInternalCall } = require('./lib/auth');
const { sendAlertEmail } = require('./lib/email');
const ig = require('./instagram-publicar');

exports.handler = async (event) => {
  if (!isInternalCall(event)) return { statusCode: 401, body: JSON.stringify({ error: 'No autorizado' }) };
  const q = event.queryStringParameters || {};
  const r = await ig.ejecutar({ modo: q.modo || 'auto', id: q.id });
  if (r.status >= 500) {
    console.error('[instagram-publicar] fallo', JSON.stringify(r.cuerpo));
    await sendAlertEmail('⚠️ TriCoach: Instagram no ha podido publicar', `<p>La publicación programada de hoy ha fallado.</p><p><code>${JSON.stringify(r.cuerpo).replace(/</g, '&lt;')}</code></p><p>Revisa los logs de <code>instagram-publicar-background</code> en Netlify. Si es el token, genera uno nuevo (no caduca si es de usuario del sistema).</p>`);
  }
  return { statusCode: r.status, body: JSON.stringify(r.cuerpo) };
};
