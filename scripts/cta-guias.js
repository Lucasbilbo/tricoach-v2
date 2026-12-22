// Mejora de conversión de las guías (10-dic-2026). Idempotente: node scripts/cta-guias.js
// 1) CTA a /app etiquetados (utm_source=guia, utm_campaign=<slug>, utm_medium=nav|inline|fin) para saber qué guía trae altas
//    (src/lib/origen.js los guarda en profiles.origen). 2) Un CTA corto justo debajo del «Resumen rápido».
const fs = require('fs');
const path = require('path');
const RAIZ = path.join(__dirname, '..');
const EXCLUIR = /^(index|landing|guias|precios|clubes|plan-entrenamiento-personalizado-gratis|calculadora-.*)$/;
const APP = 'https://getricoach.com/app';
const url = (slug, medio) => `${APP}?utm_source=guia&amp;utm_medium=${medio}&amp;utm_campaign=${slug}`;
// El CTA corto lleva a la semana de muestra (sin registro): quien llega de Google ve el producto antes de crear cuenta.
const deporteDe = (slug) => (/hyrox/.test(slug) ? 'hyrox' : /triatlon|ironman|brick|bici|ftp|natacion/.test(slug) ? 'triatlon' : 'running');
const SEMANA = 'plan-entrenamiento-personalizado-gratis';
const ctaCorto = (slug) => `<p class="cta-inline"><strong>¿Cómo sería tu semana?</strong> Elige tus días y tu nivel y te la enseñamos, sin registrarte. <a href="/${SEMANA}?deporte=${deporteDe(slug)}&amp;utm_source=guia&amp;utm_medium=inline&amp;utm_campaign=${slug}">Ver mi semana →</a></p>`;
const CSS = '.cta-inline { margin: 18px 0 28px; padding: 14px 18px; border: 1px solid var(--orange-border); border-radius: 12px; background: var(--orange-dim); font-size: .95rem; line-height: 1.6; color: var(--white-80); } .cta-inline a { color: var(--orange); font-weight: 600; white-space: nowrap; }';

function procesar(slug, html) {
  let out = html;
  // nav y CTA final: siempre apuntan a /app sin etiquetar (o etiquetados por una pasada anterior)
  out = out.replace(/(<a href=")https:\/\/getricoach\.com\/app(?:\?[^"]*)?(" class="nav-cta")/, `$1${url(slug, 'nav')}$2`);
  out = out.replace(/(<a href=")https:\/\/getricoach\.com\/app(?:\?[^"]*)?(" class="btn-primary")/, `$1${url(slug, 'fin')}$2`);
  out = out.replace(/<p class="cta-inline">.*?<\/p>/s, () => ctaCorto(slug));
  if (!out.includes('class="cta-inline"')) {
    const m = out.match(/<div class="info-box reveal">\s*<div class="info-box-label">Resumen rápido<\/div>[\s\S]*?<\/div>\n/);
    if (m) {
      const bloque = `\n  ${ctaCorto(slug)}\n`;
      out = out.replace(m[0], m[0] + bloque);
    }
  }
  if (out.includes('class="cta-inline"') && !out.includes('.cta-inline {')) out = out.replace('</style>', `    ${CSS}\n  </style>`);
  return out;
}

if (require.main === module) {
  let n = 0;
  for (const f of fs.readdirSync(RAIZ).filter((x) => x.endsWith('.html'))) {
    const slug = f.replace(/\.html$/, '');
    if (EXCLUIR.test(slug)) continue;
    const p = path.join(RAIZ, f);
    const html = fs.readFileSync(p, 'utf8');
    const out = procesar(slug, html);
    if (out !== html) { fs.writeFileSync(p, out); n++; }
  }
  console.log(`cta-guias: ${n} páginas actualizadas`);
}
module.exports = { procesar, EXCLUIR };
