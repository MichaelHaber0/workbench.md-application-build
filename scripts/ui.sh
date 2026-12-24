#!/bin/sh
# Builds the interface quietly and takes one picture. Usage: scripts/ui.sh out.png 1366x768 "js" query
cd "$(dirname "$0")/.." && npx vite build --logLevel error 2>&1 | grep -v "^$" | grep -iv "ineffective\|externalized\|dynamic import" | head -20; exec timeout 110 node scripts/shot.cjs "$@"
