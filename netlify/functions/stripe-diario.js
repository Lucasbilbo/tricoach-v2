// Agregados diarios de Stripe → Supabase [SCHEDULED: todos los días 06:37 UTC].
//
// Guarda en metricas_stripe (migración 018) UNA fila por día (el día anterior, UTC) con:
//   cobros del día (n, bruto, reembolsado, neto) y el estado de las suscripciones en ese momento
//   (por estado, activas, MRR estimado, altas y bajas del día). Importes en céntimos, divisa de Stripe.
// Solo lectura en Stripe y solo agregados: ningún id ni dato de cliente sale de esta función.
// Invocación manual (header x-internal-secret): ?modo=diagnostico no escribe en Supabase.

const { guardScheduled, isInternalCall } = require('./lib/auth');
const { supa } = require('./lib/supa');

const DIA_S = 86400;
const MAX_PAGINAS = 5; // 500 elementos por consulta: de sobra para este volumen; si se alcanza queda marcado

// Día anterior completo en UTC como [desde, hasta) en segundos Unix. Pura — testeada.
function ventanaAyer(ahoraMs = Date.now()) {
  const hoy = Math.floor(ahoraMs / 1000 / DIA_S) * DIA_S;
  return { dia: new Date((hoy - DIA_S) * 1000).toISOString().slice(0, 10), desde: hoy - DIA_S, hasta: hoy };
}

// Importe mensual (céntimos) de una suscripción: precio × cantidad normalizado a mes, con descuento %.
function mrrDeSuscripcion(sub) {
  let total = 0;
  for (const it of sub?.items?.data || []) {
    const p = it.price || {};
    const unidad = p.unit_amount || 0;
    const n = p.recurring?.interval_count || 1;
    const meses = { day: 1 / 30, week: 12 / 52, month: 1, year: 12 }[p.recurring?.interval] ?? 1;
    total += (unidad * (it.quantity || 1)) / (n * meses);
  }
  const pct = sub?.discount?.coupon?.percent_off;
  if (pct) total *= 1 - pct / 100;
  const fijo = sub?.discount?.coupon?.amount_off; // descuento fijo (aproximado, solo si dura para siempre)
  if (fijo && sub?.discount?.coupon?.duration === 'forever') total = Math.max(0, total - fijo);
  return Math.round(total);
}

// Pura — testeada. cobros: charges del día; subs: todas las suscripciones.
function resumir({ cobros, subs, desde, hasta, truncado = false }) {
  const pagados = cobros.filter(c => c.paid && !c.failure_code);
  const bruto = pagados.reduce((s, c) => s + (c.amount_captured ?? c.amount ?? 0), 0);
  const reembolsado = pagados.reduce((s, c) => s + (c.amount_refunded || 0), 0);
  const porEstado = {};
  for (const s of subs) porEstado[s.status] = (porEstado[s.status] || 0) + 1;
  const vivas = subs.filter(s => ['active', 'trialing', 'past_due'].includes(s.status));
  const conCobro = subs.filter(s => s.status === 'active' && s.livemode !== false); // el MRR no cuenta las de modo prueba
  const enRango = t => typeof t === 'number' && t >= desde && t < hasta;
  return {
    cobros: { n: pagados.length, bruto, reembolsado, neto: bruto - reembolsado, divisa: pagados[0]?.currency || 'eur' },
    suscripciones: {
      por_estado: porEstado,
      vivas: vivas.length,
      mrr: conCobro.reduce((s, x) => s + mrrDeSuscripcion(x), 0),
      con_descuento: vivas.filter(s => s.discount).length,
      en_modo_real: vivas.filter(s => s.livemode === true).length, // las de modo prueba (livemode=false) no son ingresos
      altas_dia: subs.filter(s => enRango(s.created)).length,
      bajas_dia: subs.filter(s => enRango(s.canceled_at)).length,
    },
    truncado,
  };
}

async function listar(fetchFn, clave, ruta, params) {
  const filas = [];
  let despues = null;
  for (let i = 0; i < MAX_PAGINAS; i++) {
    const q = new URLSearchParams({ limit: '100', ...params });
    if (despues) q.set('starting_after', despues);
    const r = await fetchFn(`https://api.stripe.com/v1/${ruta}?${q}`, { headers: { Authorization: `Bearer ${clave}` } });
    const d = await r.json().catch(() => null);
    if (!r.ok || !Array.isArray(d?.data)) return { ok: false, status: r.status };
    filas.push(...d.data);
    if (!d.has_more) return { ok: true, filas, truncado: false };
    despues = d.data[d.data.length - 1].id;
  }
  return { ok: true, filas, truncado: true };
}

async function ejecutar({ fetchFn = fetch, db = supa, env = process.env, ahora = Date.now(), modo = 'auto' }) {
  const clave = env.STRIPE_SECRET_KEY;
  if (!clave) return { status: 200, cuerpo: { pausado: true, motivo: 'sin STRIPE_SECRET_KEY' } };
  const { dia, desde, hasta } = ventanaAyer(ahora);
  const [cobros, subs] = await Promise.all([
    listar(fetchFn, clave, 'charges', { 'created[gte]': String(desde), 'created[lt]': String(hasta) }),
    listar(fetchFn, clave, 'subscriptions', { status: 'all' }),
  ]);
  if (!cobros.ok || !subs.ok) {
    console.error('[stripe-diario] fallo al leer Stripe — cobros:', cobros.status, 'suscripciones:', subs.status);
    return { status: 502, cuerpo: { error: 'No se pudo leer Stripe', cobros: cobros.status ?? 'ok', suscripciones: subs.status ?? 'ok' } };
  }
  const datos = resumir({ cobros: cobros.filas, subs: subs.filas, desde, hasta, truncado: cobros.truncado || subs.truncado });
  if (modo === 'diagnostico') return { status: 200, cuerpo: { dia, ...datos } };
  const borrado = await db('DELETE', `metricas_stripe?dia=eq.${dia}`);
  const guardado = borrado.ok && (await db('POST', 'metricas_stripe', { dia, datos })).ok;
  if (!guardado) { console.error('[stripe-diario] no se pudo guardar el día', dia); return { status: 502, cuerpo: { error: 'No se pudo guardar' } }; }
  return { status: 200, cuerpo: { dia, guardado: true } };
}

exports.handler = async (event) => {
  const bloqueo = guardScheduled(event);
  if (bloqueo) return bloqueo;
  const modo = isInternalCall(event) ? (event.queryStringParameters?.modo || 'auto') : 'auto';
  const r = await ejecutar({ modo });
  return { statusCode: r.status, body: JSON.stringify(r.cuerpo) };
};

exports.ventanaAyer = ventanaAyer;
exports.mrrDeSuscripcion = mrrDeSuscripcion;
exports.resumir = resumir;
exports.ejecutar = ejecutar;
