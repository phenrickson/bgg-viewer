# Loading the prebuilt files in local dev: design

**Date:** 2026-12-21
**Status:** Built in #89. Approved by Phil, 2026-12-21 (plan: `docs/superpowers/plans/2026-12-21-local-artifact-serving.md`)
**Branch:** `docs/gcs-impersonation-setup` (PR #89)

## Why

A new machine set up from the README can't load the prebuilt catalog, thumbnails, vectors and
coordinates the way production does. The browser gets them through a signed URL, and a personal
Google login can't sign one. The app falls back to rebuilding each file from BigQuery, which is
slow, and the README tells you to expect the error.

## Goal

After `just setup` and the two normal `gcloud` logins, `just dev` loads the prebuilt files.

**Not goals:** changing production, or reproducing production's signing and permissions locally.

**Must not:** require a Google login that breaks `bgg-data-warehouse` or `bgg-predictive-models`.
All three repos share one application-default login.

## Approaches

- **A. Let the dev server pass the files through (chosen, Phil, 2026-12-21).**
  `ARTIFACTS_VIA_SERVER=1` already does this for `just dev-lan`. It needs only read access to the
  bucket. No app code. Local dev no longer exercises signing or the bucket's CORS list, so it
  won't catch a problem in either.
- **B. Sign as the service account from a normal login.** Closest to production. Needs new code
  and a Token Creator grant per developer.
- **C. Log in as the service account (PR #89 as first written).** Replaces the login all three
  repos share.

## What we measured (2026-12-21, normal login)

- Signing fails: `Cannot sign data without client_email`.
- With A, `/api/*` and the file behind it returned 200 for all four, each file in 0.3 to 0.5s.
- B works: the signed URL returned 200, with CORS allowed for `http://localhost:5173`.
- For C, the service account is denied on `bgg-data-warehouse.raw.thing_ids` and
  `bgg-predictive-models.raw.complexity_predictions`. The normal login can read both.

## What changes

- **`.env.example`**: `ARTIFACTS_VIA_SERVER=1`, with its comment rewritten. The header and
  `CATALOG_BUCKET` comments describe the normal login again. `just setup` copies this file, so new
  machines get the setting. It never edits an existing `.env`; add the line there by hand.
- **`README.md`**: the normal `gcloud auth application-default login`; a warning not to use
  `--impersonate-service-account` for it, and why; what the setting does. Keep PR #89's "if GCS
  isn't working" section, corrected for the setting.
- **`scripts/doctor.js`**: restore the normal login hint. Add one check: the bucket is readable
  and the setting is on. Like the rest of the script, it warns and never fails.
- **Comments** in `dev-artifacts.ts`, `artifact-pointer.ts` and the `/api/dev/artifact` route that
  say this is only for `just dev-lan`.
- **Two signing tests** stop reading the local `.env`, which would otherwise turn signing off in
  them and fail four tests.
- **PR #89**: new title and description.

`just dev-lan` keeps setting the flag itself, so it works with an older `.env`. The roadmap
doesn't mention local setup, so it doesn't change.

## Safety

The setting has no effect in production: `artifactsViaServer()` also requires `dev`, which is
fixed at build time. The existing tests cover the flag, sign-in and allowed file names.

## Checks

- `just verify` passes.
- `just doctor` reports the bucket and setting, and warns when the setting is removed.
- `just dev` with a normal login: Explore, thumbnails, a similar-games list and the map load in
  the browser, with no "GCS path failed" in the log.
