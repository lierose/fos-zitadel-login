# FOS ZITADEL Login

Standalone FOS login UI based on ZITADEL Login V2. The repository contains the login application and the two generated TypeScript API clients required to compile it; ZITADEL's authentication and security changes are merged from release tags while the FOS design is maintained in a shared presentation layer.

The current upstream baseline is recorded in `.zitadel-upstream`.

The generated clients under `vendor/` match that exact release. ZITADEL does not currently publish compatible npm packages for the latest Login V2 source, so they are intentionally vendored instead of depending on the rest of the monorepo.

## Development

Requirements: Node.js 24 and pnpm 10.28.2.

```sh
npm install --global pnpm@10.28.2
pnpm install --frozen-lockfile
pnpm dev
```

Configure `ZITADEL_API_URL` and one supported login-client credential in `.env.local`. See `next-env-vars.d.ts` for all runtime settings. The application portal uses:

- `APP_CATALOG_JSON`: server-only JSON catalog used by the signed-in application portal. The login client needs
  `user.grant.read` to list role assignments. Every entry requires a ZITADEL project ID, including links whose target
  does not use OIDC or SAML. Portal visibility therefore always requires an active user authorization for the exact
  project. Local
  `icon` and `iconDark` paths support theme-specific brand assets. Configure environment-specific values at deployment
  time:

  ```json
  [
    { "id": "fos", "name": "FOS", "url": "https://fos.example.se", "projectId": "fos-project-id", "icon": "/brands/fos_onLight.svg", "iconDark": "/brands/fos_onDark.svg", "env": "stage" },
    { "id": "security-console", "name": "Organization settings", "url": "https://security.example.se", "projectId": "fos-project-id", "profilePath": "/profile", "icon": "/brands/security_onLight.svg", "iconDark": "/brands/security_onDark.svg" },
    { "id": "deployment-buddy", "name": "Deployment Buddy", "url": "https://deploy.example.se", "projectId": "project-id" },
    { "id": "grafana", "name": "Grafana", "url": "https://grafana.example.se", "projectId": "project-id", "icon": "/brands/grafana_onLight.svg", "iconDark": "/brands/grafana_onDark.svg" },
    { "id": "temporal", "name": "Temporal", "url": "https://temporal.example.se", "projectId": "project-id", "icon": "/brands/temporal_onLight.svg", "iconDark": "/brands/temporal_onDark.svg" },
    { "id": "nomad", "name": "Nomad", "url": "https://nomad.example.se", "projectId": "project-id", "allowedRoles": ["nomad-user"], "icon": "/brands/nomad_onLight.svg", "iconDark": "/brands/nomad_onDark.svg" }
  ]
  ```

  Set an entry's optional `env` field to `stage`, `demo`, or `test` to show the corresponding uppercase environment
  chip in the bottom-right corner of that application's tile. Omit `env` for production applications.

  Theme-specific Smart Home Connect artwork is already available at
  `public/brands/smart-home-connect_onLight.svg` and `public/brands/smart-home-connect_onDark.svg` for when that app is
  added to the catalog.

  Multiple entries may intentionally use the same project ID. In the example,
  one active FOS project authorization makes both FOS and Organization Settings
  eligible for display; set the same `allowedRoles` on both entries if a role
  allowlist is also required.

  Set `profilePath` on a catalog entry to expose a localized profile shortcut beside the signed-in account in the
  portal header. The shortcut is shown only when that entry survives the normal project and role filtering, and its
  path is resolved against the configured environment-specific app URL. If several authorized entries provide a
  profile path, the first entry in the portal's normal `order` and name sorting is used.

The login client also needs `org.read` so the account selector can distinguish the same user in multiple
organizations. Organization lookup is presentation-only: failures fall back to the organization ID and do not block
sign-in.

## IFA interface

Authentication pages share a responsive IFA shell built from CSS gradients and an inline decorative network SVG. The
official, theme-specific logo assets are `public/ifa-logo-onLight.svg` and `public/ifa-logo-onDark.svg`; keep their SVG
contents and intrinsic proportions unchanged. The shell uses separate content widths for each task:

- authentication views: up to 520 px
- account selector: up to 600 px
- direct-login application portal: up to 1220 px, with four, two, and one grid columns on desktop, tablet, and mobile

The app grid scrolls with the page and adds client-side search at ten applications. App-initiated OIDC/SAML flows and
device authorization remain compact and do not render the portal.

