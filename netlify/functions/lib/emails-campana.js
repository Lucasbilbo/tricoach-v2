// Plantilla de la campaña de enero (CJS): oferta del plan anual de Pro a cuentas Free activas.
// Sin descuentos inventados: el ahorro es el precio ya publicado del anual (119 €) frente a 12 x 14,99 € (179,88 €).
// Solo describe lo que Pro incluye hoy (tabla de CLAUDE.md). Sin Strava. Baja en un clic en el pie.
const { layout, esc, PIE_BAJA } = require('./emails-usuario');

const CAMPANA_ENERO = 'oferta-anual-2027-01';
const ASUNTO_ENERO = 'Empieza el año con un plan que se actualiza solo';

function buildOfertaAnualEneroHtml(nombre) {
  return layout({
    titulo: `${esc(nombre) || 'Hola'}, ¿empezamos el año con plan?`,
    parrafos: [
      'Enero es buen mes para dejar de improvisar. Con TriCoach AI Free ya tienes tu plan semanal y 10 mensajes al día con el coach.',
      'Pro añade el coach avanzado, 20 mensajes al día, capturas de entreno sin tope semanal, un plan nuevo que te llega solo cada lunes y una revisión semanal por email.',
      'Cuesta 14,99 € al mes, o 119 € al año si prefieres pagar de una vez: ahorras 61 € frente a pagar mes a mes. Sin permanencia.',
      'Si el plan gratuito te basta, perfecto: sigue siendo tuyo. Y si algo no te funciona, responde a este email y lo miro.',
    ],
    boton: 'Ver planes →',
    pie: `Te escribimos una sola vez por esta campaña. ${PIE_BAJA}`,
  });
}

module.exports = { CAMPANA_ENERO, ASUNTO_ENERO, buildOfertaAnualEneroHtml };
