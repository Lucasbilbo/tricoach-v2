// Mantiene al día el <lastmod> de sitemap.xml: si el contenido de una página ha cambiado desde la última vez,
// pone la fecha de hoy (Madrid). IndexNow avisa tras cada despliegue solo de las URLs con lastmod reciente,
// así que esto hace que avise de las páginas realmente modificadas sin depender de que alguien se acuerde.
//
// Uso:  node scripts/actualizar-lastmod.js          → actualiza sitemap.xml y scripts/lastmod-hashes.json
//       node scripts/actualizar-lastmod.js --comprobar → solo comprueba (lo usa el test); sale con 1 si falta ejecutarlo
// Primera vez (o página nueva sin hash): guarda su hash y respeta el lastmod que ya tenga.

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const raiz = path.join(__dirname, '..');
const RUTA_HASHES = path.join(__dirname, 'lastmod-hashes.json');
const hoyMadrid = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

function archivoDe(loc) {
  const ruta = new URL(loc).pathname.replace(/^\/|\/$/g, '');
  return ruta === '' ? 'landing.html' : `${ruta}.html`;
}
const hash = f => crypto.createHash('sha256').update(fs.readFileSync(path.join(raiz, f))).digest('hex').slice(0, 16);

function pendientes(xml, hashes) {
  const out = [];
  for (const m of xml.matchAll(/<url>\s*<loc>([^<]+)<\/loc>/g)) {
    const f = archivoDe(m[1].trim());
    if (!fs.existsSync(path.join(raiz, f))) continue;
    if (hashes[f] !== hash(f)) out.push({ loc: m[1].trim(), archivo: f, nuevo: !(f in hashes) });
  }
  return out;
}

function actualizar({ soloComprobar = false } = {}) {
  let xml = fs.readFileSync(path.join(raiz, 'sitemap.xml'), 'utf8');
  const hashes = fs.existsSync(RUTA_HASHES) ? JSON.parse(fs.readFileSync(RUTA_HASHES, 'utf8')) : {};
  const lista = pendientes(xml, hashes);
  if (soloComprobar) return lista;
  const hoy = hoyMadrid();
  for (const p of lista) {
    hashes[p.archivo] = hash(p.archivo);
    if (!p.nuevo) {
      const re = new RegExp(`(<loc>${p.loc.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</loc>\\s*<lastmod>)[^<]*(</lastmod>)`);
      xml = xml.replace(re, `$1${hoy}$2`);
    }
  }
  const ordenado = Object.fromEntries(Object.entries(hashes).sort(([a], [b]) => a.localeCompare(b)));
  fs.writeFileSync(path.join(raiz, 'sitemap.xml'), xml);
  fs.writeFileSync(RUTA_HASHES, JSON.stringify(ordenado, null, 2) + '\n');
  return lista;
}

module.exports = { actualizar, archivoDe, pendientes };

if (require.main === module) {
  const comprobar = process.argv.includes('--comprobar');
  const lista = actualizar({ soloComprobar: comprobar });
  if (comprobar) {
    if (lista.length) { console.error('Páginas cambiadas sin actualizar lastmod:', lista.map(p => p.archivo).join(', ')); process.exit(1); }
  } else console.log(`lastmod actualizado en ${lista.filter(p => !p.nuevo).length} páginas (${lista.filter(p => p.nuevo).length} nuevas en la base de hashes)`);
}
