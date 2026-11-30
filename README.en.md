# Pizarra — slides your agent writes, a whiteboard you draw on

[Castellano](README.md) · **English**

![Pizarra with a lesson open and a circle drawn by hand around one box](docs/img/app.png)

## The problem

Explaining something on video takes two things that rarely live in the same tool: clean slides
prepared beforehand, and a pen to point, circle and sketch while you talk. Slide software is
slow to prepare and stiff on camera; a whiteboard app is great for drawing but you start every
recording from a blank page.

And if an AI agent prepares the material, it needs a format it can write and check on its own,
not a presentation file it can only guess at.

## The solution

Pizarra ("whiteboard" in Spanish) is a small desktop app (Electron) built for recording
explanations with OBS or any screen recorder:

- A **lesson** is a plain JSON file of 16:9 slides (1920 × 1080 units): text, boxes, arrows that
  stay connected to their boxes, code blocks, numbered steps and images. Format:
  [`docs/format.md`](docs/format.md).
- You open it, move through the slides with the arrow keys and **draw on top** with a pen, a
  highlighter, lines, arrows, shapes and text. The ink is saved into the same file, in its slide.
- **Draw on screen** (`Ctrl+Alt+P`): a transparent layer over every window, to mark up a browser
  or an editor while you record. A mouse mode (`Ctrl+Alt+O`) keeps the drawing visible while
  clicks go to the windows underneath, and a button saves a screenshot with your drawing to
  the clipboard and to `Pictures/Pizarra`.
- A **renderer** (`render/laminas-a-png.cjs`) turns a lesson into one PNG per slide in headless
  Chromium, with warnings for layout problems (text out of frame, a box too small for its text,
  an arrow to a missing id, a missing image…). That is the loop an agent uses: write the JSON,
  render, read the warnings, look at the PNGs, fix, repeat.

![The five slides of examples/sample.json, as rendered by the renderer](docs/img/sample-sheet.png)

The interface and the renderer's messages are in Spanish. The lesson content can be in any language.

## How it works

- `index.html` is the whole app: canvas, tools, slides. The same page is the normal window, the
  screen layer (`?overlay=1`) and a UI-less mode for the renderer (`?render=1`). It also works
  opened directly in a browser (without the screen layer, the tray or file paths).
- `main.js` is the Electron main process: window, screen layer, tray icon, global shortcuts,
  opening and saving lessons. `preload.js` is the bridge between both.
- `leccion-imagenes.js` reads the images a lesson points to (paths relative to the `.json`) and
  hands them to the page as data URLs. The app and the renderer share it.
- The renderer loads `index.html?render=1` in headless Chromium (Playwright) and dumps each
  slide's canvas, not a screenshot, so the PNG is exactly what the app draws.
- Fonts: Geist and Geist Mono are embedded (`fonts/`, SIL Open Font License).

Side effects, so nothing surprises you:

- The app is single-instance: opening a second lesson sends it to the window already open.
- Closing the window hides it to the tray; quit from the tray menu. The global shortcuts
  `Ctrl+Alt+P` and `Ctrl+Alt+O` are registered while the app runs.
- A lesson opened from disk is **saved back automatically** one second after each change you
  make (opening or moving between slides does not rewrite it). The current board, theme and
  tool are also kept in the app's local storage, so it reopens where you left it.
- Screenshots from the screen layer go to the clipboard and to `Pictures/Pizarra/` in your
  home folder.

## Installation

Needs Node 18 or newer and git.

```bash
git clone https://github.com/AdriaMG98/pizarra.git
cd pizarra
```

**The renderer and the tests** (headless Chromium; the first time it downloads a Chromium build):

```bash
cd render
npm ci
npx playwright install chromium
cd ..
```

If you already have Playwright somewhere, `PIZARRA_PLAYWRIGHT=/path/to/node_modules/playwright`
skips the install.

**The desktop app:**

```bash
npm install
npm start                                  # runs it from the source folder
npm start -- examples/sample.json          # ...and opens a lesson
```

To get a single `Pizarra.exe` (portable, x64) run `npm run dist` **on Windows**; it lands in
`dist/`. Building the Windows executable from Linux needs Wine. The app is developed and used on
Windows; `npm start` runs it wherever Electron runs, but the screen layer depends on transparent
always-on-top windows and screen capture, which on Linux depend on your desktop environment.

