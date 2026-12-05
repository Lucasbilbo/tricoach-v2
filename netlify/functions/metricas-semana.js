// Métricas semanales de Search Console y GA4 → Supabase [SCHEDULED: lunes 05:17 UTC].
//
// Guarda, para la semana lunes–domingo anterior, UNA fila por fuente en metricas_semana (migración 017):
//   search_console: totales, top consultas y top páginas, con clics, impresiones, CTR y posición.
//   ga4: sesiones por canal, páginas de entrada, recuentos de los eventos clave y usuarios por país.
// Solo agregados, nunca datos personales. Idempotente: volver a ejecutarla sustituye la fila de esa semana.
// Invocación manual (header x-internal-secret): ?modo=diagnostico comprueba el acceso a las dos APIs sin escribir.

const { guardScheduled, isInternalCall } = require('./lib/auth');
const { supa } = require('./lib/supa');
const google = require('./lib/google-api');

const EVENTOS_CLAVE = ['sign_up', 'onboarding_complete', 'first_plan_generated', 'coach_reply', 'session_completed',
  'first_session_completed', 'begin_checkout', 'upgrade_success', 'captura_leida', 'herramienta_usada', 'suscripcion_solicitada', 'invitacion_compartida', 'invitacion_canjeada'];

const DIA = 86400000;
const iso = d => new Date(d).toISOString().slice(0, 10);

// Semana lunes–domingo ANTERIOR a `ahora` (UTC). Pura — testeada.
function semanaAnterior(ahora = Date.now()) {
  const d = new Date(ahora);
  const diaSemana = d.getUTCDay() === 0 ? 7 : d.getUTCDay(); // lunes=1 … domingo=7
  const lunesActual = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - (diaSemana - 1) * DIA;
  return { semana: iso(lunesActual - 7 * DIA), inicio: iso(lunesActual - 7 * DIA), fin: iso(lunesActual - DIA) };
}

const redondear = (n, d = 1) => Math.round(n * 10 ** d) / 10 ** d;

function filasSc(res, clave) {
  return (res?.data?.rows || []).map(f => ({
    [clave]: f.keys[0], clics: f.clicks, impresiones: f.impressions, ctr: redondear(f.ctr * 100, 2), posicion: redondear(f.position, 1),
  }));
}

function resumirGa4(data, dim, metricas) {
  return (data?.rows || []).map(f => {
    const o = { [dim]: f.dimensionValues[0].value };
    metricas.forEach((m, i) => { o[m] = Number(f.metricValues[i].value); });
    return o;
  });
}

async function recopilarSearchConsole(fetchFn, token, { inicio, fin }) {
  const [total, consultas, paginas] = await Promise.all([
    google.consultaSearchConsole(fetchFn, token, { inicio, fin, dimensiones: ['date'], limite: 10 }),
    google.consultaSearchConsole(fetchFn, token, { inicio, fin, dimensiones: ['query'], limite: 25 }),
    google.consultaSearchConsole(fetchFn, token, { inicio, fin, dimensiones: ['page'], limite: 25 }),
  ]);
  const fallo = [total, consultas, paginas].find(r => !r.ok);
  if (fallo) return { ok: false, status: fallo.status, error: fallo.error };
  const dias = total.data?.rows || [];
  const clics = dias.reduce((s, f) => s + f.clicks, 0);
  const imp = dias.reduce((s, f) => s + f.impressions, 0);
  return { ok: true, datos: { inicio, fin, clics, impresiones: imp, ctr: imp ? redondear(clics / imp * 100, 2) : 0, consultas: filasSc(consultas, 'consulta'), paginas: filasSc(paginas, 'pagina') } };
}

