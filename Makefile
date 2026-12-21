SHELL := /bin/bash

IMAGE ?= registry.ifasystems.io/ifa-zitadel-login-v2
TAG ?= latest
PLATFORM ?= linux/amd64
PLATFORMS ?= linux/amd64,linux/arm64
BASE_PATH ?=
SMOKE_PORT ?= 3100
PNPM ?= npx --yes pnpm@10.28.2
NEXT_VERSION_SCRIPT := scripts/next-release-version.sh
RELEASE_WORKFLOW ?= release.yml
RELEASE_PUSH_LATEST ?= 1

GIT_SHA := $(shell git rev-parse --short=12 HEAD)
ARCH := $(patsubst linux/%,%,$(PLATFORM))
IMAGE_REF := $(IMAGE):$(TAG)
SHA_REF := $(IMAGE):git-$(GIT_SHA)
LOCAL_SHA_REF := $(SHA_REF)-$(ARCH)
SMOKE_CONTAINER := ifa-zitadel-login-v2-smoke

.PHONY: help install install-hooks check app-build verify-commit pre-commit build image image-amd64 image-arm64 push smoke smoke-arm64 clean-smoke release release-local

help:
	@echo "make install       Install locked dependencies"
	@echo "make install-hooks Enable the repository's local Git hooks"
	@echo "make check         Run lint, format, types and unit tests"
	@echo "make app-build     Build the standalone Next.js application"
	@echo "make verify-commit Build the staged snapshot with the production Dockerfile"
	@echo "make image         Build $(IMAGE_REF) for $(PLATFORM)"
	@echo "make image-amd64   Build a local $(TAG)-amd64 image"
	@echo "make image-arm64   Build a local $(TAG)-arm64 image"
	@echo "make smoke         Verify health routes for the selected base path"
	@echo "make smoke-arm64   Build and smoke-test the local ARM64 image"
	@echo "make push          Build and push one multi-arch tag for $(PLATFORMS)"
	@echo "make release       Propose the next release, tag it and publish it through CI"
	@echo "make release VERSION=v4.16.3  Release an explicit tag"
	@echo "make release-local VERSION=v4.16.3  Build and push a tagged multi-arch image locally"
	@echo "Overrides: TAG=<tag> PLATFORM=<platform> PLATFORMS=<list> BASE_PATH=</prefix> IMAGE=<registry/repository>"

install:
	$(PNPM) install --frozen-lockfile
	$(MAKE) install-hooks

install-hooks:
	git config core.hooksPath .githooks

check:
	$(PNPM) lint-check-next
	$(PNPM) lint-check-prettier
	$(PNPM) typecheck
	$(PNPM) test-unit

app-build:
	$(PNPM) build

verify-commit:
	./scripts/verify-commit.sh

pre-commit:
	$(PNPM) lint-staged
	$(MAKE) verify-commit

build: image

image:
	docker buildx build \
		--platform $(PLATFORM) \
		--build-arg NEXT_PUBLIC_BASE_PATH=$(BASE_PATH) \
		--build-arg VERSION=$(TAG) \
		--build-arg REVISION=$(GIT_SHA) \
		--tag $(IMAGE_REF) \
		--tag $(LOCAL_SHA_REF) \
		--load \
		.

image-amd64:
	$(MAKE) image PLATFORM=linux/amd64 TAG=$(TAG)-amd64

image-arm64:
	$(MAKE) image PLATFORM=linux/arm64 TAG=$(TAG)-arm64

push:
	docker buildx build \
		--platform $(PLATFORMS) \
		--build-arg NEXT_PUBLIC_BASE_PATH=$(BASE_PATH) \
		--build-arg VERSION=$(TAG) \
		--build-arg REVISION=$(GIT_SHA) \
		--tag $(IMAGE_REF) \
		--tag $(SHA_REF) \
		--push \
		.

release:
	@version="$(VERSION)"; \
	if [ -z "$${version}" ]; then \
		version="$$($(NEXT_VERSION_SCRIPT))"; \
		printf "Next release appears to be %s. Release this version? [y/N] " "$${version}"; \
		read -r answer; \
		case "$${answer}" in \
			y|Y|yes|YES|ja|JA) ;; \
			*) echo "Release cancelled."; exit 1 ;; \
		esac; \
	fi; \
	if [[ ! "$${version}" =~ ^v[0-9]+\.[0-9]+\.[0-9]+(-[0-9A-Za-z][0-9A-Za-z.-]*)?$$ ]]; then \
		echo "VERSION must look like v4.16.3"; \
		exit 1; \
	fi; \
	if [ -n "$$(git status --porcelain)" ]; then \
		echo "Worktree must be clean before release."; \
		exit 1; \
	fi; \
	if ! git rev-parse -q --verify "refs/tags/$${version}" >/dev/null && git ls-remote --exit-code --tags origin "refs/tags/$${version}" >/dev/null 2>&1; then \
		echo "Fetching existing remote tag $${version}."; \
		git fetch origin "refs/tags/$${version}:refs/tags/$${version}"; \
	fi; \
	if git rev-parse -q --verify "refs/tags/$${version}" >/dev/null; then \
		tag_commit="$$(git rev-list -n 1 "$${version}")"; \
		echo "Using existing local tag $${version} at $${tag_commit}."; \
	else \
		git tag -a "$${version}" -m "Release $${version}"; \
		echo "Created release tag $${version}."; \
	fi; \
	if git ls-remote --exit-code --tags origin "refs/tags/$${version}" >/dev/null 2>&1; then \
		echo "Remote tag $${version} already exists."; \
		if command -v gh >/dev/null 2>&1; then \
			echo "Dispatching $(RELEASE_WORKFLOW) for $${version}."; \
			gh workflow run "$(RELEASE_WORKFLOW)" --ref "$${version}" -f tag="$${version}"; \
			echo "Release workflow dispatched for $(IMAGE):$${version}."; \
		else \
			echo "Install/authenticate gh or run the GitHub workflow manually with tag=$${version}."; \
			exit 1; \
		fi; \
	else \
		git push origin "$${version}"; \
		echo "Release tag $${version} pushed. CI will build $(IMAGE):$${version}."; \
	fi

