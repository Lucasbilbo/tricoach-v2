// Vigilante de las automatizaciones [SCHEDULED: diario 07:43 UTC].
//
// Por qué: si Instagram, Stripe o las métricas semanales dejan de funcionar nadie lo ve hasta que se mira a mano.
// Esta función comprueba que cada pieza ha hecho su trabajo y manda UN email a ALERT_EMAIL (sendAlertEmail, no depende
// de EMAILS_ENABLED) con lo que falle. Si todo va bien no manda nada. Solo lee agregados; no toca datos.
//
// Comprobaciones:
//   - stripe-diario: la fila más reciente de metricas_stripe no tiene más de 2 días.
//   - metricas-semana: pasado el lunes, existen las filas de la semana anterior (search_console y ga4).
//   - Instagram: hay token si hay un carrusel para hoy, y la cola no se queda vacía en los próximos 4 días.
// Invocación manual (header x-internal-secret): devuelve el resultado sin enviar email con ?simular=1.

const { guardScheduled, isInternalCall } = require('./lib/auth');
const { supa } = require('./lib/supa');
const { sendAlertEmail } = require('./lib/email');
const { semanaAnterior } = require('./metricas-semana');
const cola = require('../../scripts/instagram/carruseles.json');

const DIA = 86400000;
const iso = d => new Date(d).toISOString().slice(0, 10);
const diasEntre = (a, b) => Math.round((Date.parse(a + 'T00:00:00Z') - Date.parse(b + 'T00:00:00Z')) / DIA);

// Pura y testeada: recibe los hechos y devuelve la lista de problemas (vacía = todo bien).
function evaluar({ ahora = Date.now(), stripeUltimoDia, semanasMetricas = [], lista = cola, hayToken = true, hoyMadridStr }) {
  const problemas = [];
  const hoy = iso(ahora);

  if (stripeUltimoDia === undefined) problemas.push('Stripe: no se ha podido leer metricas_stripe.');
  else if (!stripeUltimoDia) problemas.push('Stripe: metricas_stripe está vacía.');
  else if (diasEntre(hoy, stripeUltimoDia) > 2) problemas.push(`Stripe: la última fila de metricas_stripe es del ${stripeUltimoDia} (la función stripe-diario no está escribiendo).`);

  const dow = new Date(ahora).getUTCDay(); // 1 = lunes
  if (dow !== 1) {
    const { semana } = semanaAnterior(ahora);
    for (const fuente of ['search_console', 'ga4']) {
      if (!semanasMetricas.some(f => f.fuente === fuente && f.semana >= semana)) {
        problemas.push(`Métricas semanales: falta la fila de ${fuente} de la semana del ${semana} (metricas-semana no ha escrito o falla el acceso de Google).`);
      }
    }
  }

  const hoyM = hoyMadridStr || hoy;
  const proximos = (lista || []).filter(c => c.fecha >= hoyM && diasEntre(c.fecha, hoyM) <= 4);
  if (!proximos.length) problemas.push('Instagram: no hay ningún carrusel en la cola para los próximos 4 días (la tarea programada de Claude debe preparar la semana).');
  if (!hayToken && (lista || []).some(c => c.fecha >= hoyM)) problemas.push('Instagram: hay carruseles en cola pero falta INSTAGRAM_TOKEN en Netlify.');
  return problemas;
}

async function leerHechos(ahora = Date.now()) {
  const s = await supa('GET', 'metricas_stripe?select=dia&order=dia.desc&limit=1');
  const stripeUltimoDia = s.ok ? (s.data?.[0]?.dia || null) : undefined;
  const desde = iso(ahora - 21 * DIA);
  const m = await supa('GET', `metricas_semana?select=semana,fuente&semana=gte.${desde}`);
  return { stripeUltimoDia, semanasMetricas: m.ok ? (m.data || []) : [], metricasLegibles: m.ok };
}

exports.evaluar = evaluar;
exports.handler = async (event) => {
  const bloqueo = guardScheduled(event);
  if (bloqueo) return bloqueo;
  const q = event.queryStringParameters || {};
  const manual = isInternalCall(event);
  const ahora = Date.now();
  const hechos = await leerHechos(ahora);
  const hoyMadridStr = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' }).format(ahora);
  const problemas = evaluar({ ahora, ...hechos, hayToken: Boolean(process.env.INSTAGRAM_TOKEN), hoyMadridStr });
  if (!hechos.metricasLegibles) problemas.push('Métricas semanales: no se ha podido leer metricas_semana.');
  if (problemas.length && !(manual && q.simular)) {
    console.error('[vigilante]', JSON.stringify(problemas));
    await sendAlertEmail(
      '⚠️ TriCoach: una automatización no está funcionando',
      `<p>El vigilante diario ha detectado esto:</p><ul>${problemas.map(p => `<li>${p.replace(/</g, '&lt;')}</li>`).join('')}</ul><p>Revisa los logs de la función en Netlify. Si es el acceso de Google o Instagram, el token o la clave pueden haber caducado.</p>`
    );
  }
  return { statusCode: 200, body: JSON.stringify({ ok: problemas.length === 0, problemas }) };
};
