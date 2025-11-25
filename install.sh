#!/bin/bash

set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
ENV_FILE="$SCRIPT_DIR/.env"

if [ ! -f "$ENV_FILE" ]; then
    exit 1
fi

EXTENSION_ID="$(grep '^EXTENSION_ID=' "$ENV_FILE" | cut -d'=' -f2 | tr -d '\r' | tr -d '[:space:]')"

if [ -z "$EXTENSION_ID" ]; then
    exit 1
fi

cd "$SCRIPT_DIR"
npm install

chmod +x host.js
HOST_PATH="$SCRIPT_DIR/host.js"

if [[ "$OSTYPE" == "darwin"* ]]; then
    MANIFEST_DIR="$HOME/Library/Application Support/Google/Chrome/NativeMessagingHosts"
elif [[ "$OSTYPE" == msys* || "$OSTYPE" == cygwin* || "$OSTYPE" == win32* ]]; then
    MANIFEST_DIR="$APPDATA/Google/Chrome/NativeMessagingHosts"
else
    MANIFEST_DIR="$HOME/.config/google-chrome/NativeMessagingHosts"
fi

mkdir -p "$MANIFEST_DIR"

cat > "$MANIFEST_DIR/com.$EXTENSION_ID.playwright.json" <<EOF
{
  "name": "com.$EXTENSION_ID.playwright",
  "description": "Playwright Workflow Runner",
  "path": "$HOST_PATH",
  "type": "stdio",
  "allowed_origins": [
    "chrome-extension://$EXTENSION_ID/"
  ]
}
EOF

echo "$MANIFEST_DIR/com.$EXTENSION_ID.playwright.json"