release-local:
	@if [ -z "$(VERSION)" ]; then \
		echo "VERSION is required. Example: make release-local VERSION=v4.16.3"; \
		exit 1; \
	fi
	@if [[ ! "$(VERSION)" =~ ^v[0-9]+\.[0-9]+\.[0-9]+(-[0-9A-Za-z][0-9A-Za-z.-]*)?$$ ]]; then \
		echo "VERSION must look like v4.16.3"; \
		exit 1; \
	fi
	@if ! command -v docker >/dev/null 2>&1; then \
		echo "docker is required for local release."; \
		exit 1; \
	fi
	@if ! docker buildx version >/dev/null 2>&1; then \
		echo "docker buildx is required for multi-arch local release."; \
		exit 1; \
	fi
	@if ! git rev-parse -q --verify "refs/tags/$(VERSION)" >/dev/null && git ls-remote --exit-code --tags origin "refs/tags/$(VERSION)" >/dev/null 2>&1; then \
		echo "Fetching existing remote tag $(VERSION)."; \
		git fetch origin "refs/tags/$(VERSION):refs/tags/$(VERSION)"; \
	fi
	@if ! git rev-parse -q --verify "refs/tags/$(VERSION)" >/dev/null; then \
		if [ -n "$$(git status --porcelain)" ]; then \
			echo "Worktree must be clean to create release tag $(VERSION)."; \
			exit 1; \
		fi; \
		git tag -a "$(VERSION)" -m "Release $(VERSION)"; \
		echo "Created release tag $(VERSION)."; \
	fi
	@tmp_dir="$$(mktemp -d)"; \
	cleanup() { git worktree remove --force "$${tmp_dir}" >/dev/null 2>&1 || rm -rf "$${tmp_dir}"; }; \
	trap cleanup EXIT; \
	tag_commit="$$(git rev-list -n 1 "$(VERSION)")"; \
	echo "Building local release $(VERSION) from $${tag_commit} for $(PLATFORMS)."; \
	git worktree add --detach "$${tmp_dir}" "$(VERSION)" >/dev/null; \
	if ! docker buildx inspect >/dev/null 2>&1; then \
		docker buildx create --use >/dev/null; \
	fi; \
	if [ "$(RELEASE_PUSH_LATEST)" = "1" ]; then \
		tags="--tag $(IMAGE):$(VERSION) --tag $(IMAGE):latest"; \
	else \
		tags="--tag $(IMAGE):$(VERSION)"; \
	fi; \
	docker buildx build \
		--platform "$(PLATFORMS)" \
		--build-arg VERSION="$(VERSION)" \
		--build-arg REVISION="$${tag_commit}" \
		$${tags} \
		--push \
		"$${tmp_dir}"; \
	echo "Local multi-arch release pushed: $(IMAGE):$(VERSION)."

smoke: image clean-smoke
	@set -eu; \
		docker run --detach --rm \
			--platform $(PLATFORM) \
			--name $(SMOKE_CONTAINER) \
			--publish 127.0.0.1:$(SMOKE_PORT):3000 \
			--env ZITADEL_API_URL=http://host.docker.internal:8080 \
			--env ZITADEL_SERVICE_USER_TOKEN=smoke-test-only \
			$(IMAGE_REF) >/dev/null; \
		trap 'docker container rm --force $(SMOKE_CONTAINER) >/dev/null 2>&1 || true' EXIT INT TERM; \
		base_path='$(BASE_PATH)'; \
		curl --retry 15 --retry-all-errors --retry-delay 1 --fail --silent \
			http://127.0.0.1:$(SMOKE_PORT)$${base_path}/healthy >/dev/null; \
		for asset in firstimage.svg secondimage.svg first-image-dark.svg second-image-dark.svg fos-op-icon.svg; do \
			curl --fail --silent \
				http://127.0.0.1:$(SMOKE_PORT)$${base_path}/$${asset} >/dev/null; \
		done; \
		if [ -n "$${base_path}" ]; then \
			test "$$(curl --silent --output /dev/null --write-out '%{http_code}' \
				http://127.0.0.1:$(SMOKE_PORT)/healthy)" = "404"; \
		else \
			test "$$(curl --silent --output /dev/null --write-out '%{http_code}' \
				http://127.0.0.1:$(SMOKE_PORT)/ui/v2/login/loginname)" = "307"; \
		fi; \
		echo "$${base_path:-/} health route is ready."

smoke-arm64:
	$(MAKE) smoke PLATFORM=linux/arm64 TAG=$(TAG)-arm64

clean-smoke:
	@docker container rm --force $(SMOKE_CONTAINER) >/dev/null 2>&1 || true