Docker and Makefile builds serve the UI from `/` by default. Set `BASE_PATH`
when another deployment mounts the app below a prefix. This passes
`NEXT_PUBLIC_BASE_PATH` into the Next.js build; setting it only when the
container starts cannot change the compiled routes.

## Verification and container

```sh
pnpm lint-check-next
pnpm lint-check-prettier
pnpm typecheck
pnpm test-unit
pnpm build
make image
make smoke
```

The container exposes port 3000 and provides `/healthy` and `/ready` probes.

Run `make install-hooks` once after cloning. The pre-commit hook formats staged
files and builds a clean snapshot of the Git index with the production
Dockerfile. Run the same build explicitly at any time with `make verify-commit`.

The default image reference is `registry.ifasystems.io/ifa-zitadel-login-v2:latest` (a slash is required between registry and repository). Local builds also receive an architecture-specific `git-<sha>-<arch>` tag. Override the defaults when needed:

```sh
make image TAG=v4.16.2 PLATFORM=linux/amd64
make image TAG=v4.16.2 BASE_PATH=/ui/v2/login
make image-arm64 TAG=v4.16.2
make smoke-arm64 TAG=v4.16.2
make push TAG=v4.16.2
```

`make push` requires an authenticated Docker client. It builds a multi-architecture manifest for `linux/amd64` and `linux/arm64`, then pushes both the selected tag and the Git SHA tag. Override `PLATFORMS` to change that set.

## Release

Create a release from a clean worktree with:

```sh
make release
```

The command proposes the next patch version based on the latest stable `vX.Y.Z`
tag and asks for confirmation. Pass `VERSION=v4.16.3` to select a version
explicitly. A new tag is pushed to `origin`, where the release workflow builds
and publishes multi-architecture images tagged with both the version and
`latest`. If the remote tag already exists, the command uses `gh` to dispatch
the workflow again. The repository must provide `REGISTRY_USERNAME` and
`REGISTRY_PASSWORD` Actions secrets for `registry.ifasystems.io`.

To build the tagged commit and push the same images from the local machine, use:

```sh
make release-local VERSION=v4.16.3
```

Set `RELEASE_PUSH_LATEST=0` to avoid updating `latest` in the local flow.

## ZITADEL Login V2 URL

Images serve `/healthy`, `/ready`, and the login routes at the URL root unless
`BASE_PATH` is supplied. IFA's split issuer/login routing uses this root build;
Traefik sends only the Login V2 page and asset paths to the container while
leaving protocol and API paths on the same hostname with ZITADEL.

Configure the ZITADEL instance-level Login V2 feature `BaseURI`, or the application's custom Login V2 base URL, to the full public root URL of this service. For example:

```yaml
DefaultInstance:
  Features:
    LoginV2:
      Required: true
      BaseURI: https://login.example.se
```

The equivalent environment variable for defaults on a new instance is:

```sh
ZITADEL_DEFAULTINSTANCE_FEATURES_LOGINV2_BASEURI=https://login.example.se
```

For an existing instance, update Login V2 through Console or the Feature API. Do not leave the base URI empty: that selects ZITADEL's built-in `/ui/v2/login` path. External IdP routing must use the public login domain's `/idps/callback` endpoint.

## Updating from ZITADEL

Run the sync script from a clean `main` branch and pass an explicit stable ZITADEL tag:

```sh
./scripts/sync-zitadel-login.sh v4.17.0
```

The script fetches the official tag, extracts only `apps/login`, creates `sync/zitadel-login-<version>`, merges the extracted history, and regenerates the two API clients from the same tag. Resolve any conflicts with upstream authentication logic taking precedence and the FOS presentation remaining in shared UI components. If the merge stops for conflicts, commit the resolution and run `./scripts/vendor-zitadel-clients.sh <tag>` before verification. Run all checks, push the sync branch, and merge it through a pull request. No permanent upstream branch is required.

The third-party `upstream/LOGIN` commit `90187c0475b3962d0a7086e6df2fee82ec388d84` was reviewed but intentionally not imported. Its Docker Compose setup targets the former monorepo, its header parsing and MFA changes are already superseded by v4.16.2, and its unconditional registration disablement would override ZITADEL's configured registration policy.

## Recovery

The pre-migration monorepo state is preserved in the tags:

- `archive/full-fork-before-standalone-20260803`
- `archive/origin-main-before-standalone-20260803`
