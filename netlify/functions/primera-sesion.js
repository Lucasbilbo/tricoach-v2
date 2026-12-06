// Email único "tu primera sesión te espera" [SCHEDULED: diario 08:47 UTC].
//
// Destinatarios: altas de hace 48-72 h (no se solapa con trial-dia3, que escribe a partir de las 72 h),
// con plan y SIN ninguna sesión marcada en ningún plan, sin baja, con email y que pasen cuentasActivas().
// Cada envío se reserva antes en campanas_email (clave primaria campaña+cuenta, migración 020) y se
// devuelve si Resend falla: no se repite nunca. Si no se puede leer algo, no se envía nada.
// Respeta EMAILS_ENABLED. Prueba sin enviar: POST con x-internal-secret y ?modo=recuento.
const { guardScheduled, isInternalCall } = require('./lib/auth');
const { sendEmail, emailsEnabled } = require('./lib/email');
const { supa } = require('./lib/supa');
const { cuentasActivas, tieneSesionHecha } = require('./lib/actividad');
const { CAMPANA_PRIMERA_SESION, ASUNTO_PRIMERA_SESION, buildPrimeraSesionHtml } = require('./lib/emails-activacion');

const HORA_MS = 60 * 60 * 1000;
const MAX_POR_EJECUCION = 50;
const PRESUPUESTO_MS = 22000;
const PAUSA_RESEND_MS = 600;
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Altas de hace 48-72 h, con onboarding hecho, sin baja. Pura — testeada.
function consultaPerfiles(ahora = Date.now()) {
  const desde = encodeURIComponent(new Date(ahora - 72 * HORA_MS).toISOString());
  const hasta = encodeURIComponent(new Date(ahora - 48 * HORA_MS).toISOString());
  return `profiles?deleted_at=is.null&emails_baja_at=is.null&email=not.is.null&deporte=not.is.null`
    + `&created_at=gt.${desde}&created_at=lt.${hasta}&select=id,email,nombre,created_at&limit=200`;
}

function consultaPlanes(ids) {
  const validos = ids.filter(id => UUID_REGEX.test(id));
  return `plans?user_id=in.(${validos.join(',')})&select=user_id,sesiones&limit=1000`;
}

function consultaEnviados(ids) {
  const validos = ids.filter(id => UUID_REGEX.test(id));
  return `campanas_email?campana=eq.${CAMPANA_PRIMERA_SESION}&user_id=in.(${validos.join(',')})&select=user_id`;
}

// Devuelve los destinatarios o { error }. Nada se envía si cualquier lectura falla.
async function destinatarios(db, ahora) {
  const res = await db('GET', consultaPerfiles(ahora));
  if (!res.ok || !Array.isArray(res.data)) return { error: true, status: res.status };
  const perfiles = res.data.filter(p => UUID_REGEX.test(p.id));
  if (perfiles.length === 0) return { candidatos: 0, lista: [] };
  const ids = perfiles.map(p => p.id);
  const [pl, previos] = await Promise.all([db('GET', consultaPlanes(ids)), db('GET', consultaEnviados(ids))]);
  if (!pl.ok || !Array.isArray(pl.data)) return { error: true, status: pl.status };
  if (!previos.ok || !Array.isArray(previos.data)) return { error: true, status: previos.status };
  const conPlan = new Set(), conSesion = new Set();
  for (const f of pl.data) {
    conPlan.add(f.user_id);
    if (tieneSesionHecha(f.sesiones)) conSesion.add(f.user_id);
  }
  const yaEnviados = new Set(previos.data.map(f => f.user_id));
  const actividad = await cuentasActivas(db, perfiles, { ahora });
  if (!actividad.ok) return { error: true, status: actividad.status };
  const lista = perfiles.filter(p => conPlan.has(p.id) && !conSesion.has(p.id) && !yaEnviados.has(p.id) && actividad.ids.has(p.id));
  return { candidatos: perfiles.length, lista };
}

async function procesar({ supa: db, enviar, ahora = Date.now(), esperar = ms => new Promise(r => setTimeout(r, ms)), reloj = Date.now, presupuestoMs = PRESUPUESTO_MS, soloContar = false }) {
  const inicio = reloj();
  const d = await destinatarios(db, ahora);
  if (d.error) return d;
  if (soloContar) return { altas_en_ventana: d.candidatos, pendientes_de_envio: d.lista.length, enviados: 0 };
  const lista = d.lista.slice(0, MAX_POR_EJECUCION);
  let enviados = 0, fallos = 0, pendientes = 0;
  for (let i = 0; i < lista.length; i++) {
    if (reloj() - inicio > presupuestoMs) { pendientes = lista.length - i; break; }
    const p = lista[i];
    const reserva = await db('POST', 'campanas_email', { campana: CAMPANA_PRIMERA_SESION, user_id: p.id });
    if (!reserva.ok) continue; // ya reservado por otra ejecución o la tabla falla: no se envía
    const envio = await enviar(p.email, ASUNTO_PRIMERA_SESION, buildPrimeraSesionHtml(p.nombre), { bajaUserId: p.id });
    if (envio.status >= 200 && envio.status < 300) {
      enviados++;
    } else {
      fallos++;
      console.error('[primera-sesion] fallo de envío — status:', envio.status);
      await db('DELETE', `campanas_email?campana=eq.${CAMPANA_PRIMERA_SESION}&user_id=eq.${p.id}`);
    }
    await esperar(PAUSA_RESEND_MS);
  }
  if (fallos > 0 || pendientes > 0) console.error(`[primera-sesion] candidatos=${lista.length} enviados=${enviados} fallos=${fallos} pendientes=${pendientes}`);
  return { altas_en_ventana: d.candidatos, candidatos: lista.length, enviados, fallos, pendientes };
}

exports.handler = async (event) => {
  const bloqueo = guardScheduled(event);
  if (bloqueo) return bloqueo;
  const recuento = isInternalCall(event) && (event.queryStringParameters || {}).modo === 'recuento';
  if (recuento) {
    const r = await procesar({ supa, enviar: null, soloContar: true });
    return { statusCode: r.error ? 500 : 200, body: JSON.stringify(r.error ? { error: 'Supabase' } : r) };
  }
  if (!emailsEnabled()) return { statusCode: 200, body: JSON.stringify({ pausado: true }) };
  const r = await procesar({ supa, enviar: sendEmail });
  if (r.error) {
    console.error('[primera-sesion] lectura incompleta — no se envía nada — status:', r.status);
    return { statusCode: 500, body: JSON.stringify({ error: 'Supabase' }) };
  }
  return { statusCode: 200, body: JSON.stringify(r) };
};

exports.consultaPerfiles = consultaPerfiles;
exports.consultaPlanes = consultaPlanes;
exports.procesar = procesar;
