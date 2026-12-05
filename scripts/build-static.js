// Copia al directorio de publicación (dist/) las páginas estáticas del sitio público.
// Vite solo emite la app en dist/app (base '/app/'); todo lo demás se copia aquí.
// Para añadir una guía nueva: crear <slug>.html en la raíz, añadirla a sitemap.xml y a netlify.toml.
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const dist = path.join(root, 'dist');
fs.mkdirSync(dist, { recursive: true });

// Las visitas que llegan con ?utm_source=… (p. ej. el enlace de Instagram) conservan esos parámetros al moverse por
// el sitio y hasta /app, para saber de dónde viene cada alta. Sin cookies ni almacenamiento: solo reescribe enlaces.
const SCRIPT_UTM = '<script>/*utm*/(function(){try{var p=new URLSearchParams(location.search),k=["utm_source","utm_medium","utm_campaign"];if(!k.some(function(n){return p.get(n)}))return;document.querySelectorAll("a[href]").forEach(function(a){try{var u=new URL(a.href,location.href);if(u.host!==location.host)return;k.forEach(function(n){if(p.get(n)&&!u.searchParams.has(n))u.searchParams.set(n,p.get(n))});a.setAttribute("href",u.pathname+u.search+u.hash)}catch(e){}})}catch(e){}})();</script>';
function conUtm(html) {
  if (html.includes('/*utm*/') || !html.includes('</body>')) return html;
  return html.replace('</body>', SCRIPT_UTM + '</body>');
}
function copiarHtml(origen, destino) {
  fs.writeFileSync(destino, conUtm(fs.readFileSync(origen, 'utf8')));
}


// Las guías son todos los .html de la raíz salvo index.html (la app) y landing.html (va a dist/index.html)
const guias = fs.readdirSync(root).filter((f) => f.endsWith('.html') && f !== 'index.html' && f !== 'landing.html');
copiarHtml(path.join(root, 'landing.html'), path.join(dist, 'index.html'));
guias.forEach((f) => copiarHtml(path.join(root, f), path.join(dist, f)));
fs.copyFileSync(path.join(root, 'sitemap.xml'), path.join(dist, 'sitemap.xml'));

// static/: robots.txt, llms.txt, clave IndexNow... se publican en la raíz del sitio
const staticDir = path.join(root, 'static');
if (fs.existsSync(staticDir)) {
  fs.readdirSync(staticDir).forEach((f) => fs.copyFileSync(path.join(staticDir, f), path.join(dist, f)));
}
process.stdout.write(`build-static: landing + ${guias.length} guías + ${fs.existsSync(staticDir) ? fs.readdirSync(staticDir).length : 0} ficheros estáticos\n`);
