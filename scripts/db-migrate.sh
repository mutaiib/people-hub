#!/usr/bin/env bash
# Applies new migrations to a database: bash scripts/db-migrate.sh dev|live
set -euo pipefail

case "${1:-}" in
  dev)
    env_file=.env.local
    variable=DATABASE_ADMIN_URL
    ;;
  live)
    env_file=.env.live.local
    variable=LIVE_DATABASE_ADMIN_URL
    ;;
  *)
    echo "Usage: bash scripts/db-migrate.sh dev|live" >&2
    exit 1
    ;;
esac

cd "$(dirname "$0")/.."

# Read the one value with Node's parser, so nothing in the file is run as shell code.
url=""
if [[ -f "$env_file" ]]; then
  url="$(node -e '
    const { readFileSync } = require("node:fs");
    const { parseEnv } = require("node:util");
    const [file, name] = process.argv.slice(1);
    process.stdout.write(parseEnv(readFileSync(file, "utf8"))[name] ?? "");
  ' "$env_file" "$variable")"
fi

if [[ -z "$url" ]]; then
  echo "$variable is empty. Add it to $env_file." >&2
  exit 1
fi

# Print the host only. On a bad address, say so without repeating it: it holds the password.
host="$(DB_URL="$url" node -e '
  try { process.stdout.write(new URL(process.env.DB_URL).hostname); } catch {}
')"
if [[ -z "$host" ]]; then
  echo "$variable in $env_file is not a valid database address." >&2
  exit 1
fi

echo "Target ($1): $host"
npx supabase db push --db-url "$url"
