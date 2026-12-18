#!/bin/sh
set -eu
cd "$(dirname "$0")"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
echo 'Padel Riot  /  Cloudflare setup'
if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1 || ! node -e 'process.exit(+process.versions.node.split(".")[0] < 24 ? 1 : 0)'; then
  echo 'Install Node.js 24 LTS or newer, then open this file again.'
  echo 'Get it at https://nodejs.org/en/download'
  read -r -p 'Press Return to close. ' answer || :
  exit 1
fi
echo 'Preparing the app. This can take a minute.'
if npm ci --ignore-scripts --no-fund --no-audit --loglevel=error && npm run cloudflare; then
  echo 'You can close this window.'
else
  echo 'Couldn’t finish setup. Open this same file to try again.'
  read -r -p 'Press Return to close. ' answer || :
  exit 1
fi
