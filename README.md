# Pizarra — láminas que escribe tu agente, una pizarra en la que pintas tú

**Castellano** · [English](README.en.md)

![La Pizarra con una lección abierta y un círculo pintado a mano alrededor de una caja](docs/img/app.png)

## El problema

Explicar algo en vídeo pide dos cosas que casi nunca están en la misma herramienta: láminas
limpias preparadas antes, y un lápiz para señalar, rodear y dibujar mientras hablas. Un programa
de diapositivas es lento de preparar y rígido delante de la cámara; una app de pizarra es
estupenda para pintar, pero cada grabación empieza en una página en blanco.

Y si el material lo prepara un agente de IA, necesita un formato que pueda escribir y comprobar
solo, no un fichero de presentación que solo puede adivinar.

## La solución

La Pizarra es una app de escritorio pequeña (Electron) pensada para grabar explicaciones con OBS
o cualquier grabador de pantalla:

- Una **lección** es un fichero JSON de láminas 16:9 (1920 × 1080 unidades): textos, cajas,
  flechas que siguen unidas a sus cajas, bloques de código, pasos numerados e imágenes. Formato:
  [`docs/format.es.md`](docs/format.es.md).
- La abres, pasas las láminas con las flechas del teclado y **pintas encima** con lápiz,
  subrayador, líneas, flechas, formas y texto. La tinta se guarda en el mismo fichero, en su lámina.
- **Pintar en pantalla** (`Ctrl+Alt+P`): una capa transparente sobre todas las ventanas, para
  marcar un navegador o un editor mientras grabas. El modo ratón (`Ctrl+Alt+O`) deja visible lo
  pintado mientras los clics van a las ventanas de debajo, y un botón guarda una captura con tu
  dibujo en el portapapeles y en `Imágenes/Pizarra`.
- Un **renderizador** (`render/laminas-a-png.cjs`) convierte una lección en un PNG por lámina con
  Chromium headless, con avisos de composición (texto fuera del marco, una caja pequeña para su
  texto, una flecha a un id que no existe, una imagen que falta…). Ese es el bucle de un agente:
  escribir el JSON, renderizar, leer los avisos, mirar los PNG, corregir y repetir.

![Las cinco láminas de examples/sample.json, tal como las saca el renderizador](docs/img/sample-sheet.png)

La interfaz y los mensajes del renderizador están en castellano. El contenido de las lecciones
puede ir en cualquier idioma.

## Cómo funciona

- `index.html` es toda la app: lienzo, herramientas y láminas. La misma página sirve para la
  ventana normal, la capa de pantalla (`?overlay=1`) y un modo sin interfaz para el renderizador
  (`?render=1`). También funciona abierta directamente en un navegador (sin capa, sin bandeja y
  sin rutas de fichero).
- `main.js` es el proceso principal de Electron: ventana, capa de pantalla, icono en la bandeja,
  atajos globales, abrir y guardar lecciones. `preload.js` es el puente entre los dos.
- `leccion-imagenes.js` lee las imágenes a las que apunta una lección (rutas relativas al
  `.json`) y se las pasa a la página como data URLs. Lo comparten la app y el renderizador.
- El renderizador carga `index.html?render=1` en Chromium headless (Playwright) y vuelca el
  lienzo de cada lámina, no una captura: el PNG es exactamente lo que pinta la app.
- Tipografías: Geist y Geist Mono van incrustadas (`fonts/`, licencia SIL Open Font).

Efectos laterales, para que nada te pille por sorpresa:

- La app es de instancia única: abrir una segunda lección la manda a la ventana que ya está abierta.
- Cerrar la ventana la esconde en la bandeja; se sale desde el menú de la bandeja. Mientras la
  app está abierta tiene registrados los atajos globales `Ctrl+Alt+P` y `Ctrl+Alt+O`.
