const { contextBridge, ipcRenderer, webUtils } = require('electron');

contextBridge.exposeInMainWorld('pizarra', {
  pintarEnPantalla: () => ipcRenderer.send('overlay:toggle'),
  cerrarCapa: () => ipcRenderer.send('overlay:hide'),
  modoRaton: v => ipcRenderer.send('overlay:passthrough', v),
  ignorar: v => ipcRenderer.send('overlay:ignore', v),
  capturar: () => ipcRenderer.invoke('overlay:capture'),
  guardarCaptura: dataUrl => ipcRenderer.invoke('captura:guardar', dataUrl),
  leccionInicial: () => ipcRenderer.invoke('leccion:inicial'),
  dialogoAbrir: () => ipcRenderer.invoke('leccion:dialogo-abrir'),
  abrirRuta: ruta => ipcRenderer.invoke('leccion:abrir-ruta', ruta),
  reabrir: ruta => ipcRenderer.invoke('leccion:reabrir', ruta),
  guardar: (ruta, texto) => ipcRenderer.invoke('leccion:guardar', ruta, texto),
  guardarComo: (texto, sugerido) => ipcRenderer.invoke('leccion:guardar-como', texto, sugerido),
  rutaDe: file => { try { return webUtils.getPathForFile(file) || ''; } catch { return ''; } },
  vaciado: () => ipcRenderer.send('leccion:vaciado'),
  on: (canal, fn) => ipcRenderer.on(canal, (_e, ...a) => fn(...a))
});
