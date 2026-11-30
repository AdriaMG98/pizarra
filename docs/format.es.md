# Formato de lección (v2)

[English](format.md) · **Castellano**

Una lección es un fichero JSON con una lista de láminas 16:9. Lo escribes tú (o un agente) antes
de grabar; la Pizarra lo abre, pasas las láminas con las flechas y pintas encima. Lo que pintas
se guarda en el mismo fichero, dentro de su lámina.

```json
{ "app": "pizarra", "v": 2, "actual": 0, "laminas": [ { "fondo": "oscuro", "objs": [] } ] }
```

- Cada lámina mide **1920 × 1080 unidades**, con el origen arriba a la izquierda. Posiciones y tamaños son números en esas unidades.
- `laminas[i].objs` se pinta **en orden**: el último objeto queda encima.
- `laminas[i].fondo`: `"oscuro"` o ausente (claro). En las oscuras, los colores por nombre cambian solos.
- `actual`: la lámina con la que se abre (usa `0`).
- Al cargar, los objetos sin un `type` válido se **descartan en silencio** y los campos que
  faltan toman su valor por defecto. Si algo no sale, mira primero cómo está escrito el `type`.
  Tipos válidos: `text box code step image line arrow rect ellipse pen`. `pen` es la tinta a mano
  (la escribe la app); `rect` y `ellipse` existen, pero para esquemas usa `box`.
- Un fichero v1 antiguo (`{ "objs": [...] }`, una pizarra infinita) se sigue abriendo, como una sola lámina.

Ejemplos completos: [`examples/muestra.json`](../examples/muestra.json) (5 láminas, todos los
tipos), [`examples/sample.json`](../examples/sample.json) (lo mismo en inglés) y
[`examples/minimal.json`](../examples/minimal.json) (2 láminas).

## Tipos de objeto

Los valores por defecto son los que usa la app si omites el campo.

### text

```json
{ "type": "text", "x": 120, "y": 120, "text": "Título de la lámina", "size": 80, "bold": true, "color": "ink" }
```

`x, y` = esquina superior izquierda. `size` (32), `color` (`ink`), `bold` (peso 600), `w`
(opcional: parte por palabras a ese ancho) y `align` (`left|center|right`, solo con `w`). `\n`
salta de línea. Interlineado 1,25 × size. Sin `w` no hay ajuste.

### box

```json
{ "type": "box", "id": "dns", "x1": 780, "y1": 420, "x2": 1140, "y2": 660, "text": "DNS\nnombre a dirección", "size": 40, "bold": true, "color": "ink", "fill": "acento", "width": 3 }
```

Rectángulo de esquinas redondeadas (radio 12) con el texto centrado en los dos ejes y partido al
ancho interior (ancho − 1,2 × size). Campos: `id` (hace falta si una flecha lo une), `x1 y1 x2
y2`, `text` (''), `size` (32), `color` (`ink`, también el borde), `fill` (opcional), `width` (2,
grosor del borde), `bold`. Con `fill: "acento"` el texto se pinta en `ink`.

### line y arrow

```json
{ "type": "arrow", "from": "navegador", "to": "dns", "color": "ink", "width": 4, "texto": "pregunta" }
```

Con coordenadas libres (`x1 y1 x2 y2`) o **unidas** a objetos con `from` y `to` (ids de
cualquier objeto con `id`): van de centro a centro, recortadas a 8 unidades del borde de cada
objeto, y siguen a las cajas si las mueves en la app. Por defecto: `color` `ink`, `width` 4.
`arrow` lleva punta al final. `texto` es una etiqueta opcional en el punto medio (gris, sobre el
color del papel), de tamaño `size` (32). Un id que no existe da un aviso.

### code

```json
{ "type": "code", "x": 120, "y": 300, "w": 1200, "size": 40, "tema": "oscuro", "text": "# comentario\nnslookup example.com" }
```

Bloque monoespaciado (Geist Mono) con fondo redondeado. `size` (28), `tema` (`oscuro` por
defecto, o `claro`), `w` opcional (ancho de la caja; si no, se ajusta a la línea más larga).
**Sin ajuste de línea**: cada línea tiene que caber. Relleno 0,8 × size, interlineado 1,45 ×
size. Las líneas que empiezan por `#` o `//` salen en gris.

### step

