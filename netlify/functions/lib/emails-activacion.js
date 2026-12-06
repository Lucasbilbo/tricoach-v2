// Plantilla del email de activación (CJS): "tu primera sesión te espera", único por cuenta.
// Solo describe lo que el producto hace hoy. Sin Strava, sin oferta de Pro. Baja en un clic en el pie.
const { layout, esc, PIE_BAJA } = require('./emails-usuario');

const CAMPANA_PRIMERA_SESION = 'primera-sesion-48h';
const ASUNTO_PRIMERA_SESION = 'Tu primera sesión te espera';

function buildPrimeraSesionHtml(nombre) {
  return layout({
    titulo: `${esc(nombre) || 'Hola'}, tu primera sesión te espera`,
    parrafos: [
      'Tu plan de la semana ya está hecho. Para que el coach pueda ajustarlo a ti, solo necesita saber cómo te va la primera sesión.',
      'Cuando la hagas, ábrela en "Hoy" y pulsa "Completar sesión": son 10 segundos. Si prefieres, sube la captura del resumen de tu reloj y el coach lee duración, distancia y pulso por ti.',
      'Si esta semana no te encaja, dímelo en el chat y reajustamos el plan a tu disponibilidad.',
    ],
    boton: 'Abrir mi sesión →',
    pie: `Te escribimos una sola vez por este motivo. ${PIE_BAJA}`,
  });
}

module.exports = { CAMPANA_PRIMERA_SESION, ASUNTO_PRIMERA_SESION, buildPrimeraSesionHtml };