**What is tested in this version:** the renderer and the tests (14), and that the desktop app
starts without errors: on Linux, with Electron 33 on a virtual display (Xvfb), it opens
`examples/sample.json`, creates its two windows (the board and the layer) and shows slide 1 with
no console errors. **Not tested in this version:** the screen layer in use (Ctrl+Alt+P /
Ctrl+Alt+O), the tray icon, the capture to `Pictures/Pizarra` and the `Pizarra.exe` from
`npm run dist`.

Without installing anything you can also open `index.html` in a browser: drawing, slides,
opening and downloading lessons work; the screen layer and the automatic save to disk do not.

## Usage

### Recording

1. Open a lesson (`Ctrl+O`, drag a `.json` onto the window, or pass it as an argument).
2. `→` / `←` to move between slides, `0` to fit the slide to the window.
3. Draw: `P` pen, `M` highlighter, `L` line, `A` arrow, `R` rectangle, `O` ellipse, `T` text
   (or double click), `E` eraser (whole strokes), `V` select and move, `H` or hold `Space` to pan.
4. `Ctrl+Alt+P` to draw over any window; `Esc` to leave.

| Keys | Action |
|---|---|
| `←` `→` · `PageUp` `PageDown` · `Home` `End` | previous / next / first / last slide |
| `Ctrl+Z` · `Ctrl+Shift+Z` or `Ctrl+Y` | undo · redo (per slide) |
| `Ctrl+S` · `Ctrl+O` | save · open |
| `Ctrl+D` · `Delete` · `Esc` | duplicate · delete · deselect |
| `F` | fill on/off for shapes |
| mouse wheel · `+` `-` | zoom |
| `Ctrl+Alt+P` · `Ctrl+Alt+O` | screen layer on/off · mouse mode (clicks go through) |

### Rendering

```bash
node render/laminas-a-png.cjs <lesson.json> [output-folder] [--escala N] [--hoja]
```

- Default output: `png-<name>/lamina-01.png…` next to the lesson.
- `--escala 2` gives 3840 × 2160.
- `--hoja` adds `hoja.png`, all slides in a two-column contact sheet with their numbers.
- One line per slide with its path and warnings. Warnings never change the exit code (0);
  a missing or unreadable lesson exits with 1.

### With your agent

Pizarra does not care which agent writes the lesson: Claude Code, Codex, or your own harness
all work the same way, because the interface is a JSON file and a command. Put something like
this in the agent's instructions file (`AGENTS.md`, `CLAUDE.md`…):

```markdown
To prepare slides for a lesson, write a Pizarra lesson (.json) following
<path-to-pizarra>/docs/format.md. Then run
`node <path-to-pizarra>/render/laminas-a-png.cjs <lesson.json> --hoja`,
fix every warning it prints and look at hoja.png before showing it to me.
If the lesson already has my ink (objects of type "pen"), edit only your
objects; never regenerate the file from scratch.
```

## Demo

Real output of [`demo/demo.sh`](demo/demo.sh) (you can run it yourself; it writes only to
a temporary folder of its own, created with `mktemp` and deleted on exit; the output shows it as
`<tmp>`). It renders the sample lesson, then a draft with four mistakes, then a
JSON file that is not a lesson. The lines starting with `#` come from the script.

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

In English, the four warnings say: the title goes out of the frame; the box text does not fit
in its height (100 of 70 units); the arrow points at an id that does not exist (`b`); the image
was not found.

## Tests

```bash
npm test
```

Runs 14 tests with Node's test runner: the image and file helpers, the renderer end to end
(the three example lessons, `--escala`, `--hoja`, every warning and every error exit) and the
app itself in headless Chromium (opening a lesson, moving between slides, drawing, undo and
redo, adding a slide, and getting it all back after a reload). They need the renderer
installed (see Installation); they do not need Electron.

## Verify the install

From the repo folder, after installing the renderer:

```bash
npm test 2>&1 | grep -E '^# (pass|fail)'
# # pass 14
# # fail 0
T=$(mktemp -d)
node render/laminas-a-png.cjs examples/sample.json "$T" --hoja
# <T>/lamina-01.png
# ... (five slides, no AVISOS)
# <T>/hoja.png
ls "$T" | wc -l
# 6
```

Open `$T/hoja.png`: it should look like the contact sheet above. Remove the folder with
`rm -r "$T"`.

Rather have your agent install it? A step-by-step guide for Claude Code, Codex and other agents
is coming soon at [adriamartinez.es](https://adriamartinez.es).

## License

MIT. See [LICENSE](LICENSE). Made by Adrià Martínez.
The Geist fonts in `fonts/` are © Vercel, under the SIL Open Font License ([`fonts/LICENSE-geist.txt`](fonts/LICENSE-geist.txt)).
