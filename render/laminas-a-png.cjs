#!/usr/bin/env node
// Renderiza una lección de la Pizarra (.json v2) a un PNG por lámina.
// Uso: node laminas-a-png.cjs <leccion.json> [salida] [--escala N] [--hoja]
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { imagenesDe } = require('../leccion-imagenes.js');

class ErrorUso extends Error {}
function fallar(msg) { throw new ErrorUso(msg); }

function cargarPlaywright() {
  const candidatos = ['playwright', process.env.PIZARRA_PLAYWRIGHT].filter(Boolean);
  for (const c of candidatos) {
    try { return require(c); } catch (e) { /* siguiente */ }
  }
  fallar('no encuentro Playwright. Ejecuta `npm ci` y `npx playwright install chromium` en ' + __dirname + ', o apunta PIZARRA_PLAYWRIGHT a su carpeta.');
}

function leerArgs(argv) {
  const pos = [];
  let escala = 1, hoja = false;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--hoja') hoja = true;
    else if (a === '--escala') escala = Number(argv[++i]);
    else if (a.startsWith('--escala=')) escala = Number(a.slice(9));
    else if (a.startsWith('--')) fallar('opción desconocida: ' + a);
    else pos.push(a);
  }
  if (!(escala > 0 && escala <= 8)) fallar('--escala debe ser un número entre 0 y 8');
  if (!pos.length || pos.length > 2) fallar('uso: laminas-a-png.cjs <leccion.json> [salida] [--escala N] [--hoja]');
  return { json: pos[0], salida: pos[1], escala, hoja };
}

(async () => {
  const { json, salida, escala, hoja } = leerArgs(process.argv.slice(2));
  const rutaJson = path.resolve(json);
  if (!fs.existsSync(rutaJson)) fallar('no existe el fichero ' + rutaJson);
  let doc;
  try { doc = JSON.parse(fs.readFileSync(rutaJson, 'utf8')); }
  catch (e) { fallar('JSON no válido en ' + rutaJson + ': ' + e.message); }
  if (!doc || typeof doc !== 'object') fallar('la lección debe ser un objeto JSON: ' + rutaJson);
  if (Array.isArray(doc.laminas) && !doc.laminas.length) fallar('la lección no tiene láminas: ' + rutaJson);

  const dir = path.dirname(rutaJson);
  const nombre = path.basename(rutaJson, path.extname(rutaJson));
  const out = path.resolve(salida || path.join(dir, 'png-' + nombre));
  const imagenes = imagenesDe(doc, dir);

  const { chromium } = cargarPlaywright();
  let browser;
  try {
    browser = await chromium.launch();
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    const errores = [];
    page.on('pageerror', e => errores.push(e.message));
    await page.goto(pathToFileURL(path.join(__dirname, '..', 'index.html')).href + '?render=1');
    await page.waitForFunction(() => window.__pizarra);
    try { await page.evaluate(([d, im, base]) => window.__pizarra.cargar(d, { imagenes: im, base }), [doc, imagenes, dir]); }
    catch (e) { fallar('la lección no es una pizarra válida (formato v2: {"app":"pizarra","v":2,"laminas":[{"objs":[…]}]}): ' + rutaJson); }
    await page.evaluate(() => window.__pizarra.listo());
    const total = await page.evaluate(() => window.__pizarra.total());

    fs.mkdirSync(out, { recursive: true });
    const pngs = [];
    for (let i = 0; i < total; i++) {
      const url = await page.evaluate(([i, e]) => window.__pizarra.lienzoLamina(i, e).toDataURL('image/png'), [i, escala]);
      const avisos = await page.evaluate(i => window.__pizarra.avisos(i), i);
      const f = path.join(out, 'lamina-' + String(i + 1).padStart(2, '0') + '.png');
      fs.writeFileSync(f, Buffer.from(url.split(',')[1], 'base64'));
      pngs.push(url);
      console.log(f + (avisos.length ? '  AVISOS: ' + avisos.join(' | ') : ''));
    }

    if (hoja) {
      // composición en una página aparte, miniaturas a 0,5 en 2 columnas
      const p2 = await browser.newPage();
      const url = await p2.evaluate(async (srcs) => {
        const imgs = await Promise.all(srcs.map(s => new Promise((ok, ko) => { const im = new Image(); im.onload = () => ok(im); im.onerror = ko; im.src = s; })));
        const tw = 960, th = 540, gap = 40, cols = 2, rows = Math.ceil(imgs.length / cols);
        const c = document.createElement('canvas');
        c.width = gap + cols * (tw + gap); c.height = gap + rows * (th + gap);
        const g = c.getContext('2d');
        g.fillStyle = '#BDBDBD'; g.fillRect(0, 0, c.width, c.height);
        imgs.forEach((im, i) => {
          const x = gap + (i % cols) * (tw + gap), y = gap + Math.floor(i / cols) * (th + gap);
          g.drawImage(im, x, y, tw, th);
          g.fillStyle = '#111'; g.fillRect(x, y, 64, 48);
          g.fillStyle = '#fff'; g.font = 'bold 30px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(String(i + 1), x + 32, y + 25);
        });
        return c.toDataURL('image/png');
      }, pngs);
      const f = path.join(out, 'hoja.png');
      fs.writeFileSync(f, Buffer.from(url.split(',')[1], 'base64'));
      console.log(f);
    }
    if (errores.length) fallar('errores de la página: ' + errores.join(' | '));
  } finally {
    if (browser) await browser.close();
  }
})().catch(e => { console.error('Error: ' + (e && e.message || e)); process.exitCode = 1; });
