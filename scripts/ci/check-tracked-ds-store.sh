#!/usr/bin/env bash
set -euo pipefail

matches="$(git ls-files | grep -E '(^|/)\.DS_Store$' || true)"
if [[ -n "$matches" ]]; then
  echo "::error::Tracked .DS_Store file(s) found. Remove them and add .DS_Store to .gitignore."
  printf '%s\n' "$matches"
  exit 1
fi

echo "No tracked .DS_Store files."