// Pizarra — imágenes de una lección: {src relativa → dataURL} para cada `image` del documento.
// CommonJS, sin dependencias. Lo usan main.js y el renderizador (render/laminas-a-png.cjs).
const fs = require('fs');
const path = require('path');

const MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml' };

function imagenesDe(doc, dir) {
  const out = {};
  const laminas = doc && Array.isArray(doc.laminas) ? doc.laminas : [{ objs: doc && doc.objs }];
  for (const l of laminas) {
    for (const o of (l && Array.isArray(l.objs) ? l.objs : [])) {
      if (!o || o.type !== 'image' || typeof o.src !== 'string' || !o.src || out[o.src]) continue;
      if (/^(data:|https?:|blob:)/i.test(o.src)) continue;
      const mime = MIME[path.extname(o.src).slice(1).toLowerCase()];
      if (!mime) continue;
      try {
        const buf = fs.readFileSync(path.resolve(dir, o.src));
        out[o.src] = `data:${mime};base64,${buf.toString('base64')}`;
      } catch { /* no existe: el renderer lo marca como «imagen no encontrada» */ }
    }
  }
  return out;
}

// El primer argumento de línea de comandos que sea un .json (salta flags y «.»), resuelto contra cwd.
function rutaDeArgv(argv, cwd) {
  for (const a of (argv || []).slice(1)) {
    if (typeof a !== 'string' || !a || a === '.' || a.startsWith('-')) continue;
    if (/\.json$/i.test(a)) return path.resolve(cwd || process.cwd(), a);
  }
  return null;
}

// Escritura atómica: fichero temporal en el mismo directorio + rename.
function escribirAtomico(ruta, texto) {
  const tmp = `${ruta}.${process.pid}.tmp`;
  try {
    fs.writeFileSync(tmp, texto, 'utf8');
    fs.renameSync(tmp, ruta);
  } catch (e) {
    try { fs.unlinkSync(tmp); } catch { /* no había temporal */ }
    throw e;
  }
}

module.exports = { imagenesDe, rutaDeArgv, escribirAtomico };
