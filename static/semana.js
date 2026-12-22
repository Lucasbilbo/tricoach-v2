// «Tu semana de muestra»: generador sin registro para la landing y /plan-entrenamiento-personalizado-gratis.
// Reglas fijas en el navegador (sin IA, sin enviar ni guardar datos). El botón final lleva las respuestas a /app en
// ?semana=<deporte>_<nivel>_<dias>_<m|t> (src/lib/semanaPrevia.js) para no volver a preguntarlas en el onboarding.
// UMD: <script src="/semana.js"> monta en [data-semana]; los tests lo cargan con require().
(function (raiz, fabrica) {
  if (typeof module === 'object' && module.exports) module.exports = fabrica();
  else { raiz.TriCoachSemana = fabrica(); raiz.TriCoachSemana.iniciar(); }
})(typeof self !== 'undefined' ? self : this, function () {
  var DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
  var DEPORTES = { running: 'Running', triatlon: 'Triatlón', hyrox: 'Hyrox' };
  var NIVELES = { principiante: 'Empiezo', intermedio: 'Entreno a menudo', avanzado: 'Compito' };
  var COLOR = { Correr: '#FF6B2B', Bici: '#22c55e', Nadar: '#38bdf8', Fuerza: '#a855f7', Mixta: '#eab308' };

  // Cada sesión: tipo, nombre, minutos por nivel [principiante, intermedio, avanzado] y qué hacer por nivel.
  var S = {
    correrCalidad: ['Correr', 'Carrera con cambios de ritmo', [35, 50, 60], [
      '10 min andando rápido o trotando. Después, 6 veces: 1 min algo más vivo y 2 min andando. 7 min suaves para acabar.',
      '15 min suaves. Después, 6 veces: 2 min a ritmo de 10K y 2 min trotando. 11 min suaves para acabar.',
      '15 min suaves. Después, 5 veces: 4 min a ritmo de 10K y 2 min trotando. 15 min suaves para acabar.']],
    correrSuave: ['Correr', 'Rodaje suave', [30, 45, 55], [
      'Alterna 3 min trotando y 1 min andando. Tienes que poder hablar con frases enteras.',
      'Continuo y cómodo, pudiendo hablar todo el rato. Esfuerzo 3-4 sobre 10.',
      'Continuo y cómodo, esfuerzo 3-4 sobre 10. Acaba con 6 progresivos de 20 segundos.']],
    correrLargo: ['Correr', 'Tirada larga', [45, 75, 95], [
      'Muy despacio. Anda 1 min cada 5 si lo necesitas: aquí cuenta el tiempo, no el ritmo.',
      'Ritmo cómodo de principio a fin. Esfuerzo 4 sobre 10.',
      'Cómodo, con los últimos 15 min un poco más vivos si llegas con buenas piernas.']],
    correrCorto: ['Correr', 'Rodaje corto', [25, 35, 40], [
      'Trote muy suave o andar rápido. Sirve para soltar, no para cansarte.',
      'Muy suave, para soltar piernas.', 'Muy suave, para soltar piernas.']],
    fuerza: ['Fuerza', 'Fuerza general', [30, 40, 45], [
      '3 vueltas: 10 sentadillas, 8 zancadas por pierna, 8 flexiones con apoyo y 20 segundos de plancha.',
      '3 vueltas: 10 sentadillas con peso, 10 peso muerto rumano, 10 remos y 30 segundos de plancha.',
      '4 vueltas: 6 sentadillas con carga, 8 peso muerto rumano, 8 zancadas por pierna y 40 segundos de plancha.']],
    nadarTecnica: ['Nadar', 'Técnica de natación', [30, 45, 55], [
      '100 m suaves. Después, 8 veces 25 m pensando en soltar el aire bajo el agua, con 30 segundos de descanso.',
      '300 m suaves. 8 veces 50 m de técnica con 20 segundos de descanso. 6 veces 100 m cómodos.',
      '400 m suaves. 8 veces 50 m de técnica. 8 veces 100 m a ritmo sostenido con 15 segundos de descanso.']],
    nadarContinuo: ['Nadar', 'Natación continua', [30, 45, 55], [
      'Nada 50 m y descansa 30 segundos. Repite sin prisa hasta completar el tiempo.',
      '200 m suaves. 3 veces 400 m cómodos con 40 segundos de descanso.',
      '300 m suaves. 3 veces 600 m a ritmo de carrera con 45 segundos de descanso.']],
    biciLarga: ['Bici', 'Bici larga', [60, 110, 150], [
      'Terreno llano, cadencia ágil y esfuerzo 3-4 sobre 10. Practica beber sin parar.',
      'Ritmo cómodo, esfuerzo 4 sobre 10. Come y bebe como en carrera.',
      'Ritmo cómodo con 3 bloques de 12 min a esfuerzo 6. Come y bebe como en carrera.']],
    biciRitmo: ['Bici', 'Bici con ritmo', [45, 60, 75], [
      'Suave, con 5 veces: 1 min algo más fuerte y 3 min suaves.',
      '15 min suaves. 3 veces 8 min a esfuerzo 6-7 con 4 min suaves.',
      '15 min suaves. 4 veces 8 min a esfuerzo 7 con 4 min suaves.']],
    hyroxMixta: ['Mixta', 'Carrera y estaciones', [40, 60, 70], [
      '3 vueltas suaves: 400 m trotando, 10 burpees sin prisa, 20 zancadas y 200 m de remo.',
      '4 vueltas: 800 m a ritmo vivo, 15 wall balls, 20 zancadas con peso y 250 m de remo.',
      '5 vueltas: 1 km a ritmo de carrera, 20 wall balls, 40 m de zancadas con peso y 500 m de remo.']],
    hyroxFuerza: ['Fuerza', 'Fuerza para estaciones', [35, 50, 60], [
      '3 vueltas: 10 sentadillas, 8 remos por brazo, 20 pasos cargando peso y 20 segundos de plancha.',
      '4 vueltas: 8 sentadillas con carga, 10 remos, 40 m de paseo del granjero y 30 segundos de plancha.',
      '4 vueltas: empuje de trineo o prensa, 8 peso muerto, 60 m de paseo del granjero y 40 segundos de plancha.']],
  };

  // `lejos`: las que cansan las piernas se alejan de la larga (nada de fuerza o bici intensa la víspera, si hay otro día).
  // Por deporte: sesión larga (fin de semana si se puede), sesión exigente (lo más lejos posible de la larga) y el resto por prioridad.
  var PLAN = {
    running: { larga: 'correrLargo', clave: 'correrCalidad', resto: ['correrSuave', 'fuerza', 'correrSuave', 'correrCorto'], lejos: ['fuerza'] },
    triatlon: { larga: 'biciLarga', clave: 'correrCalidad', resto: ['nadarTecnica', 'biciRitmo', 'nadarContinuo', 'fuerza'], lejos: ['biciRitmo', 'fuerza'] },
    hyrox: { larga: 'correrLargo', clave: 'hyroxMixta', resto: ['hyroxFuerza', 'correrSuave', 'fuerza', 'correrCorto'], lejos: ['hyroxFuerza', 'fuerza'] },
  };
  var MAX_DIAS = 6; // siempre queda al menos un día de descanso
  var MIN_DIAS = 2;

  function distancia(a, b) { var d = Math.abs(a - b); return Math.min(d, 7 - d); }

  function normalizar(op) {
    op = op || {};
    var dias = (op.dias || []).map(Number).filter(function (d, i, l) { return d >= 0 && d <= 6 && l.indexOf(d) === i; }).sort();
    return {
      deporte: DEPORTES[op.deporte] ? op.deporte : 'running',
      nivel: NIVELES[op.nivel] ? op.nivel : 'principiante',
      dias: dias, momento: op.momento === 'm' ? 'm' : 't',
    };
  }

  // Devuelve 7 elementos (lunes a domingo); null = descanso. Con menos de 2 días devuelve null.
  function generar(op) {
    var o = normalizar(op);
    if (o.dias.length < MIN_DIAS) return null;
    var n = Object.keys(NIVELES).indexOf(o.nivel);
    var p = PLAN[o.deporte];
    var libres = o.dias.slice();
    var larga = libres.indexOf(6) >= 0 ? 6 : libres.indexOf(5) >= 0 ? 5 : libres[libres.length - 1];
    if (libres.length > MAX_DIAS) libres.splice(libres.indexOf(4), 1); // los 7 días: el viernes descansa
    libres.splice(libres.indexOf(larga), 1);
    var clave = libres.reduce(function (m, d) { return distancia(d, larga) > distancia(m, larga) ? d : m; }, libres[0]);
    libres.splice(libres.indexOf(clave), 1);
    var semana = [null, null, null, null, null, null, null];
    function pon(dia, id) { var s = S[id]; semana[dia] = { dia: DIAS[dia], tipo: s[0], nombre: s[1], min: s[2][n], que: s[3][n] }; }
    pon(larga, p.larga); pon(clave, p.clave);
    var resto = p.resto.slice(0, libres.length);
    resto = resto.filter(function (id) { return p.lejos.indexOf(id) >= 0; }).concat(resto.filter(function (id) { return p.lejos.indexOf(id) < 0; }));
    libres.sort(function (a, b) { return distancia(b, larga) - distancia(a, larga) || a - b; });
    libres.forEach(function (d, i) { pon(d, resto[i]); });
    return semana;
  }

  function codigo(op) { var o = normalizar(op); return [o.deporte, o.nivel, o.dias.map(function (d) { return d + 1; }).join(''), o.momento].join('_'); }

  // El origen de la visita (utm_*) se conserva; si no había, la propia herramienta.
  function urlApp(op, search, medio) {
    var q = new URLSearchParams(search || '');
    var s = new URLSearchParams();
    if (q.get('utm_source')) ['utm_source', 'utm_medium', 'utm_campaign'].forEach(function (k) { if (q.get(k)) s.set(k, q.get(k)); });
    else { s.set('utm_source', 'semana'); s.set('utm_medium', medio || 'pagina'); }
    if (q.get('inv')) s.set('inv', q.get('inv'));
    s.set('semana', codigo(op));
    return '/app?' + s.toString();
  }

  function texto(op) {
    var sem = generar(op) || [];
    return 'Mi semana de ' + DEPORTES[normalizar(op).deporte] + ':\n' + sem.map(function (s, i) {
      return DIAS[i] + ': ' + (s ? s.nombre + (s.tipo !== 'Mixta' ? ' (' + s.tipo.toLowerCase() + ')' : '') + ', ' + s.min + ' min' : 'descanso');
    }).join('\n') + '\n\nHaz la tuya: https://getricoach.com/plan-entrenamiento-personalizado-gratis?utm_source=whatsapp&utm_medium=compartir';
  }

  var CSS = '.sem{border:1px solid rgba(255,255,255,.12);border-radius:16px;background:#0d0d0d;padding:clamp(18px,4vw,30px);text-align:left;max-width:760px;margin:0 auto;font-family:"Source Sans 3",sans-serif}' +
    '.sem fieldset{border:0;margin:0 0 18px;padding:0;min-width:0}.sem legend{font-size:.95rem;font-weight:600;color:#fff;margin-bottom:9px;padding:0}' +
    '.sem-op{display:flex;flex-wrap:wrap;gap:8px}.sem-op button{flex:1 1 auto;min-height:44px;padding:9px 13px;border-radius:9px;border:1px solid rgba(255,255,255,.16);background:#131313;color:rgba(255,255,255,.8);font:inherit;font-size:.93rem;cursor:pointer}' +
    '.sem-op.dias{gap:6px;flex-wrap:nowrap}.sem-op.dias button{flex:1 1 0;min-width:0;padding:9px 0}.sem-op button[aria-pressed=true]{border-color:#FF6B2B;background:rgba(255,107,43,.16);color:#fff;font-weight:600}' +
    '.sem button:focus-visible,.sem a:focus-visible{outline:2px solid #FF6B2B;outline-offset:2px}' +
    '.sem-ir{display:block;width:100%;min-height:50px;padding:13px 20px;border:0;border-radius:9px;background:#FF6B2B;color:#fff;font:inherit;font-size:1.02rem;font-weight:600;cursor:pointer;text-align:center;text-decoration:none}' +
    '.sem-aviso{color:#ff9d73;font-size:.9rem;margin:10px 0 0;min-height:1.2em}.sem-res h3{font-family:"Playfair Display",serif;font-size:1.35rem;margin:26px 0 4px;color:#fff;scroll-margin-top:84px;outline:0}' +
    '.sem-res p{font-size:.92rem;line-height:1.55;color:rgba(255,255,255,.6);margin:0 0 14px}.sem-res ol{list-style:none;margin:0 0 20px;padding:0}' +
    '.sem-res li{display:grid;grid-template-columns:86px 1fr auto;gap:4px 12px;padding:13px 0;border-top:1px solid rgba(255,255,255,.08);font-size:.94rem;color:#fff}' +
    '.sem-res li span:first-child{color:rgba(255,255,255,.6)}.sem-res li small{grid-column:2/4;color:rgba(255,255,255,.6);font-size:.86rem;line-height:1.5}.sem-res li.off{color:rgba(255,255,255,.45)}' +
    '.sem-res .pie{font-size:.84rem;margin:10px 0 0;text-align:center}.sem-wa{display:block;text-align:center;color:rgba(255,255,255,.75);font-size:.92rem;padding:14px 0 0}';

  function montar(caja) {
    var q = new URLSearchParams(location.search);
    var est = normalizar({ deporte: q.get('deporte') || caja.getAttribute('data-deporte'), nivel: 'principiante', dias: [1, 3, 6], momento: 't' });
    var medio = caja.getAttribute('data-semana') || 'pagina';
    function medir(ev) { if (window.gtag) window.gtag('event', ev, { deporte: est.deporte, nivel: est.nivel, n_dias: est.dias.length, donde: medio }); }
    function grupo(titulo, clase, opciones, activo, alPulsar) {
      var f = document.createElement('fieldset'), l = document.createElement('legend'), c = document.createElement('div');
      l.textContent = titulo; c.className = 'sem-op ' + clase; f.appendChild(l); f.appendChild(c);
      opciones.forEach(function (o) {
        var b = document.createElement('button');
        b.type = 'button'; b.textContent = o[1]; if (o[2]) b.setAttribute('aria-label', o[2]);
        b.onclick = function () { alPulsar(o[0]); pintar(); if (res.firstChild) resultado(false); };
        b.pintar = function () { b.setAttribute('aria-pressed', activo(o[0]) ? 'true' : 'false'); };
        botones.push(b); c.appendChild(b);
      });
      caja.appendChild(f);
    }
    var botones = [], res = document.createElement('div'), aviso = document.createElement('p'), ir = document.createElement('button');
    function pintar() { botones.forEach(function (b) { b.pintar(); }); }
    var pares = function (o) { return Object.keys(o).map(function (k) { return [k, o[k]]; }); };
    caja.className = 'sem';
    grupo('¿Qué entrenas?', '', pares(DEPORTES), function (v) { return est.deporte === v; }, function (v) { est.deporte = v; });
    grupo('¿Cómo andas?', '', pares(NIVELES), function (v) { return est.nivel === v; }, function (v) { est.nivel = v; });
    grupo('¿Qué días puedes?', 'dias', DIAS.map(function (d, i) { return [i, d === 'Miércoles' ? 'X' : d[0], d]; }),
      function (v) { return est.dias.indexOf(v) >= 0; },
      function (v) { var i = est.dias.indexOf(v); if (i >= 0) est.dias.splice(i, 1); else est.dias.push(v); est.dias.sort(); });
    grupo('¿A qué hora te viene mejor?', '', [['m', 'Por la mañana'], ['t', 'Por la tarde']], function (v) { return est.momento === v; }, function (v) { est.momento = v; });
    ir.type = 'button'; ir.className = 'sem-ir'; ir.textContent = 'Ver mi semana';
    aviso.className = 'sem-aviso'; aviso.setAttribute('role', 'status'); res.className = 'sem-res';
    caja.appendChild(ir); caja.appendChild(aviso); caja.appendChild(res);

    function resultado(primera) {
      var sem = generar(est);
      res.textContent = '';
      aviso.textContent = sem ? '' : 'Elige al menos dos días.';
      if (!sem) return;
      var hechas = sem.filter(Boolean), total = hechas.reduce(function (t, s) { return t + s.min; }, 0);
      var h = document.createElement('h3'), p = document.createElement('p'), ol = document.createElement('ol');
      h.textContent = 'Tu semana de ' + DEPORTES[est.deporte].toLowerCase(); h.tabIndex = -1;
      p.textContent = hechas.length + ' sesiones, ' + Math.floor(total / 60) + ' h ' + (total % 60 ? (total % 60) + ' min' : '') + ' en total.' + (est.dias.length > MAX_DIAS ? ' Te he dejado el viernes libre: descansar también es entrenar.' : '');
      sem.forEach(function (s, i) {
        var li = document.createElement('li');
        [['span', DIAS[i]], ['strong', s ? s.nombre : 'Descanso'], ['span', s ? s.min + ' min' : '']].concat(s ? [['small', s.que]] : []).forEach(function (x) {
          var e = document.createElement(x[0]); e.textContent = x[1]; li.appendChild(e);
        });
        if (s) li.children[1].style.color = COLOR[s.tipo]; else { li.className = 'off'; li.children[1].style.fontWeight = '400'; }
        ol.appendChild(li);
      });
      var exp = document.createElement('p'), a = document.createElement('a'), pie = document.createElement('p'), wa = document.createElement('a');
      exp.textContent = 'Esta es una semana tipo. Con tu cuenta, el coach la rehace a tu medida con tu carrera y tus molestias, y la cambia cuando fallas un día o te encuentras cansado.';
      a.className = 'sem-ir'; a.href = urlApp(est, location.search, medio); a.textContent = 'Hacerla mía gratis'; a.onclick = function () { medir('semana_a_registro'); };
      pie.className = 'pie'; pie.textContent = '7 días de Pro sin tarjeta. Después, plan gratuito.';
      wa.className = 'sem-wa'; wa.href = 'https://wa.me/?text=' + encodeURIComponent(texto(est)); wa.target = '_blank'; wa.rel = 'noopener'; wa.textContent = 'Enviármela por WhatsApp'; wa.onclick = function () { medir('semana_compartida'); };
      [h, p, ol, exp, a, pie, wa].forEach(function (e) { res.appendChild(e); });
      if (primera) { medir('semana_generada'); h.focus({ preventScroll: true }); h.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    }
    ir.onclick = function () { resultado(true); };
    pintar();
  }

  function iniciar() {
    var cajas = document.querySelectorAll('[data-semana]');
    if (!cajas.length) return;
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    cajas.forEach(montar);
  }

  return { generar: generar, codigo: codigo, urlApp: urlApp, texto: texto, iniciar: iniciar, DIAS: DIAS, DEPORTES: DEPORTES, NIVELES: NIVELES };
});