- Una lección abierta desde el disco **se guarda sola** un segundo después de cada cambio que
  hagas (abrirla o pasar láminas no la reescribe). La pizarra actual, el tema y la herramienta
  se guardan también en el almacenamiento local de la app, y al volver a abrirla sigue donde la dejaste.
- Las capturas de la capa de pantalla van al portapapeles y a `Imágenes/Pizarra/` de tu carpeta personal.

## Instalación

Necesitas Node 18 o superior y git.

```bash
git clone https://github.com/AdriaMG98/pizarra.git
cd pizarra
```

**El renderizador y las pruebas** (Chromium headless; la primera vez descarga un Chromium):

```bash
cd render
npm ci
npx playwright install chromium
cd ..
```

Si ya tienes Playwright en otro sitio, `PIZARRA_PLAYWRIGHT=/ruta/a/node_modules/playwright` te
ahorra la instalación.

**La app de escritorio:**

```bash
npm install
npm start                                  # la arranca desde la carpeta del código
npm start -- examples/muestra.json         # ...y abre una lección
```

Para tener un único `Pizarra.exe` (portable, x64), ejecuta `npm run dist` **en Windows**; queda en
`dist/`. Compilar el ejecutable de Windows desde Linux necesita Wine. La app se desarrolla y se
usa en Windows; `npm start` la arranca donde funcione Electron, pero la capa de pantalla depende
de ventanas transparentes siempre encima y de la captura de pantalla, que en Linux dependen de
tu escritorio.

**Qué está probado en esta versión:** el renderizador y las pruebas (14), y que la app de
escritorio arranca sin errores: en Linux, con Electron 33 sobre una pantalla virtual (Xvfb), abre
`examples/sample.json`, crea sus dos ventanas (la pizarra y la capa) y muestra la lámina 1 sin
errores en la consola. **No se ha probado en esta versión:** la capa de pantalla en uso
(Ctrl+Alt+P / Ctrl+Alt+O), el icono de la bandeja, la captura a `Pictures/Pizarra` ni el
`Pizarra.exe` de `npm run dist`.

Sin instalar nada también puedes abrir `index.html` en un navegador: pintar, las láminas, abrir
y descargar lecciones funcionan; la capa de pantalla y el guardado automático en disco, no.

## Cómo se usa

### Grabando

1. Abre una lección (`Ctrl+O`, arrastra un `.json` a la ventana o pásalo como argumento).
2. `→` / `←` para cambiar de lámina, `0` para encuadrar la lámina en la ventana.
3. Pinta: `P` lápiz, `M` subrayador, `L` línea, `A` flecha, `R` rectángulo, `O` elipse, `T`
   texto (o doble clic), `E` goma (borra trazos enteros), `V` seleccionar y mover, `H` o mantener
   `Espacio` para desplazarte.
4. `Ctrl+Alt+P` para pintar sobre cualquier ventana; `Esc` para salir.

| Teclas | Acción |
|---|---|
| `←` `→` · `RePág` `AvPág` · `Inicio` `Fin` | lámina anterior / siguiente / primera / última |
| `Ctrl+Z` · `Ctrl+Shift+Z` o `Ctrl+Y` | deshacer · rehacer (por lámina) |
| `Ctrl+S` · `Ctrl+O` | guardar · abrir |
| `Ctrl+D` · `Supr` · `Esc` | duplicar · borrar · quitar la selección |
| `F` | relleno sí/no en las formas |
| rueda del ratón · `+` `-` | zoom |
| `Ctrl+Alt+P` · `Ctrl+Alt+O` | capa de pantalla sí/no · modo ratón (los clics pasan) |

### Renderizando

```bash
node render/laminas-a-png.cjs <leccion.json> [carpeta-de-salida] [--escala N] [--hoja]
```

- Salida por defecto: `png-<nombre>/lamina-01.png…` junto a la lección.
- `--escala 2` da 3840 × 2160.
- `--hoja` añade `hoja.png`: todas las láminas en una rejilla de dos columnas, con su número.
- Una línea por lámina con su ruta y sus avisos. Los avisos nunca cambian el código de salida
  (0); una lección que no existe o no se puede leer sale con 1.

