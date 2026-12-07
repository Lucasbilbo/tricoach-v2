// Motivos de cancelación: lógica pura (validar lo que escribe la persona, leer lo que contesta en el portal de Stripe).
// Los valores de `motivo` son los mismos que usa Stripe en cancellation_details.feedback.

const ETIQUETAS = {
  too_expensive: 'Es demasiado caro',
  unused: 'No lo uso lo suficiente',
  missing_features: 'Faltan funciones que necesito',
  low_quality: 'La calidad no me convence',
  too_complex: 'Es demasiado complicado',
  switched_service: 'Me paso a otro servicio',
  customer_service: 'Atención al cliente',
  other: 'Otro motivo',
};
const MAX_COMENTARIO = 600;

function limpiar(t) {
  return String(t || '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, MAX_COMENTARIO);
}

// Lo que manda la app: { motivo, comentario } → { ok, motivo, comentario } o { ok:false, error }
function validar(p) {
  const motivo = Object.prototype.hasOwnProperty.call(ETIQUETAS, p?.motivo) ? p.motivo : null;
  const comentario = limpiar(p?.comentario) || null;
  if (!motivo && !comentario) return { ok: false, error: 'Cuéntanos algo, aunque sea breve' };
  return { ok: true, motivo, comentario };
}

// Evento de Stripe → { subscriptionId, customerId, motivo, comentario } si la persona pidió cancelar, o null.
function cancelacionDeEvento(ev) {
  if (ev?.type !== 'customer.subscription.updated' && ev?.type !== 'customer.subscription.deleted') return null;
  const obj = ev?.data?.object || {};
  const d = obj.cancellation_details;
  if (!d || !obj.id) return null;
  if (d.reason !== 'cancellation_requested' && !d.feedback && !d.comment) return null;
  return {
    subscriptionId: obj.id,
    customerId: obj.customer || null,
    motivo: Object.prototype.hasOwnProperty.call(ETIQUETAS, d.feedback) ? d.feedback : null,
    comentario: limpiar(d.comment) || null,
  };
}

function escapar(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

function htmlAviso({ origen, motivo, comentario }) {
  return `<p>Alguien ha cancelado su suscripción de TriCoach (${origen === 'app' ? 'lo contó en la app' : 'respuesta del portal de Stripe'}).</p>
<p><b>Motivo:</b> ${motivo ? escapar(ETIQUETAS[motivo]) : 'no indicado'}</p>
<p><b>Comentario:</b> ${comentario ? escapar(comentario) : 'ninguno'}</p>
<p>Todos los motivos: <code>scripts/motivos-baja.sql</code> en Supabase.</p>`;
}

module.exports = { ETIQUETAS, MAX_COMENTARIO, validar, cancelacionDeEvento, htmlAviso };
