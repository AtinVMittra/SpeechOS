#!/bin/sh
# Launch the original SpeechOS prototype (git tag prototype-v1).
# Recreates its folder, packages and build if any are missing.
set -e
root=$(cd "$(dirname "$0")/.." && pwd)
dir="$(dirname "$root")/speechos-prototype-v1"
port=${PORT:-5180}

if [ ! -d "$dir" ]; then
  git -C "$root" worktree prune
  git -C "$root" worktree add "$dir" prototype-v1
fi
cd "$dir"
[ -d node_modules ] || npm ci
[ -f dist/index.html ] || npm run build

echo "Original prototype: http://localhost:$port/patient/p2 (child) and http://localhost:$port/dashboard (therapist)"
PORT=$port exec node server.js
