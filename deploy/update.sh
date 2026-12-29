#!/bin/bash
# Puts the newest commit of main online. GitHub calls after every push (hook.mjs); prolet-update.timer looks every 5 minutes in case a call got lost.
# Does nothing when there is nothing new.
# `sudo -u prolet /srv/prolet/bin/update.sh force` builds again anyway.
set -euo pipefail
cd /srv/prolet; exec 9>update.lock; flock -n 9 || exit 0
[ -d repo/.git ] || git clone -q https://github.com/KIKOmanasijev/prolet.git repo
cd repo
git fetch -q origin main; new=$(git rev-parse origin/main)
[ "${1:-}" != force ] && [ "$(cat ../live 2>/dev/null)" = "$new" ] && exit 0
# A commit that does not build is tried once, not every time; the old version stays online
[ "${1:-}" != force ] && [ "$(cat ../failed 2>/dev/null)" = "$new" ] && exit 0
echo "$new" > ../failed
echo "building ${new:0:7}"
git reset -q --hard "$new"; git clean -fdq
npm ci --no-audit --no-fund --loglevel=error
npm run build
mkdir -p ../web/assets ../app
node_modules/.bin/esbuild deploy/town.ts --bundle --platform=node --format=cjs --external:pg-native --outfile=../app/town.new.cjs --log-level=warning
# A trial start: a program that cannot greet anybody never goes online
TOWN=3199 timeout 20 node ../app/town.new.cjs & trial=$!
for i in $(seq 30); do sleep 0.3; curl -sf -m 2 http://127.0.0.1:3199/ >/dev/null && break; [ "$i" = 30 ] && { echo "the new town server does not start"; exit 1; }; done
kill $trial; wait $trial 2>/dev/null || true
find dist -type f -size +1k \( -name '*.js' -o -name '*.css' -o -name '*.html' -o -name '*.glb' -o -name '*.svg' -o -name '*.json' \) -print0 | xargs -0 -P 3 -I{} sh -c 'zstd -q -f -15 "$1" -o "$1.zst"; brotli -f -q 10 "$1" -o "$1.br"' _ {}
# Files of older versions stay for a while: pages that are still open may ask for them. The page itself changes last.
cp -r dist/assets/. ../web/assets/
touch -c $(cd dist/assets && find . -type f -printf '../web/assets/%P ')
for f in $(cd dist && find . -type f ! -path './assets/*' ! -name 'index.html*' ! -name 'version.json*' -printf '%P ') ; do mkdir -p "../web/$(dirname "$f")"; cp "dist/$f" "../web/$f"; done
find ../web/assets -type f -mtime +14 -delete
# Only a change in the town server itself interrupts anyone, for a second
if ! cmp -s ../app/town.new.cjs ../app/town.cjs; then mv ../app/town.new.cjs ../app/town.cjs; else rm ../app/town.new.cjs; fi
for f in $(cd dist && ls index.html* version.json*); do cp "dist/$f" "../web/.$f"; mv "../web/.$f" "../web/$f"; done
echo "$new" > ../live; rm -f ../failed
echo "online: ${new:0:7}"
# Something may have been pushed while this one was being built
flock -u 9; exec "$0"
