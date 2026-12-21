# Local artifact serving: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** a new machine loads the prebuilt files in `just dev` with the normal Google login.

**Architecture:** turn on the existing dev-only `ARTIFACTS_VIA_SERVER` setting in `.env.example`,
which `just setup` copies. Correct the docs and `just doctor` to match. No app behaviour changes.

**Spec:** `docs/superpowers/specs/2026-12-21-local-artifact-serving-design.md`. Outline approved by
Phil, 2026-12-21; built inline in the same session.

## Global constraints

- Production is unchanged.
- Nothing recommends `--impersonate-service-account` for the application-default login.
- `doctor.js` warns and never fails. `setup-env.js` never edits a value in an existing `.env`.

## Review focus

- An older `.env` without the setting: `just doctor` says what to add.
- `CATALOG_BUCKET` set to another bucket: `just doctor` checks that one.
- No Google login: `just doctor` reports it once, without a second error for the bucket.
- The setting on in the developer's own `.env`: the tests still pass.

## Task 1: Settings

**Files:** `.env.example`, `src/lib/server/artifact-pointer.test.ts`,
`src/lib/server/catalog/gcs.test.ts`

- [x] Mock `$env/dynamic/private` in the two signing tests. They read the local `.env`, so four
      tests fail once the setting is on (found while building).
- [x] Set `ARTIFACTS_VIA_SERVER=1`; rewrite its comment, the header and the `CATALOG_BUCKET` comment.
- [x] Check: run `setup-env.js` in an empty folder holding only `.env.example`; the new `.env` has
      `ARTIFACTS_VIA_SERVER=1`.
- [x] Commit.

## Task 2: `just doctor`

**Files:** `scripts/doctor.js`

- [x] Restore the `gcloud auth application-default login` hint.
- [x] Add a "prebuilt files" section after the BigQuery checks, skipped when there is no login: read
      `catalog-current.json` from `CATALOG_BUCKET`, or `<project>-bgg-viewer-artifacts` when blank;
      then report whether `ARTIFACTS_VIA_SERVER` is on (`1`, `true`, `yes`, `on`, as in
      `dev-artifacts.ts`).
- [x] Check, in a scratch copy of `.env`: setting on, setting removed, wrong bucket, no login. Exit
      code 0 each time.
- [x] Commit.

## Task 3: README and comments

**Files:** `README.md`, `src/lib/server/dev-artifacts.ts`, `src/lib/server/artifact-pointer.ts`,
`src/routes/api/dev/artifact/+server.ts`

- [x] README: normal login, the warning and its reason, what the setting does, corrected
      troubleshooting.
- [x] Comments: local dev in general, not only `just dev-lan`.
- [x] Check: `git grep impersonate-service-account` outside `docs/` finds only the README warning.
- [x] Commit.

## Task 4: Verify and hand over

- [x] `just verify` passes.
- [x] Set the spec's status to built, and commit.
- [ ] Phil reviews the diff. Then push, and retitle and rewrite PR #89.
