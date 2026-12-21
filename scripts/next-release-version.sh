#!/usr/bin/env bash
set -euo pipefail

if git remote get-url origin >/dev/null 2>&1; then
  git fetch --tags --quiet origin 2>/dev/null || true
fi

latest_tag="$(
  git tag --list 'v[0-9]*.[0-9]*.[0-9]*' --sort=-v:refname |
    grep -E '^v[0-9]+\.[0-9]+\.[0-9]+$' |
    head -n 1 || true
)"

if [ -z "${latest_tag}" ]; then
  printf 'v0.1.0\n'
  exit 0
fi

version="${latest_tag#v}"
IFS=. read -r major minor patch <<<"${version}"

printf 'v%s.%s.%s\n' "${major}" "${minor}" "$((patch + 1))"
