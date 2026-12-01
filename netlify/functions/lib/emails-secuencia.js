// Secuencia de 4 emails para quien confirma su email en una guía o herramienta (motor B).
// Contenido solo con lo que el producto hace hoy. Enlaces a páginas propias; baja en cada email.

const BASE = 'https://getricoach.com';
const DIAS = [0, 3, 6, 10]; // días desde la confirmación en que sale cada email (secuencia_n 0..3)

const PIE = 'Recibes esto porque confirmaste tu email en una guía de TriCoach AI. <a href="{{BAJA_URL}}" style="color:#888;">Darme de baja</a>.';

const EMAILS = [
  {
    asunto: 'Tu primera guía: cómo medir el esfuerzo sin complicarte',
    titulo: 'Empieza por medir el esfuerzo',
    parrafos: [
      'Gracias por confirmar tu email. Antes de hablar de planes, una idea que sirve para cualquier deporte: la mayoría de la gente entrena demasiado fuerte los días fáciles.',
      'Te dejamos dos guías cortas: la <a href="' + BASE + '/escala-rpe-entrenamiento" style="color:#FF6B2B;">escala RPE</a> (medir el esfuerzo por sensaciones, sin reloj) y el <a href="' + BASE + '/entrenamiento-zona-2" style="color:#FF6B2B;">entrenamiento en zona 2</a>.',
    ],
    boton: 'Leer la guía de RPE', url: BASE + '/escala-rpe-entrenamiento',
  },
  {
    asunto: 'Calcula tus zonas de pulso en un minuto',
    titulo: 'Tus zonas de pulso, gratis',
    parrafos: [
      'Si entrenas con pulsómetro, las zonas te dicen a qué ritmo cardiaco hacer cada sesión. Nuestra calculadora las saca con el método de porcentaje de FC máxima o con Karvonen, en tu navegador y sin guardar tus datos.',
      'También tienes calculadoras de ritmo de natación y de predicción de tiempos de carrera.',
    ],
    boton: 'Abrir la calculadora', url: BASE + '/calculadora-zonas-pulso',
  },
  {
    asunto: 'Un plan de la semana adaptado a ti',
    titulo: 'Del consejo general al plan para ti',
    parrafos: [
      'Las guías te dan el marco. TriCoach AI lo convierte en un plan semanal con tu deporte, tu nivel, tu disponibilidad y tu carrera objetivo, y lo ajusta con cómo te ha ido cada sesión.',
      'Para empezar solo necesitas tres pantallas de alta. Es gratis y no pedimos tarjeta.',
    ],
    boton: 'Crear mi plan gratis', url: BASE + '/app',
  },
  {
    asunto: 'Prueba el coach Pro 7 días, sin tarjeta',
    titulo: 'Última: prueba Pro sin compromiso',
    parrafos: [
      'Al crear tu cuenta tienes 7 días de Pro sin tarjeta: el modelo más avanzado, 20 mensajes al día, capturas de entreno sin tope semanal y plan nuevo cada lunes.',
      'Pasada la prueba sigues en el plan gratuito (10 mensajes al día) o eliges Pro: 14,99 € al mes o 119 € al año, sin permanencia. No te escribiremos más en esta serie.',
    ],
    boton: 'Empezar la prueba', url: BASE + '/app',
  },
];

function buildEmailSecuencia(n) {
  const e = EMAILS[n];
  if (!e) return null;
  const html = `<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head>
<body style="background:#080808;color:#f5f0e8;font-family:'Helvetica Neue',Arial,sans-serif;margin:0;padding:0;">
<div style="max-width:520px;margin:0 auto;padding:32px 24px;">
<p style="font-size:36px;font-weight:900;margin:0 0 16px;text-align:center;">T<span style="color:#FF6B2B;">·</span></p>
<h1 style="font-size:22px;margin:0 0 16px;">${e.titulo}</h1>
${e.parrafos.map(p => `<p style="color:#d0cbc2;font-size:15px;line-height:1.6;margin:0 0 14px;">${p}</p>`).join('\n')}
<p style="text-align:center;margin:28px 0;"><a href="${e.url}" style="background:#FF6B2B;color:#fff;padding:13px 28px;border-radius:24px;font-weight:700;font-size:15px;text-decoration:none;display:inline-block;">${e.boton}</a></p>
<p style="color:#666;font-size:12px;line-height:1.5;text-align:center;">${PIE}</p>
</div></body></html>`;
  return { asunto: e.asunto, html };
}

module.exports = { DIAS, EMAILS, buildEmailSecuencia };
