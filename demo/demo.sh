#!/usr/bin/env bash
# Reproduces the README demo: renders the sample lesson to PNG and shows the warnings
# for a lesson with layout mistakes. Needs `npm ci` and `npx playwright install chromium`
# in render/ first. Writes only to a temporary folder of its own (created with mktemp and
# deleted on exit); the output shows that folder as <tmp>.
set -u
cd "$(dirname "$0")/.."
OUT=$(mktemp -d "${TMPDIR:-/tmp}/pizarra-demo.XXXXXX") || exit 1
trap 'rm -rf "$OUT"' EXIT
tidy() { sed "s#$OUT#<tmp>#g"; }

echo '$ node render/laminas-a-png.cjs examples/sample.json <tmp>/sample --hoja'
node render/laminas-a-png.cjs examples/sample.json "$OUT/sample" --hoja 2>&1 | tidy
echo "# (exit code: ${PIPESTATUS[0]})"
echo

cat > "$OUT/draft.json" <<'EOF'
{ "app": "pizarra", "v": 2, "laminas": [ { "objs": [
  { "type": "text", "x": 120, "y": 120, "text": "A title that is far too long for one slide at this size", "size": 96, "bold": true },
  { "type": "box", "id": "a", "x1": 120, "y1": 400, "x2": 520, "y2": 470, "text": "Too much text for such a short box", "size": 40 },
  { "type": "arrow", "from": "a", "to": "b" },
  { "type": "image", "x": 900, "y": 400, "w": 600, "h": 400, "src": "img/missing.png" }
] } ] }
EOF
echo '$ node render/laminas-a-png.cjs <tmp>/draft.json'
node render/laminas-a-png.cjs "$OUT/draft.json" 2>&1 | tidy
echo "# (exit code: ${PIPESTATUS[0]})"
echo

echo '{ "hello": 1 }' > "$OUT/other.json"
echo '$ node render/laminas-a-png.cjs <tmp>/other.json'
node render/laminas-a-png.cjs "$OUT/other.json" 2>&1 | tidy
echo "# (exit code: ${PIPESTATUS[0]})"
