#!/bin/sh
set -eu

if ! command -v docker >/dev/null 2>&1; then
  echo "docker is required to verify the staged production build" >&2
  exit 1
fi

repository_root="$(git rev-parse --show-toplevel)"
build_root="$(mktemp -d)"
platform="${VERIFY_PLATFORM:-linux/amd64}"

cleanup() {
  rm -rf "$build_root"
}
trap cleanup EXIT INT TERM

git -C "$repository_root" checkout-index --all --prefix="$build_root/"

docker build \
  --progress=plain \
  --platform "$platform" \
  --target login-standalone \
  --tag fos-zitadel-login:pre-commit \
  "$build_root"
