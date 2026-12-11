# Releasing & development (notes)

## Branches
- `main` = releases only (tag from here).
- `dev` = development / integration. No `staging`/`backup` branch (tags are release snapshots).

## Source of truth (anti-desync)
- Edit roles/protocol ONLY in `core/roles/*.md` and `core/PROTOCOL.md` (and `core/bin`, `core/templates`).
- `adapters/generic/AGENT-TEAM.md` is GENERATED from core. Do not hand-edit it.
- Regenerate after core changes:
  ```bash
  node -e "/* use scripts/gen-generic.mjs */"   # or: node scripts/gen-generic.mjs
  ```
- One version source: `package.json` `"version"` (and `VERSION` constant in `install.mjs` / team.mjs banner) — keep in sync on release.

## Pre-release / testing (no release)
- Version stays `X.Y.Z-dev`. No tag, no GitHub Release. Work on `dev`.
- Test from source (before push):
  1. Installer (dry-run then real) into a dummy project:
     ```bash
     node /path/to/repo/install.mjs --target /tmp/proj --dry-run
     node /path/to/repo/install.mjs --target /tmp/proj
     ```
     Also test: re-run (idempotent), `--force`, `--uninstall`.
  2. Manual copy path (no installer): copy `core/bin`+`core/templates`+`core/roles`+`core/PROTOCOL.md` -> `.agent-team/`, copy `adapters/generic/AGENT-TEAM.md` -> project root. Must work.
  3. CLI smoke (in dummy project): `node .agent-team/bin/team.mjs version`, `detect --write`, `status`, `verify`, `guard` (pass/fail case). Confirm install also seeds `.agent-team/active.json`.
  4. Real-agent smoke: in OpenCode / Claude Code / another agent, ask it to "Read AGENT-TEAM.md and follow it" and run a small N (Native) then a small T-S/T-M flow. Confirm it uses `.agent-team/` + `team` CLI and asks goal+mode (no guessing).
  5. Update path: change source -> re-run install -> managed files updated, user/run state untouched.
- Optional: push to GitHub for backup, still NO tag.

## Release (when ready)
1. Ensure tests above pass on `dev`.
2. Bump version to `X.Y.Z` (semver) in `package.json` + `install.mjs` (+ anywhere else versioned) and update `CHANGELOG.md`.
3. Merge `dev` -> `main`.
4. Commit: `release: vX.Y.Z`.
5. Tag: `git tag -a vX.Y.Z -m "vX.Y.Z"`.
6. Push: `git push origin main --tags` (optionally create GitHub Release from tag).

## How users install / update
- Clone: `git clone https://github.com/dimasawp/agent-team.git ~/.agent-team && git -C ~/.agent-team checkout vX.Y.Z`
  then `node ~/.agent-team/install.mjs --target /path/to/project`.
- npx: `npx --yes github:dimasawp/agent-team#vX.Y.Z install --target /path/to/project`.
- Manual: copy `core/bin`+`core/templates` -> `.agent-team/`, copy `adapters/generic/AGENT-TEAM.md`.
- **Update = re-run the same install command** (idempotent). Clone users `git pull --tags && checkout vX.Y.Z` first. No auto-update; `team version/status` shows version + reinstall hint. Per-project update is re-run per target; this is the honest tradeoff (no registry/daemon).

## Hotfix
- Branch from `main` -> fix -> bump patch -> tag -> merge back to `dev`.
