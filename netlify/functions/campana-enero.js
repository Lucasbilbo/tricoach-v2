// Campaña de email de enero 2027: oferta del plan anual a cuentas Free ACTIVAS. [SIN SCHEDULE: APAGADA]
//
// Triple candado, para que no salga nada por accidente:
//   1. No tiene `schedule` en netlify.toml (hay que añadirlo a propósito).
//   2. Exige CAMPANA_ENERO_ENABLED=true además de EMAILS_ENABLED=true y guardScheduled.
//   3. Solo envía dentro de la ventana VENTANA (fechas en Madrid).
// Destinatarios: plan no Pro, prueba ya terminada, sin baja, y que pasen cuentasActivas() (lib/actividad.js).
// Si no se puede leer la actividad o la tabla de envíos, no se envía nada. Cada envío se reserva antes en
// campanas_email (clave primaria campaña+cuenta, migración 020) y se devuelve si Resend falla.
// No se escribe a la lista de suscriptores de las guías: aceptó "contenido de entrenamiento", no ofertas (decidido por Lucas el 6-dic-2026: oferta solo del plan anual, sin cupón, y lista de guías fuera).
// Prueba sin enviar: POST con x-internal-secret y ?modo=recuento → solo devuelve agregados.
const { guardScheduled, isInternalCall } = require('./lib/auth');
const { sendEmail, emailsEnabled } = require('./lib/email');
const { supa } = require('./lib/supa');
const { cuentasActivas } = require('./lib/actividad');
const { CAMPANA_ENERO, ASUNTO_ENERO, buildOfertaAnualEneroHtml } = require('./lib/emails-campana');

const VENTANA = { desde: '2027-01-11', hasta: '2027-01-25' }; // inclusive, día en Madrid
const MAX_POR_EJECUCION = 50;
const PRESUPUESTO_MS = 22000;
const PAUSA_RESEND_MS = 600;
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function campanaActiva(env = process.env) { return env.CAMPANA_ENERO_ENABLED === 'true'; }

function hoyMadrid(ahora = Date.now()) {
  return new Date(ahora).toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' });
}

function enVentana(ahora = Date.now()) {
  const h = hoyMadrid(ahora);
  return h >= VENTANA.desde && h <= VENTANA.hasta;
}

// Cuentas no Pro cuya prueba ya acabó (o nunca la tuvieron), sin baja y con email. Pura — testeada.
function consultaPerfiles(ahora = Date.now()) {
  const ahoraIso = encodeURIComponent(new Date(ahora).toISOString());
  return `profiles?plan=neq.pro&deleted_at=is.null&emails_baja_at=is.null&email=not.is.null`
    + `&or=(trial_ends_at.is.null,trial_ends_at.lt.${ahoraIso})&select=id,email,nombre,created_at&limit=500`;
}

function consultaEnviados() {
  return `campanas_email?campana=eq.${CAMPANA_ENERO}&select=user_id&limit=5000`;
}

// Devuelve los destinatarios o { error }. Nada se envía si cualquier lectura falla.
async function destinatarios(db, ahora) {
  const res = await db('GET', consultaPerfiles(ahora));
  if (!res.ok || !Array.isArray(res.data)) return { error: true, status: res.status };
  const previos = await db('GET', consultaEnviados());
  if (!previos.ok || !Array.isArray(previos.data)) return { error: true, status: previos.status };
  const yaEnviados = new Set(previos.data.map(f => f.user_id));
  const actividad = await cuentasActivas(db, res.data, { ahora });
  if (!actividad.ok) return { error: true, status: actividad.status };
  const activos = res.data.filter(p => UUID_REGEX.test(p.id) && actividad.ids.has(p.id));
  const lista = activos.filter(p => !yaEnviados.has(p.id));
  return { perfiles: res.data.length, activos: activos.length, lista };
}

async function procesar({ supa: db, enviar, ahora = Date.now(), esperar = ms => new Promise(r => setTimeout(r, ms)), reloj = Date.now, presupuestoMs = PRESUPUESTO_MS, soloContar = false }) {
  const inicio = reloj();
  const d = await destinatarios(db, ahora);
  if (d.error) return d;
  if (soloContar) return { perfiles_no_pro: d.perfiles, activos: d.activos, pendientes_de_envio: d.lista.length, enviados: 0 };
  const lista = d.lista.slice(0, MAX_POR_EJECUCION);
  let enviados = 0, fallos = 0, pendientes = 0;
  for (let i = 0; i < lista.length; i++) {
    if (reloj() - inicio > presupuestoMs) { pendientes = lista.length - i; break; }
    const p = lista[i];
    const reserva = await db('POST', 'campanas_email', { campana: CAMPANA_ENERO, user_id: p.id });
    if (!reserva.ok) continue; // ya reservado por otra ejecución (conflicto) o la tabla falla: no se envía
    const envio = await enviar(p.email, ASUNTO_ENERO, buildOfertaAnualEneroHtml(p.nombre), { bajaUserId: p.id });
    if (envio.status >= 200 && envio.status < 300) {
      enviados++;
    } else {
      fallos++;
      console.error('[campana-enero] fallo de envío — status:', envio.status);
      await db('DELETE', `campanas_email?campana=eq.${CAMPANA_ENERO}&user_id=eq.${p.id}`);
    }
    await esperar(PAUSA_RESEND_MS);
  }
  if (fallos > 0 || pendientes > 0) console.error(`[campana-enero] candidatos=${lista.length} enviados=${enviados} fallos=${fallos} pendientes=${pendientes}`);
  return { perfiles_no_pro: d.perfiles, activos: d.activos, candidatos: lista.length, enviados, fallos, pendientes };
}

exports.handler = async (event) => {
  const bloqueo = guardScheduled(event);
  if (bloqueo) return bloqueo;
  const recuento = isInternalCall(event) && (event.queryStringParameters || {}).modo === 'recuento';
  if (recuento) {
    const r = await procesar({ supa, enviar: null, soloContar: true });
    return { statusCode: r.error ? 500 : 200, body: JSON.stringify(r.error ? { error: 'Supabase' } : r) };
  }
  if (!campanaActiva() || !emailsEnabled()) return { statusCode: 200, body: JSON.stringify({ pausado: true }) };
  if (!enVentana()) return { statusCode: 200, body: JSON.stringify({ fuera_de_ventana: true }) };
  const r = await procesar({ supa, enviar: sendEmail });
  if (r.error) {
    console.error('[campana-enero] lectura incompleta — no se envía nada — status:', r.status);
    return { statusCode: 500, body: JSON.stringify({ error: 'Supabase' }) };
  }
  return { statusCode: 200, body: JSON.stringify(r) };
};

exports.VENTANA = VENTANA;
exports.enVentana = enVentana;
exports.campanaActiva = campanaActiva;
exports.consultaPerfiles = consultaPerfiles;
exports.procesar = procesar;
