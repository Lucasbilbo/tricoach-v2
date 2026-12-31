// Regenera el bloque de enlazado interno del pie de cada guía (todas las guías y herramientas,
// agrupadas por tema, sin enlazarse a sí misma). Idempotente: node scripts/enlazado-guias.js
// Una guía nueva: añadirla a GRUPOS y ejecutar el script (después, actualizar-lastmod).
const fs = require('fs');
const path = require('path');
const RAIZ = path.join(__dirname, '..');

const GRUPOS = [
  ['Correr: planes y carreras', [
    ['empezar-a-correr-desde-cero', 'Empezar a correr desde cero'],
    ['plan-entrenamiento-5k', 'Plan de entrenamiento 5K'],
    ['plan-entrenamiento-10k', 'Plan de entrenamiento 10K'],
    ['plan-media-maraton', 'Plan de entrenamiento media maratón'],
    ['plan-primer-maraton', 'Maratón para principiantes'],
    ['maraton-valencia', 'Preparar el Maratón Valencia'],
    ['maraton-madrid', 'Preparar el Maratón Madrid'],
    ['maraton-barcelona', 'Preparar el Maratón Barcelona'],
    ['maraton-sevilla', 'Preparar el Maratón de Sevilla'],
    ['entrenamiento-series-running', 'Series running'],
    ['estrategia-ritmo-carrera', 'Estrategia de ritmo en carrera'],
    ['taper-puesta-a-punto-carrera', 'Taper antes de la carrera'],
    ['cadencia-al-correr', 'Cadencia al correr'],
    ['entrenar-3-dias-semana-correr', 'Correr con 3 días a la semana'],
    ['tabla-ritmos-running', 'Tabla de ritmos de running'],
    ['entrenamiento-fartlek', 'Fartlek'],
    ['trail-running-para-principiantes', 'Trail running para principiantes'],
    ['correr-en-cinta', 'Correr en cinta'],
    ['entrenamiento-cuestas-running', 'Cuestas para correr'],
  ]],
  ['Triatlón e Hyrox', [
    ['plan-entrenamiento-triatlon', 'Plan de entrenamiento de triatlón'],
    ['preparar-primer-triatlon', 'Triatlón para principiantes'],
    ['empezar-triatlon-en-enero', 'Empezar en triatlón en enero'],
    ['plan-triatlon-sprint', 'Triatlón sprint'],
    ['plan-triatlon-olimpico', 'Triatlón olímpico'],
    ['plan-triatlon-70-3', 'Triatlón 70.3'],
    ['natacion-para-triatlon', 'Natación para triatlón'],
    ['bici-para-triatlon', 'Bici para triatlón'],
    ['entrenamiento-brick-triatlon', 'Entrenamiento brick'],
    ['transiciones-triatlon', 'Transiciones T1 y T2'],
    ['plan-entrenamiento-hyrox', 'Plan de entrenamiento Hyrox'],
    ['primer-hyrox', 'Tu primer Hyrox'],
    ['ftp-ciclismo-como-medirlo', 'FTP en ciclismo: cómo medirlo'],
    ['material-primer-triatlon', 'Material para tu primer triatlón'],
    ['ironman-para-principiantes', 'Ironman para principiantes'],
    ['entrenamiento-triatlon-en-casa', 'Triatlón en casa'],
  ]],
  ['Entrenar mejor', [
    ['entrenamiento-zona-2', 'Entrenamiento en zona 2'],
    ['escala-rpe-entrenamiento', 'Escala RPE'],
    ['entrenamiento-fuerza-corredores', 'Fuerza para corredores'],
    ['recuperacion-entrenamiento', 'Recuperación entre entrenamientos'],
    ['semana-de-descarga-entrenamiento', 'Semana de descarga'],
    ['dormir-y-rendimiento-deportivo', 'Dormir y rendimiento'],
    ['prevenir-lesiones-corredor', 'Prevenir lesiones al correr'],
    ['volver-a-entrenar-tras-parar', 'Volver a entrenar tras un parón'],
    ['no-abandonar-entrenamiento-febrero', 'Cómo no abandonar en febrero'],
    ['calentamiento-antes-de-correr', 'Calentamiento antes de correr'],
    ['nutricion-carrera-larga', 'Nutrición en carreras largas'],
    ['correr-con-calor', 'Correr con calor'],
    ['entrenar-con-frio-y-lluvia', 'Entrenar con frío y lluvia'],
    ['como-elegir-zapatillas-running', 'Cómo elegir zapatillas'],
    ['frecuencia-cardiaca-maxima', 'Frecuencia cardíaca máxima'],
    ['objetivos-running-nuevo-ano', 'Objetivos de running para el nuevo año'],
    ['calendario-carreras-a-b-c', 'Calendario de carreras A, B y C'],
    ['plan-entrenamiento-personalizado-gratis', 'Tu semana de entrenamiento gratis'],
    ['cuanto-cuesta-trainingpeaks', 'Cuánto cuesta TrainingPeaks'],
    ['mejores-apps-entrenar-running-triatlon', 'Apps para entrenar running y triatlón'],
    ['entrenador-personal-plan-pdf-o-app-ia', 'Entrenador personal, plan PDF o app de IA'],
    ['guias', 'Todas las guías y herramientas'],
    ['cuanto-correr-por-semana', 'Cuánto correr por semana'],
    ['que-comer-antes-de-correr', 'Qué comer antes de correr'],
    ['buen-tiempo-5k-10k-media-maraton', 'Qué es un buen tiempo en carrera'],
    ['pulsaciones-en-reposo-corredor', 'Pulsaciones en reposo'],
    ['como-correr-mas-rapido', 'Cómo correr más rápido'],
    ['recuperar-despues-de-un-maraton', 'Recuperar después de un maratón'],
    ['estiramientos-despues-de-correr', 'Estiramientos después de correr'],
  ]],
  ['Calculadoras gratuitas', [
    ['calculadora-ritmo-maraton', 'Calculadora de ritmo de maratón'],
    ['calculadora-predictor-tiempos-carrera', 'Predictor de tiempos de carrera'],
    ['calculadora-conversor-ritmo-velocidad', 'Conversor de ritmo y velocidad'],
    ['calculadora-zonas-pulso', 'Calculadora de zonas de pulso'],
    ['calculadora-ritmo-natacion-css', 'Ritmo de natación (CSS)'],
    ['calculadora-hidratos-carrera', 'Hidratos y líquido en carrera'],
    ['calculadora-cuenta-atras-carrera', 'Cuenta atrás hasta tu carrera'],
    ['calculadora-ritmo-media-maraton', 'Ritmo de media maratón'],
    ['calculadora-tiempo-triatlon', 'Tiempo de triatlón'],
    ['calculadora-zonas-potencia-ftp', 'Zonas de potencia (FTP)'],
    ['calculadora-tiempo-hyrox', 'Tiempo de Hyrox'],
    ['calculadora-progresion-volumen-semanal', 'Progresión de volumen semanal'],
    ['calculadora-ritmo-tiempo-distancia', 'Ritmo, tiempo y distancia'],
    ['calculadora-longitud-zancada', 'Longitud de zancada y cadencia'],
    ['calculadora-calorias-correr', 'Calorías al correr'],
  ]],
];

