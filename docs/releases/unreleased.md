# Unreleased

Keep this file updated when code changes. It is the source for release notes.

## Added

- Add a server-rendered application portal that reads its catalog from `APP_CATALOG_JSON` and shows applications based
  on the signed-in user's active project role assignments in ZITADEL.

## Changed

## Fixed

- Fetch effective login settings on every request so identity-provider and MFA
  policy changes appear without waiting for the API cache or restarting Login.

## Database

## Ops

- Grant the login client `user.grant.read` and configure FOS, Smart Home Connect, Security Console, Deployment Buddy,
  Grafana, and Temporal through the server-only `APP_CATALOG_JSON` deployment variable.
