#!/bin/sh
# Rebuild the report from data/ and check it.
#   data/phones.json  the facts (every figure has a source URL in its "src" map)
#   data/copy.json    the words (headlines, findings, verdict lines)
#   src/              stylesheet and runtime script, inlined into one HTML file
# Needs Node 20+. The checks use the headless Chrome that the Lemo-Opuscar library installs.
LIB=/Users/sudiptabasak/lemo-opuscar
set -e
cd "$(dirname "$0")"

# 1. scores, the report, FACTS.md and data/scored.json
node tools/build.mjs

# 2. screenshots into out/, console errors, overflow and clipped text, and poster.jpg
#    (skip with: CHECK=0 sh build.sh)
if [ "${CHECK:-1}" != "0" ]; then
  LIB="$LIB" node tools/shoot.mjs
fi
