# Lesson format (v2)

**English** · [Castellano](format.es.md)

A lesson is one JSON file with a list of 16:9 slides. You (or an agent) write it before
recording; Pizarra opens it, you move through the slides with the arrow keys and draw on top.
The ink you draw is saved back into the same file, inside its slide.

Field names are in Spanish because the app is: `laminas` = slides, `objs` = objects,
`fondo` = background, `texto` = label, `tema` = theme, `radio` = corner radius, `borde` = border.

```json
{ "app": "pizarra", "v": 2, "actual": 0, "laminas": [ { "fondo": "oscuro", "objs": [] } ] }
```

- Every slide is **1920 × 1080 units**, origin at the top left. All positions and sizes are numbers in those units.
- `laminas[i].objs` is drawn **in order**: the last object ends up on top.
- `laminas[i].fondo`: `"oscuro"` (dark) or absent (light). Named colours switch automatically on dark slides.
- `actual`: the slide the lesson opens on (use `0`).
- When a lesson is loaded, objects without a valid `type` are **silently dropped** and missing
  fields get their defaults. If something does not show up, check the spelling of `type` first.
  Valid types: `text box code step image line arrow rect ellipse pen`. `pen` is hand-drawn ink
  (the app writes it); `rect` and `ellipse` exist, but for diagrams use `box`.
- An old v1 file (`{ "objs": [...] }`, one infinite board) still opens, as a single slide.

Complete examples: [`examples/sample.json`](../examples/sample.json) (5 slides, every object
type), [`examples/muestra.json`](../examples/muestra.json) (the same in Spanish) and
[`examples/minimal.json`](../examples/minimal.json) (2 slides).

## Object types

Defaults are what the app uses when you leave a field out.

### text

```json
{ "type": "text", "x": 120, "y": 120, "text": "Slide title", "size": 80, "bold": true, "color": "ink" }
```

`x, y` = top-left corner. `size` (32), `color` (`ink`), `bold` (weight 600), `w` (optional:
wraps by words at that width) and `align` (`left|center|right`, only with `w`). `\n` breaks the
line. Line height is 1.25 × size. Without `w` there is no wrapping.

### box

```json
{ "type": "box", "id": "dns", "x1": 780, "y1": 420, "x2": 1140, "y2": 660, "text": "DNS\nname to address", "size": 40, "bold": true, "color": "ink", "fill": "acento", "width": 3 }
```

Rounded rectangle (radius 12) with its text centred both ways and wrapped to the inner width
(width − 1.2 × size). Fields: `id` (needed if an arrow connects to it), `x1 y1 x2 y2`, `text`
(''), `size` (32), `color` (`ink`, also the border), `fill` (optional), `width` (2, border
thickness), `bold`. With `fill: "acento"` the text is drawn in `ink`.

### line and arrow

```json
{ "type": "arrow", "from": "browser", "to": "dns", "color": "ink", "width": 4, "texto": "asks" }
```

Either free coordinates (`x1 y1 x2 y2`) or **connected** to objects with `from` and `to` (ids
of any object with an `id`): they go centre to centre, clipped 8 units outside each object, and
follow the boxes if you move them in the app. Defaults: `color` `ink`, `width` 4. `arrow` has a
head at the end. `texto` is an optional label at the midpoint (grey, on the paper colour), with
size `size` (32). An id that does not exist produces a warning.

### code

```json
{ "type": "code", "x": 120, "y": 300, "w": 1200, "size": 40, "tema": "oscuro", "text": "# comment\nnslookup example.com" }
```

Monospaced block (Geist Mono) on a rounded background. `size` (28), `tema` (`oscuro` by default,
or `claro`), `w` optional (box width; otherwise it fits the longest line). **No wrapping**: every
line has to fit. Padding 0.8 × size, line height 1.45 × size. Lines starting with `#` or `//`
are drawn in grey.

### step

```json
{ "type": "step", "x": 156, "y": 330, "n": 1, "r": 36, "color": "ink" }
```

Filled circle with a number. `x, y` = **centre**. `n` (1), `r` (36), `color` (`ink`). The digit
is light or dark depending on the fill.

### image

```json
{ "type": "image", "x": 120, "y": 290, "w": 980, "h": 604, "src": "img/terminal.png", "radio": 12 }
```

Fits the whole image (contain, no cropping) inside w × h, centred, with corner radius `radio`
(12). Defaults w 400, h 300. `borde` optional (a colour name). `src` = path **relative to the
`.json`**, an http(s) URL or a data URL. Formats: png jpg jpeg gif webp svg. If the file is
missing, a grey placeholder says so and the renderer warns. Keep images next to the lesson, in `img/`.

Relative images load in the desktop app and in the renderer. In a plain browser tab
(`index.html` opened directly) the page cannot read files next to the lesson, so they show the
placeholder; use URLs or data URLs there.

## Colours

Use colour **names** in `color`, `fill` and `borde`:

| Name | Light slide | Dark slide | For |
|---|---|---|---|
| `ink` | #171717 | #EDEDED | main text, borders |
| `gris` | #4D4D4D | #A8A8A8 | subtitles, labels, notes |
| `suave` | #EBEBEB | #262626 | quiet fills |
| `acento` | #E2A47A | #E2A47A | one highlight: a box fill, a rule, a number |
| `papel` | #FFFFFF | #0A0A0A | the background colour |

Hex values are accepted too, but names keep light and dark slides readable.

## Layout rules that work

None of these is enforced by the app; they are what keeps slides readable on video. The renderer
warns about the ones marked *(warned)*.

1. **One idea per slide.** Two ideas, two slides.
2. **Margins of 120:** keep objects inside x 120–1800 and y 120–960. *(warned only when something leaves the 1920 × 1080 frame)*
3. **Title:** size 72–96, bold, at `x: 120, y: 120`. A cover can go up to 104 and sit lower.
4. **Text:** nothing under size 32; body 40–48; arrow labels 32. *(warned under 24)*
5. **At most 6 lines of text per slide** (title apart) and 4 list items.
6. **At most 5 boxes** per diagram, and arrows always connected with `from`/`to`. *(warned when an id does not exist)*
7. **Accent at most twice per slide**, as a fill or a rule; never `color: "acento"` on text (it does not read on white).
8. **Code:** ≤ 8 lines, ≤ 60 characters per line, size 32–40, and `x + w ≤ 1800`. *(warned when the text is wider than `w`)*
9. **Boxes:** the text must fit in height: lines × size × 1.25 ≤ height − 0.6 × size. *(warned)*
10. **Images:** keep the proportions of the picture in `w` × `h`, or contain leaves gaps. *(warned when missing)*
11. **Order:** cover (dark) → one slide per idea → a closing slide with the conclusion in one sentence.

## Renderer warnings

`node render/laminas-a-png.cjs lesson.json` prints one line per slide, followed by its warnings
(in Spanish, as the app). They never change the exit code (0):

| Warning | Meaning |
|---|---|
| `se sale del marco` | the object goes outside the 1920 × 1080 slide |
| `tiene size N, menos de 24` | text too small to read on video |
| `no cabe en alto` | the box text does not fit in the box height |
| `flecha unida a un id que no existe` | `from`/`to` points at a missing id |
| `el texto es más ancho que su w` | a `code` line is wider than the block |
| `imagen no encontrada` | the image file is not where `src` says |
| `no tiene objetos` | empty slide |

Exit code 1 means the lesson could not be read at all: missing file, invalid JSON, no slides, or
not a Pizarra document.
