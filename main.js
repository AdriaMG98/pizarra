// Pizarra — proceso principal de Electron.
// Dos ventanas: la pizarra normal y una capa transparente a pantalla completa para pintar encima de todo.
const { app, BrowserWindow, globalShortcut, Tray, Menu, ipcMain, screen, desktopCapturer, nativeImage, clipboard, Notification, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const { imagenesDe, rutaDeArgv, escribirAtomico } = require('./leccion-imagenes.js');

const ATAJO_PINTAR = 'CommandOrControl+Alt+P';
const ATAJO_RATON = 'CommandOrControl+Alt+O';
const ICONO = path.join(__dirname, 'icon.png');
const PRELOAD = path.join(__dirname, 'preload.js');

if (!app.requestSingleInstanceLock()) app.quit();
app.setAppUserModelId('Pizarra');

let inicial = rutaDeArgv(process.argv, process.cwd()); // lección pasada como argumento al arrancar
let win = null, overlay = null, tray = null, saliendo = false, raton = false, avisado = false, ventanaEstaba = false;

function crearVentana() {
  win = new BrowserWindow({
    width: 1280, height: 820, minWidth: 480, minHeight: 360,
    title: 'Pizarra', icon: ICONO, show: false, autoHideMenuBar: true,
    backgroundColor: '#EBEBEB',
    webPreferences: { preload: PRELOAD }
  });
  win.setMenu(null);
  win.loadFile('index.html');
  win.once('ready-to-show', () => win.show());
  win.on('close', e => {
    if (saliendo) return;
    e.preventDefault();
    win.hide();
    if (!avisado && Notification.isSupported()) {
      avisado = true;
      new Notification({ title: 'Pizarra sigue abierta', body: 'Está en la bandeja. Ctrl+Alt+P para pintar en pantalla; clic derecho en el icono para salir.', icon: ICONO }).show();
    }
  });
}

function crearCapa() {
  overlay = new BrowserWindow({
    show: false, frame: false, transparent: true, backgroundColor: '#00000000',
    resizable: false, movable: false, minimizable: false, maximizable: false, fullscreenable: false,
    skipTaskbar: true, hasShadow: false, alwaysOnTop: true, icon: ICONO,
    webPreferences: { preload: PRELOAD, backgroundThrottling: false }
  });
  overlay.setAlwaysOnTop(true, 'screen-saver');
  overlay.loadFile('index.html', { query: { overlay: '1' } });
  overlay.on('close', e => { if (!saliendo) { e.preventDefault(); ocultarCapa(); } });
}

function mostrarVentana() {
  if (!win) return;
  if (win.isMinimized()) win.restore();
  win.show(); win.focus();
}

function mostrarCapa() {
  // la pizarra se aparta para dejar ver la pantalla; vuelve al cerrar la capa
  ventanaEstaba = !!win && win.isVisible() && !win.isMinimized();
  if (ventanaEstaba) win.hide();
  const d = screen.getDisplayNearestPoint(screen.getCursorScreenPoint());
  overlay.setBounds(d.bounds);
  overlay.show();
  ponerRaton(false);
  overlay.webContents.send('overlay:shown');
}
function ocultarCapa() {
  if (!overlay || !overlay.isVisible()) return;
  overlay.hide();
  if (ventanaEstaba) { ventanaEstaba = false; win.show(); }
}
function alternarCapa() { overlay.isVisible() ? ocultarCapa() : mostrarCapa(); }

// Modo ratón: lo pintado sigue visible pero los clics pasan a las ventanas de debajo.
function ponerRaton(v) {
  raton = v;
  overlay.setIgnoreMouseEvents(v, { forward: true });
  overlay.webContents.send('overlay:passthrough', v);
  if (!v) overlay.focus();
}

function crearBandeja() {
  tray = new Tray(nativeImage.createFromPath(ICONO).resize({ width: 16, height: 16 }));
  tray.setToolTip('Pizarra');
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Abrir pizarra', click: mostrarVentana },
    { label: 'Pintar en pantalla    Ctrl+Alt+P', click: alternarCapa },
    { type: 'separator' },
    { label: 'Salir', click: () => { saliendo = true; app.quit(); } }
  ]));
  tray.on('click', mostrarVentana);
}

ipcMain.on('overlay:toggle', alternarCapa);
ipcMain.on('overlay:hide', ocultarCapa);
ipcMain.on('overlay:passthrough', (_e, v) => { if (overlay.isVisible()) ponerRaton(!!v); });
// Con el modo ratón activo, la barra de herramientas tiene que seguir recibiendo clics.
ipcMain.on('overlay:ignore', (_e, v) => { if (raton) overlay.setIgnoreMouseEvents(!!v, { forward: true }); });

