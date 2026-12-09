#!/bin/sh
# PhotoZone Sync installer for macOS and Linux. Needs Node 18 or newer.
set -e
BASE="https://cdn.photozonegraphy.com/tools/photozone-sync"
DIR="$HOME/.photozone-sync/bin"
command -v node >/dev/null 2>&1 || { echo "Node 18 or newer is needed first: https://nodejs.org"; exit 1; }
mkdir -p "$DIR" "$HOME/.local/bin"
curl -fsSL "$BASE/photozone-sync.js" -o "$DIR/photozone-sync.js"
want=$(curl -fsSL "$BASE/photozone-sync.js.sha256" | tr -d ' \n')
if command -v sha256sum >/dev/null 2>&1; then got=$(sha256sum "$DIR/photozone-sync.js" | cut -d' ' -f1); else got=$(shasum -a 256 "$DIR/photozone-sync.js" | cut -d' ' -f1); fi
[ "$want" = "$got" ] || { rm -f "$DIR/photozone-sync.js"; echo "The download did not match its checksum. Nothing was installed."; exit 1; }
printf '#!/bin/sh\nexec node "%s/photozone-sync.js" "$@"\n' "$DIR" > "$HOME/.local/bin/photozone-sync"
chmod +x "$HOME/.local/bin/photozone-sync"
echo "Installed. Open a new terminal and run: photozone-sync login"
echo "(If the command is not found, add $HOME/.local/bin to your PATH.)"