### Con tu agente

A la Pizarra le da igual qué agente escriba la lección: Claude Code, Codex o tu propio arnés
funcionan igual, porque la interfaz es un fichero JSON y un comando. Pon algo así en el fichero
de instrucciones del agente (`AGENTS.md`, `CLAUDE.md`…):

```markdown
Para preparar láminas de una lección, escribe una lección de la Pizarra (.json)
siguiendo <ruta-a-pizarra>/docs/format.es.md. Después ejecuta
`node <ruta-a-pizarra>/render/laminas-a-png.cjs <leccion.json> --hoja`,
corrige todos los avisos que imprima y mira hoja.png antes de enseñármela.
Si la lección ya tiene mi tinta (objetos de tipo "pen"), edita solo tus
objetos; no regeneres el fichero desde cero.
```

## Demostración

Salida real de [`demo/demo.sh`](demo/demo.sh) (puedes ejecutarlo tú; solo escribe en
una carpeta temporal propia, que crea con `mktemp` y borra al salir; en la salida aparece como
`<tmp>`). Renderiza la lección de ejemplo, después un borrador con cuatro errores y
por último un JSON que no es una lección. Las líneas que empiezan por `#` son del guion.

```text
$ node render/laminas-a-png.cjs examples/sample.json <tmp>/sample --hoja
<tmp>/sample/lamina-01.png
<tmp>/sample/lamina-02.png
<tmp>/sample/lamina-03.png
<tmp>/sample/lamina-04.png
<tmp>/sample/lamina-05.png
<tmp>/sample/hoja.png
# (exit code: 0)

$ node render/laminas-a-png.cjs <tmp>/draft.json
<tmp>/png-draft/lamina-01.png  AVISOS: Lámina 1: text (A title that is far too lon…) se sale del marco | Lámina 1: el texto de la caja "Too much text for such a sh…" no cabe en alto (100 de 70) | Lámina 1: flecha unida a un id que no existe: b | Lámina 1: imagen no encontrada (img/missing.png)
# (exit code: 0)

$ node render/laminas-a-png.cjs <tmp>/other.json
Error: la lección no es una pizarra válida (formato v2: {"app":"pizarra","v":2,"laminas":[{"objs":[…]}]}): <tmp>/other.json
# (exit code: 1)
```

## Pruebas

```bash
npm test
```

Ejecuta 14 pruebas con el runner de Node: las funciones de imágenes y ficheros, el renderizador
de punta a punta (las tres lecciones de ejemplo, `--escala`, `--hoja`, cada aviso y cada salida
con error) y la propia app en Chromium headless (abrir una lección, pasar láminas, pintar,
deshacer y rehacer, añadir una lámina y recuperarlo todo tras recargar). Necesitan el
renderizador instalado (ver Instalación); no necesitan Electron.

## Comprobar la instalación

Desde la carpeta del repo, con el renderizador instalado:

```bash
npm test 2>&1 | grep -E '^# (pass|fail)'
# # pass 14
# # fail 0
T=$(mktemp -d)
node render/laminas-a-png.cjs examples/muestra.json "$T" --hoja
# <T>/lamina-01.png
# ... (cinco láminas, sin AVISOS)
# <T>/hoja.png
ls "$T" | wc -l
# 6
```

Abre `$T/hoja.png`: tiene que parecerse a la rejilla de arriba. Borra la carpeta con `rm -r "$T"`.

¿Prefieres que lo instale tu agente? En [adriamartinez.es](https://adriamartinez.es) hay una guía
paso a paso para Claude Code, Codex y otros agentes (próximamente).

## Licencia

MIT. Ver [LICENSE](LICENSE). Hecho por Adrià Martínez.
Las tipografías Geist de `fonts/` son © Vercel, con licencia SIL Open Font ([`fonts/LICENSE-geist.txt`](fonts/LICENSE-geist.txt)).