ipcMain.handle('overlay:capture', async () => {
  const d = screen.getDisplayMatching(overlay.getBounds());
  overlay.hide();
  await new Promise(r => setTimeout(r, 180));
  try {
    const size = { width: Math.round(d.size.width * d.scaleFactor), height: Math.round(d.size.height * d.scaleFactor) };
    const fuentes = await desktopCapturer.getSources({ types: ['screen'], thumbnailSize: size });
    const f = fuentes.find(s => s.display_id === String(d.id)) || fuentes[0];
    return f ? f.thumbnail.toDataURL() : null;
  } catch {
    return null;
  } finally {
    overlay.show();
    ponerRaton(raton);
  }
});

ipcMain.handle('captura:guardar', async (_e, dataUrl) => {
  try {
    const img = nativeImage.createFromDataURL(dataUrl);
    clipboard.writeImage(img);
    const dir = path.join(app.getPath('pictures'), 'Pizarra');
    fs.mkdirSync(dir, { recursive: true });
    const nombre = 'captura-' + new Date().toISOString().slice(0, 19).replace(/[T:]/g, '-') + '.png';
    const ruta = path.join(dir, nombre);
    fs.writeFileSync(ruta, img.toPNG());
    return ruta;
  } catch {
    return null;
  }
});

/* ---------- lecciones (.json) ---------- */
function leer(ruta) { // {texto, ruta, imagenes}; lanza si no se puede leer
  const texto = fs.readFileSync(ruta, 'utf8');
  let imagenes = {};
  try { imagenes = imagenesDe(JSON.parse(texto), path.dirname(ruta)); } catch { /* el renderer avisa del JSON roto */ }
  return { texto, ruta, imagenes };
}
const intentar = f => { try { return f(); } catch (e) { return { error: e.message }; } };
function abrirEnVentana(ruta) {
  if (!win) return;
  const p = intentar(() => leer(ruta));
  if (p.error) p.ruta = ruta;
  win.webContents.send('leccion:abrir', p);
}

ipcMain.handle('leccion:inicial', () => { // la lección del argumento, una sola vez
  const r = inicial; inicial = null;
  return r ? intentar(() => leer(r)) : null;
});
ipcMain.handle('leccion:dialogo-abrir', async () => {
  const r = await dialog.showOpenDialog(win, { title: 'Abrir lección', filters: [{ name: 'Pizarra', extensions: ['json'] }], properties: ['openFile'] });
  return r.canceled || !r.filePaths[0] ? null : intentar(() => leer(r.filePaths[0]));
});
ipcMain.handle('leccion:abrir-ruta', (_e, ruta) => intentar(() => leer(String(ruta))));
ipcMain.handle('leccion:reabrir', (_e, ruta) => { try { return leer(String(ruta)); } catch { return null; } }); // sin error: la ruta guardada puede haber desaparecido
ipcMain.handle('leccion:guardar', (_e, ruta, texto) => intentar(() => { escribirAtomico(String(ruta), String(texto)); return { ok: true }; }));
ipcMain.handle('leccion:guardar-como', async (_e, texto, sugerido) => {
  const r = await dialog.showSaveDialog(win, { title: 'Guardar lección', defaultPath: String(sugerido || 'leccion.json'), filters: [{ name: 'Pizarra', extensions: ['json'] }] });
  if (r.canceled || !r.filePath) return null;
  return intentar(() => { escribirAtomico(r.filePath, String(texto)); return { ok: true, ruta: r.filePath }; });
});

app.on('second-instance', (_e, argv, cwd) => {
  mostrarVentana();
  const r = rutaDeArgv(argv, cwd);
  if (r) abrirEnVentana(r);
});
let vaciado = false;
function vaciar() { // pide al renderer que guarde lo pendiente y espera su confirmación (tope 2 s)
  return new Promise(res => {
    const t = setTimeout(res, 2000);
    ipcMain.once('leccion:vaciado', () => { clearTimeout(t); res(); });
    try { win.webContents.send('leccion:vaciar'); } catch { clearTimeout(t); res(); }
  });
}
app.on('before-quit', e => {
  saliendo = true;
  if (vaciado || !win || win.isDestroyed()) return;
  e.preventDefault(); vaciado = true;
  vaciar().finally(() => app.quit());
});
app.on('will-quit', () => globalShortcut.unregisterAll());

app.whenReady().then(() => {
  crearVentana();
  crearCapa();
  crearBandeja();
  globalShortcut.register(ATAJO_PINTAR, alternarCapa);
  globalShortcut.register(ATAJO_RATON, () => { if (overlay.isVisible()) ponerRaton(!raton); });
});
