# Unreleased

Keep this file updated when code changes. It is the source for release notes.

## Security

- Update Login V2 and generated TypeScript clients to ZITADEL 4.22.1, including session cookie signing, enrollment guards and authorization-flow fixes. Preserve the IFA portal, remembered-account presentation and root-path build.

## Added

- Add optional per-application `STAGE`, `DEMO`, and `TEST` chips configured through each `APP_CATALOG_JSON` entry's
  `env` field.
- Add a server-rendered application portal that reads its catalog from `APP_CATALOG_JSON` and shows applications based
  on the signed-in user's active project role assignments in ZITADEL.
- Add theme-specific local brand logos for applications such as Nomad.
- Add Security and Smart Home Connect brand artwork for light and dark themes.
- Add the official light and dark IFA logo assets and a reusable inline-SVG network background.
- Replace the ZITADEL browser, Apple touch, Android, and Windows favicons with IFA wordmark icons derived from the
  official SVG artwork.
- Add localized client-side application search whenever multiple authorized portal entries are visible.
- Add an access-controlled “My profile” shortcut to the portal header for the catalog app configured with
  `profilePath`.

## Changed

- Group authenticator codes in threes during setup and sign-in, and make the enrollment QR code tappable.

- Refresh the FOS application logo and use the Security mark for the portal's profile shortcut and Organization
  Settings catalog entry.
- Simplify the shared login header to the IFA symbol alone, increase its size by ten percent, and align the language
  selector's rounded shape with the surrounding footer controls.
- Require an active authorization for the exact configured ZITADEL project for every portal entry, including targets
  that do not use ZITADEL OIDC or SAML themselves.
- Redesign authentication, account selection, and the application portal as one responsive IFA interface with
  task-specific panel widths and shared accessible controls.
- Reduce the account picker's JavaScript download by using the existing locale formatter for relative timestamps.
- Avoid a redundant policy lookup when continuing to the portal with a remembered account and load independent
  authenticator setup details in parallel.
- Load the password page faster by fetching independent session and organization settings in parallel.
- Reduce the login and portal JavaScript download with a native language selector that supports keyboard and
  touch input, localized labels, and right-to-left text.
- Speed up the sign-in form and application portal by loading independent ZITADEL settings and authentication
  methods in parallel.
- Keep the published FOS, Poller, Security and Smart Home Connect artwork for both themes and the Security icon
  on the portal profile shortcut.
- Group remembered sessions by user and organization, separate available and expired accounts, and place account
  removal in an overflow menu.

## Fixed

- Show a localized message when login succeeds but the account lacks the required project access.

- Include the generated ZITADEL client distribution in clean checkouts so production container builds can resolve
  the client's root, Node, and V2 exports.
- Show a localized, user-friendly message when authentication succeeds but the account lacks a required project role,
  instead of exposing a generic or internal ZITADEL error.
- Proxy the exact `/idps/callback` path to ZITADEL so external identity-provider callbacks do not fall through to a
  Next.js 404.
- Show catalog applications and their profile shortcuts for active project authorizations without roles when the
  catalog entry does not configure an `allowedRoles` filter.
- Bundle IFA theme logos through Next.js static media so reverse proxies only need the existing `/_next/` asset route,
  and prevent account avatars from expanding across the session row.
- Preserve the user's persisted light, dark, or system selection between login pages when branding does not explicitly
  force a theme.
- Keep the language selector inside the shared footer frame at narrow viewport widths.
- Prevent both theme logo assets from rendering simultaneously and give the language/theme footer more inset space.
- Fetch effective login settings on every request so identity-provider and MFA
  policy changes appear without waiting for the API cache or restarting Login.

## Database

## Ops

- Run CI only on pull requests. Pushing a version tag publishes containers and a GitHub release.

- Add a local pre-commit build that verifies the staged snapshot with the production Dockerfile.
- Publish release images to `registry.ifasystems.io` by default.
- Add `make release` and `make release-local` flows for tagged multi-architecture container releases through CI or a
  local Docker builder.
- Grant the login client `user.grant.read` and configure FOS, Smart Home Connect, Security Console, Deployment Buddy,
  Grafana, and Temporal through the server-only `APP_CATALOG_JSON` deployment variable.
- Grant the login client `org.read` to show organization names when a user has remembered sessions in multiple
  organizations. Missing access falls back to organization IDs without blocking login.
