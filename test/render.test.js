// End-to-end tests for render/laminas-a-png.cjs: renders real lessons with headless Chromium.
// Needs Playwright in render/ (cd render && npm ci && npx playwright install chromium).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const CLI = path.join(ROOT, 'render', 'laminas-a-png.cjs');
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'pizarra-render-'));
const run = (...args) => spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8', timeout: 120000 });
function pngSize(f) { // width and height from the IHDR chunk
  const b = fs.readFileSync(f);
  assert.equal(b.toString('latin1', 1, 4), 'PNG', f + ' is not a PNG');
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
}

test('renders every slide of the sample lesson at 1920x1080, with no warnings', () => {
  const out = tmp();
  const r = run(path.join(ROOT, 'examples', 'sample.json'), out, '--hoja');
  assert.equal(r.status, 0, r.stderr);
  assert.doesNotMatch(r.stdout, /AVISOS/);
  const files = fs.readdirSync(out).sort();
  assert.deepEqual(files, ['hoja.png', 'lamina-01.png', 'lamina-02.png', 'lamina-03.png', 'lamina-04.png', 'lamina-05.png']);
  for (let i = 1; i <= 5; i++) assert.deepEqual(pngSize(path.join(out, `lamina-0${i}.png`)), [1920, 1080]);
  assert.deepEqual(pngSize(path.join(out, 'hoja.png')), [2040, 1780]); // 2 columns x 3 rows of 960x540
});

test('the Spanish sample and the minimal example render cleanly too', () => {
  for (const [f, n] of [['muestra.json', 5], ['minimal.json', 2]]) {
    const out = tmp();
    const r = run(path.join(ROOT, 'examples', f), out);
    assert.equal(r.status, 0, r.stderr);
    assert.doesNotMatch(r.stdout, /AVISOS/, f);
    assert.equal(fs.readdirSync(out).filter(x => x.endsWith('.png')).length, n, f);
  }
});

test('--escala 2 doubles the resolution; default output folder is png-<name> next to the lesson', () => {
  const dir = tmp();
  fs.copyFileSync(path.join(ROOT, 'examples', 'minimal.json'), path.join(dir, 'water.json'));
  const r = run(path.join(dir, 'water.json'), '--escala', '2');
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(pngSize(path.join(dir, 'png-water', 'lamina-01.png')), [3840, 2160]);
});

test('reports layout problems as warnings and still exits 0', () => {
  const dir = tmp();
  const f = path.join(dir, 'broken.json');
  fs.writeFileSync(f, JSON.stringify({ app: 'pizarra', v: 2, laminas: [
    { objs: [
      { type: 'text', x: 1700, y: 120, text: 'This title runs off the right edge', size: 80 },
      { type: 'text', x: 120, y: 400, text: 'tiny', size: 12 },
      { type: 'box', id: 'b', x1: 120, y1: 600, x2: 500, y2: 660, text: 'Far too much text for such a short box', size: 40 },
      { type: 'arrow', from: 'b', to: 'nowhere' },
      { type: 'image', x: 900, y: 500, w: 300, h: 200, src: 'img/missing.png' },
      { type: 'code', x: 120, y: 800, w: 200, size: 32, text: 'echo "a line much wider than its box"' }
    ] },
    { objs: [] }
  ] }));
  const r = run(f, path.join(dir, 'out'));
  assert.equal(r.status, 0, r.stderr);
  const s = r.stdout;
  assert.match(s, /se sale del marco/);
  assert.match(s, /tiene size 12, menos de 24/);
  assert.match(s, /no cabe en alto/);
  assert.match(s, /flecha unida a un id que no existe: nowhere/);
  assert.match(s, /imagen no encontrada \(img\/missing\.png\)/);
  assert.match(s, /más ancho que su w/);
  assert.match(s, /Lámina 2: no tiene objetos/);
  assert.equal(fs.readdirSync(path.join(dir, 'out')).length, 2);
});

test('missing file, invalid JSON, empty lesson and bad options exit with code 1', () => {
  const dir = tmp();
  fs.writeFileSync(path.join(dir, 'bad.json'), '{ not json');
  fs.writeFileSync(path.join(dir, 'empty.json'), JSON.stringify({ app: 'pizarra', v: 2, laminas: [] }));
  const cases = [
    [[path.join(dir, 'nope.json')], /no existe el fichero/],
    [[path.join(dir, 'bad.json')], /JSON no válido/],
    [[path.join(dir, 'empty.json')], /no tiene láminas/],
    [[path.join(dir, 'bad.json'), '--escala', '0'], /--escala/],
    [[path.join(dir, 'bad.json'), '--colour'], /opción desconocida/],
    [[], /uso:/]
  ];
  for (const [args, re] of cases) {
    const r = run(...args);
    assert.equal(r.status, 1, args.join(' '));
    assert.match(r.stderr, re);
  }
});
