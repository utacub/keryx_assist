#!/bin/sh
# Munta la versió web i la puja a la branca `web`, que és la que serveix GitHub Pages. Cada publicació és un commit.
set -e
cd "$(dirname "$0")/.."
[ -z "$(git status --porcelain)" ] || { echo "Hi ha canvis sense desar a git."; exit 1; }
npm run build:web
cp LICENSE dist-web/
export GIT_INDEX_FILE="$(mktemp -u)"
git --work-tree=dist-web add --all --force
ARBRE=$(git write-tree); rm -f "$GIT_INDEX_FILE"
PARE=$(git ls-remote origin refs/heads/web | cut -f1)
[ -z "$PARE" ] || git fetch --quiet origin web
MISSATGE="Keryx Assist $(node -p "require('./package.json').version") ($(git rev-parse --short HEAD))${COAUTOR:+

$COAUTOR}"
git push origin "$(git commit-tree "$ARBRE" ${PARE:+-p "$PARE"} -m "$MISSATGE"):refs/heads/web"