async function recopilarGa4(fetchFn, token, { inicio, fin }) {
  const rango = [{ startDate: inicio, endDate: fin }];
  const [canales, entrada, eventos, paises] = await Promise.all([
    google.informeGa4(fetchFn, token, { dateRanges: rango, dimensions: [{ name: 'sessionDefaultChannelGroup' }], metrics: [{ name: 'sessions' }, { name: 'activeUsers' }], limit: 15 }),
    google.informeGa4(fetchFn, token, { dateRanges: rango, dimensions: [{ name: 'landingPage' }], metrics: [{ name: 'sessions' }, { name: 'activeUsers' }], orderBys: [{ metric: { metricName: 'sessions' }, desc: true }], limit: 25 }),
    google.informeGa4(fetchFn, token, { dateRanges: rango, dimensions: [{ name: 'eventName' }], metrics: [{ name: 'eventCount' }], dimensionFilter: { filter: { fieldName: 'eventName', inListFilter: { values: EVENTOS_CLAVE } } }, limit: 25 }),
    google.informeGa4(fetchFn, token, { dateRanges: rango, dimensions: [{ name: 'country' }], metrics: [{ name: 'activeUsers' }], orderBys: [{ metric: { metricName: 'activeUsers' }, desc: true }], limit: 10 }),
  ]);
  const fallo = [canales, entrada, eventos, paises].find(r => !r.ok);
  if (fallo) return { ok: false, status: fallo.status, error: fallo.error };
  return { ok: true, datos: {
    inicio, fin,
    canales: resumirGa4(canales.data, 'canal', ['sesiones', 'usuarios']),
    entrada: resumirGa4(entrada.data, 'pagina', ['sesiones', 'usuarios']),
    eventos: resumirGa4(eventos.data, 'evento', ['recuentos']),
    paises: resumirGa4(paises.data, 'pais', ['usuarios']),
  } };
}

// Sustituye la fila de (semana, fuente). Devuelve true si se guardó.
async function guardar(db, semana, fuente, datos) {
  const borrado = await db('DELETE', `metricas_semana?semana=eq.${semana}&fuente=eq.${fuente}`);
  if (!borrado.ok) return false;
  const r = await db('POST', 'metricas_semana', { semana, fuente, datos });
  return r.ok;
}

async function ejecutar({ fetchFn = fetch, db = supa, env = process.env, ahora = Date.now(), modo = 'auto' }) {
  const cuenta = google.leerCuenta(env);
  if (!cuenta) return { status: 200, cuerpo: { pausado: true, motivo: 'sin GOOGLE_SA_JSON válido' } };
  const t = await google.obtenerToken(fetchFn, cuenta, ahora);
  if (!t.ok) return { status: 502, cuerpo: { error: 'No se pudo autenticar con Google', status: t.status, detalle: t.error } };
  const rango = semanaAnterior(ahora);
  const [sc, ga] = await Promise.all([recopilarSearchConsole(fetchFn, t.token, rango), recopilarGa4(fetchFn, t.token, rango)]);
  const estado = { search_console: sc.ok ? 'ok' : `fallo ${sc.status}: ${sc.error || ''}`.trim(), ga4: ga.ok ? 'ok' : `fallo ${ga.status}: ${ga.error || ''}`.trim() };
  if (modo === 'diagnostico') return { status: 200, cuerpo: { semana: rango.semana, ...estado } };
  const guardado = {};
  if (sc.ok) guardado.search_console = await guardar(db, rango.semana, 'search_console', sc.datos);
  if (ga.ok) guardado.ga4 = await guardar(db, rango.semana, 'ga4', ga.datos);
  const hayFallo = !sc.ok || !ga.ok || Object.values(guardado).some(v => !v);
  if (hayFallo) console.error('[metricas-semana]', JSON.stringify({ estado, guardado }));
  return { status: hayFallo ? 502 : 200, cuerpo: { semana: rango.semana, ...estado, guardado } };
}

exports.handler = async (event) => {
  const bloqueo = guardScheduled(event);
  if (bloqueo) return bloqueo;
  const modo = isInternalCall(event) ? (event.queryStringParameters?.modo || 'auto') : 'auto';
  const r = await ejecutar({ modo });
  return { statusCode: r.status, body: JSON.stringify(r.cuerpo) };
};

exports.semanaAnterior = semanaAnterior;
exports.filasSc = filasSc;
exports.resumirGa4 = resumirGa4;
exports.ejecutar = ejecutar;
exports.EVENTOS_CLAVE = EVENTOS_CLAVE;
