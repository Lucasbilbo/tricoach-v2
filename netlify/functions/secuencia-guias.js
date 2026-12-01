// Secuencia de 4 emails a quien confirmó su email en una guía [SCHEDULED: diario 10:07 UTC].
// Lista: suscriptores_plan (migración 015). Solo estado 'confirmado'; quien se da de baja sale al instante.
// Cada email se "reserva" antes de enviar (PATCH condicionado a secuencia_n) para no duplicar
// si dos ejecuciones se solapan; si el envío falla, se devuelve la reserva. Con EMAILS_ENABLED=false no hace nada.
// No registra emails.
const { guardScheduled } = require('./lib/auth');
const { sendEmail, emailsEnabled } = require('./lib/email');
const { supa } = require('./lib/supa');
const { urlAccion, UUID_REGEX } = require('./lib/suscripcion');
const { DIAS, buildEmailSecuencia } = require('./lib/emails-secuencia');

const DIA_MS = 24 * 60 * 60 * 1000;
const MAX_POR_EJECUCION = 50;
const PRESUPUESTO_MS = 22000;
const PAUSA_RESEND_MS = 600;

function consultaCandidatos() {
  return `suscriptores_plan?estado=eq.confirmado&secuencia_n=lt.${DIAS.length}&confirmado_at=not.is.null`
    + `&select=id,email,secuencia_n,confirmado_at,secuencia_ultimo_at&order=confirmado_at.asc&limit=200`;
}

// ¿Toca el siguiente email? Día de la secuencia contado desde la confirmación, y nunca dos el mismo día.
function toca(f, ahora) {
  const n = Number(f.secuencia_n) || 0;
  if (n >= DIAS.length || !f.confirmado_at) return false;
  if (ahora - new Date(f.confirmado_at).getTime() < DIAS[n] * DIA_MS) return false;
  if (f.secuencia_ultimo_at && ahora - new Date(f.secuencia_ultimo_at).getTime() < DIA_MS) return false;
  return true;
}

async function procesar({ supa: db, enviar, ahora = Date.now(), esperar = ms => new Promise(r => setTimeout(r, ms)), reloj = Date.now, presupuestoMs = PRESUPUESTO_MS }) {
  const inicio = reloj();
  const res = await db('GET', consultaCandidatos());
  if (!res.ok || !Array.isArray(res.data)) return { error: true, status: res.status };
  const debidos = res.data.filter(f => UUID_REGEX.test(f.id) && toca(f, ahora)).slice(0, MAX_POR_EJECUCION);
  let enviados = 0, fallos = 0, pendientes = 0;
  for (let i = 0; i < debidos.length; i++) {
    if (reloj() - inicio > presupuestoMs) { pendientes = debidos.length - i; break; }
    const f = debidos[i];
    const n = Number(f.secuencia_n) || 0;
    const baja = urlAccion('baja', f.id);
    const mail = buildEmailSecuencia(n);
    if (!baja || !mail) { fallos++; continue; } // sin enlace de baja firmado no se escribe a nadie
    const marca = new Date(ahora).toISOString();
    const reserva = await db('PATCH', `suscriptores_plan?id=eq.${f.id}&estado=eq.confirmado&secuencia_n=eq.${n}`, { secuencia_n: n + 1, secuencia_ultimo_at: marca }, { devolver: true });
    if (!reserva.ok || !Array.isArray(reserva.data) || reserva.data.length === 0) continue; // otra ejecución o baja entre medias
    const envio = await enviar(f.email, mail.asunto, mail.html, { bajaUrl: baja });
    if (envio.status >= 200 && envio.status < 300) {
      enviados++;
    } else {
      fallos++;
      console.error('[secuencia-guias] fallo de envío — status:', envio.status);
      await db('PATCH', `suscriptores_plan?id=eq.${f.id}&secuencia_n=eq.${n + 1}`, { secuencia_n: n, secuencia_ultimo_at: f.secuencia_ultimo_at || null });
    }
    await esperar(PAUSA_RESEND_MS);
  }
  if (fallos > 0 || pendientes > 0) console.error(`[secuencia-guias] debidos=${debidos.length} enviados=${enviados} fallos=${fallos} pendientes=${pendientes}`);
  return { confirmados: res.data.length, debidos: debidos.length, enviados, fallos, pendientes };
}

exports.handler = async (event) => {
  const bloqueo = guardScheduled(event);
  if (bloqueo) return bloqueo;
  if (!emailsEnabled()) return { statusCode: 200, body: JSON.stringify({ pausado: true }) };
  const r = await procesar({ supa, enviar: sendEmail });
  if (r.error) {
    console.error('[secuencia-guias] no se pudo leer la lista — status:', r.status);
    return { statusCode: 500, body: JSON.stringify({ error: 'Supabase' }) };
  }
  return { statusCode: 200, body: JSON.stringify(r) };
};

exports.consultaCandidatos = consultaCandidatos;
exports.toca = toca;
exports.procesar = procesar;