```json
{ "type": "step", "x": 156, "y": 330, "n": 1, "r": 36, "color": "ink" }
```

Círculo relleno con un número. `x, y` = **centro**. `n` (1), `r` (36), `color` (`ink`). El
número sale claro u oscuro según el relleno.

### image

```json
{ "type": "image", "x": 120, "y": 290, "w": 980, "h": 604, "src": "img/terminal.png", "radio": 12 }
```

Encaja la imagen entera (contain, sin recortar) en w × h, centrada, con esquinas de radio
`radio` (12). Por defecto w 400, h 300. `borde` opcional (nombre de color). `src` = ruta
**relativa al `.json`**, URL http(s) o data URL. Formatos: png jpg jpeg gif webp svg. Si el
fichero no está, sale un hueco gris que lo dice y el renderizador avisa. Guarda las imágenes
junto a la lección, en `img/`.

Las imágenes relativas cargan en la app de escritorio y en el renderizador. En una pestaña del
navegador (abriendo `index.html` a pelo) la página no puede leer ficheros junto a la lección y
sale el hueco; ahí usa URLs o data URLs.

## Colores

Usa **nombres** de color en `color`, `fill` y `borde`:

| Nombre | Lámina clara | Lámina oscura | Para |
|---|---|---|---|
| `ink` | #171717 | #EDEDED | texto principal, bordes |
| `gris` | #4D4D4D | #A8A8A8 | subtítulos, etiquetas, notas |
| `suave` | #EBEBEB | #262626 | rellenos discretos |
| `acento` | #E2A47A | #E2A47A | un detalle: el relleno de una caja, una raya, un número |
| `papel` | #FFFFFF | #0A0A0A | el color del fondo |

También acepta hex, pero con nombres las láminas claras y oscuras se leen bien.

## Reglas de composición que funcionan

La app no obliga a ninguna; son lo que mantiene las láminas legibles en vídeo. El renderizador
avisa de las marcadas *(avisa)*.

1. **Una idea por lámina.** Dos ideas, dos láminas.
2. **Márgenes de 120:** objetos dentro de x 120–1800 e y 120–960. *(avisa solo si algo sale del marco de 1920 × 1080)*
3. **Título:** size 72–96, en negrita, en `x: 120, y: 120`. La portada puede llegar a 104 e ir más abajo.
4. **Texto:** nada por debajo de size 32; cuerpo 40–48; etiquetas de flecha 32. *(avisa por debajo de 24)*
5. **Como mucho 6 líneas de texto por lámina** (título aparte) y 4 elementos de lista.
6. **Como mucho 5 cajas** por esquema, y flechas siempre unidas con `from`/`to`. *(avisa si un id no existe)*
7. **Acento dos veces por lámina como mucho**, como relleno o raya; nunca `color: "acento"` en un texto (sobre blanco no se lee).
8. **Código:** ≤ 8 líneas, ≤ 60 caracteres por línea, size 32–40, y `x + w ≤ 1800`. *(avisa si el texto es más ancho que `w`)*
9. **Cajas:** el texto tiene que caber en alto: líneas × size × 1,25 ≤ alto − 0,6 × size. *(avisa)*
10. **Imágenes:** respeta la proporción de la imagen en `w` × `h`, o el contain deja huecos. *(avisa si falta)*
11. **Orden:** portada (oscura) → una lámina por idea → cierre con la conclusión en una frase.

## Avisos del renderizador

`node render/laminas-a-png.cjs leccion.json` imprime una línea por lámina y, al lado, sus avisos.
Nunca cambian el código de salida (0):

| Aviso | Qué significa |
|---|---|
| `se sale del marco` | el objeto sale de la lámina de 1920 × 1080 |
| `tiene size N, menos de 24` | texto demasiado pequeño para leerse en vídeo |
| `no cabe en alto` | el texto de la caja no cabe en su alto |
| `flecha unida a un id que no existe` | `from`/`to` apunta a un id que no está |
| `el texto es más ancho que su w` | una línea de `code` es más ancha que el bloque |
| `imagen no encontrada` | la imagen no está donde dice `src` |
| `no tiene objetos` | lámina vacía |

El código de salida 1 quiere decir que la lección no se pudo leer: fichero inexistente, JSON no
válido, sin láminas o no es un documento de la Pizarra.