const INI = '<!-- guias-hub:start -->';
const FIN = '<!-- guias-hub:end -->';
const NAV_ANTIGUO = /<nav aria-label="Guías de entrenamiento"[^>]*>.*?<\/nav>/s;
const BLOQUE = new RegExp(INI + '.*?' + FIN, 's');

function bloque(slug) {
  const cols = GRUPOS.map(([titulo, items]) => {
    const links = items.filter(([s]) => s !== slug)
      .map(([s, t]) => `<a href="/${s}" class="footer-link">${t}</a>`).join('');
    return `<div style="min-width:200px;flex:1"><div style="font-size:.7rem;letter-spacing:.08em;text-transform:uppercase;color:var(--white-40);margin-bottom:8px">${titulo}</div><div style="display:flex;flex-direction:column;gap:6px">${links}</div></div>`;
  }).join('');
  return `${INI}<nav aria-label="Guías y herramientas" style="position:static;height:auto;padding:0;border:0;background:none;backdrop-filter:none;align-items:flex-start;display:flex;flex-wrap:wrap;gap:20px 28px;justify-content:center;max-width:960px;margin:0 auto 18px;text-align:left">${cols}</nav>${FIN}`;
}

function procesar(slug, html) {
  const nuevo = bloque(slug);
  if (BLOQUE.test(html)) return html.replace(BLOQUE, () => nuevo);
  if (NAV_ANTIGUO.test(html)) return html.replace(NAV_ANTIGUO, () => nuevo);
  return html;
}

if (require.main === module) {
  let n = 0;
  for (const f of fs.readdirSync(RAIZ).filter((x) => x.endsWith('.html'))) {
    const slug = f.replace(/\.html$/, '');
    const p = path.join(RAIZ, f);
    const html = fs.readFileSync(p, 'utf8');
    const out = procesar(slug, html);
    if (out !== html) { fs.writeFileSync(p, out); n++; }
  }
  console.log(`enlazado-guias: ${n} páginas actualizadas`);
}
module.exports = { GRUPOS, procesar };
