#!/usr/bin/env bash
# يولّد dist/qwairah_termux.sh = السكربت + المشروع مضغوطاً (base64)
set -e
cd "$(dirname "$0")/.."
mkdir -p dist
node build.mjs
tar czf /tmp/qs_payload.tgz --exclude=node_modules --exclude=android --exclude=dist --exclude=src/_base_patched.js --exclude=.git .
cp termux/build_termux.sh.tpl dist/qwairah_termux.sh
base64 -w0 /tmp/qs_payload.tgz >> dist/qwairah_termux.sh
echo >> dist/qwairah_termux.sh
chmod +x dist/qwairah_termux.sh
cp www/index.html dist/QwairahSoft_index.html
ls -la dist
