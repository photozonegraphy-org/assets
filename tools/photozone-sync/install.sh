#!/bin/sh
# PhotoZone Sync installer for macOS and Linux. Needs Node 18 or newer.
set -e
BASE="https://cdn.photozonegraphy.com/tools/photozone-sync"
DIR="$HOME/.photozone-sync/bin"
command -v node >/dev/null 2>&1 || { echo "Node 18 or newer is needed first: https://nodejs.org"; exit 1; }
node -e 'process.exit(Number(process.versions.node.split(".")[0]) >= 18 ? 0 : 1)' || { echo "Your Node is too old ($(node -v)). Install Node 18 or newer: https://nodejs.org"; exit 1; }
mkdir -p "$DIR" "$HOME/.local/bin"
curl -fsSL "$BASE/photozone-sync.js" -o "$DIR/photozone-sync.js"
# the checksum comes from the main website, not from the CDN that holds the program: a changed CDN file can then not pass
want=$(curl -fsSL "https://photozonegraphy.com/tools/photozone-sync.sha256" | tr -d ' \n')
[ ${#want} -eq 64 ] || { rm -f "$DIR/photozone-sync.js"; echo "Could not read the checksum from photozonegraphy.com. Nothing was installed."; exit 1; }
if command -v sha256sum >/dev/null 2>&1; then got=$(sha256sum "$DIR/photozone-sync.js" | cut -d' ' -f1); else got=$(shasum -a 256 "$DIR/photozone-sync.js" | cut -d' ' -f1); fi
[ "$want" = "$got" ] || { rm -f "$DIR/photozone-sync.js"; echo "The download did not match its checksum. Nothing was installed."; exit 1; }
printf '#!/bin/sh\nexec node "%s/photozone-sync.js" "$@"\n' "$DIR" > "$HOME/.local/bin/photozone-sync"
chmod +x "$HOME/.local/bin/photozone-sync"
# macOS (zsh) and many Linux shells do not have ~/.local/bin on the PATH: add it once, to the file your shell reads
case ":$PATH:" in *":$HOME/.local/bin:"*) ;; *)
  case "$(basename "${SHELL:-sh}")" in zsh) RC="$HOME/.zshrc";; bash) RC="$HOME/.bashrc"; [ "$(uname)" = "Darwin" ] && RC="$HOME/.bash_profile";; *) RC="$HOME/.profile";; esac
  grep -qs 'photozone-sync PATH' "$RC" 2>/dev/null || printf '\n# photozone-sync PATH\nexport PATH="$HOME/.local/bin:$PATH"\n' >> "$RC"
  echo "Added ~/.local/bin to your PATH in $RC."
esac
echo "Installed. Open a NEW terminal window, then run: photozone-sync setup"
