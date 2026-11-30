// Unit tests for leccion-imagenes.js (no browser needed).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { imagenesDe, rutaDeArgv, escribirAtomico } = require('../leccion-imagenes.js');

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'pizarra-test-'));
const PNG_1PX = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64');

test('imagenesDe: relative images become data URLs, resolved against the lesson folder', () => {
  const dir = tmp();
  fs.mkdirSync(path.join(dir, 'img'));
  fs.writeFileSync(path.join(dir, 'img', 'a.png'), PNG_1PX);
  const doc = { app: 'pizarra', v: 2, laminas: [
    { objs: [{ type: 'image', src: 'img/a.png' }, { type: 'text', text: 'x' }] },
    { objs: [{ type: 'image', src: 'img/a.png' }] }
  ] };
  const out = imagenesDe(doc, dir);
  assert.deepEqual(Object.keys(out), ['img/a.png']);
  assert.equal(out['img/a.png'], 'data:image/png;base64,' + PNG_1PX.toString('base64'));
});

test('imagenesDe: skips URLs, data URLs, unknown extensions and missing files', () => {
  const dir = tmp();
  const doc = { v: 2, laminas: [{ objs: [
    { type: 'image', src: 'https://example.com/a.png' },
    { type: 'image', src: 'data:image/png;base64,AAAA' },
    { type: 'image', src: 'notes.txt' },
    { type: 'image', src: 'img/missing.png' },
    { type: 'image' },
    null
  ] }] };
  assert.deepEqual(imagenesDe(doc, dir), {});
});

test('imagenesDe: accepts the old single-board format {objs: [...]}', () => {
  const dir = tmp();
  fs.writeFileSync(path.join(dir, 'b.jpg'), PNG_1PX);
  const out = imagenesDe({ objs: [{ type: 'image', src: 'b.jpg' }] }, dir);
  assert.ok(out['b.jpg'].startsWith('data:image/jpeg;base64,'));
});

test('imagenesDe: tolerates empty or broken documents', () => {
  assert.deepEqual(imagenesDe(null, '.'), {});
  assert.deepEqual(imagenesDe({ laminas: [null, { objs: 'no' }] }, '.'), {});
});

test('rutaDeArgv: first .json argument, skipping flags and «.»', () => {
  assert.equal(rutaDeArgv(['electron', '.', '--flag', 'lesson.json'], '/work'), path.resolve('/work', 'lesson.json'));
  assert.equal(rutaDeArgv(['Pizarra.exe', '/abs/LESSON.JSON'], '/work'), '/abs/LESSON.JSON');
  assert.equal(rutaDeArgv(['electron', '.', 'notes.txt'], '/work'), null);
  assert.equal(rutaDeArgv([], '/work'), null);
  assert.equal(rutaDeArgv(undefined, '/work'), null);
});

test('escribirAtomico: writes the file and leaves no temporary file behind', () => {
  const dir = tmp();
  const f = path.join(dir, 'lesson.json');
  fs.writeFileSync(f, 'old');
  escribirAtomico(f, '{"v":2}');
  assert.equal(fs.readFileSync(f, 'utf8'), '{"v":2}');
  assert.deepEqual(fs.readdirSync(dir), ['lesson.json']);
});

test('escribirAtomico: on failure it throws and cleans up the temporary file', () => {
  const dir = tmp();
  const target = path.join(dir, 'is-a-folder');
  fs.mkdirSync(target);
  fs.writeFileSync(path.join(target, 'keep'), 'x'); // rename onto a non-empty folder fails
  assert.throws(() => escribirAtomico(target, 'data'));
  assert.deepEqual(fs.readdirSync(dir), ['is-a-folder']);
});
