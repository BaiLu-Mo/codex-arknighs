#!/bin/bash

set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd -P)"
NODE="${NODE:-/Applications/ChatGPT.app/Contents/Resources/cua_node/bin/node}"
[ -x "$NODE" ] || { printf 'Codex bundled Node.js was not found: %s\n' "$NODE" >&2; exit 1; }

while IFS= read -r file; do /bin/bash -n "$file"; done < <(
  /usr/bin/find "$ROOT" -type f \( -name '*.sh' -o -name '*.command' \) -print
)
while IFS= read -r file; do "$NODE" --check "$file" >/dev/null; done < <(
  /usr/bin/find "$ROOT/scripts" "$ROOT/assets" -type f \( -name '*.mjs' -o -name '*.js' \) -print
)

PRESET="$ROOT/presets/preset-arknights-all-lives-journey"
for file in theme.json theme.css background.jpg title.png title-suggestions-sprite.png PUBLIC-NOTICE.md; do
  [ -f "$PRESET/$file" ] || { printf 'Missing preset file: %s\n' "$file" >&2; exit 1; }
done

CHECK="$($NODE "$ROOT/scripts/injector.mjs" --check-payload --theme-dir "$PRESET")"
"$NODE" -e '
  const value = JSON.parse(process.argv[1]);
  if (!value.pass || value.themeId !== "preset-arknights-all-lives-journey") process.exit(1);
' "$CHECK"

/usr/bin/grep -F -q 'preset-arknights-all-lives-journey' "$ROOT/scripts/install-dream-skin-macos.sh"
/usr/bin/grep -F -q '[class~="ps-1"]' "$PRESET/theme.css"
/usr/bin/grep -F -q '中开始新聊天' "$PRESET/theme.css"
/usr/bin/grep -F -q 'querySelectorAll('\''main[class*="_MainContentSurface_"]'\'')' "$ROOT/assets/renderer-inject.js"

printf 'PASS: syntax, focused preset payload, default theme, and current Codex DOM compatibility.\n'
