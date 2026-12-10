# Agent Team (generic-only, v0.1.0-dev)

Agent-agnostic "agent team" workflow: a small protocol + a zero-dependency CLI that any coding agent can follow (OpenCode, Claude Code, Codex, Cursor, Windsurf, Aider, etc.). No host-specific wiring, no slash commands.

**Source of truth:** `core/` (roles + protocol + CLI + templates). `adapters/generic/AGENT-TEAM.md` is generated from core — do not hand-edit it.

## What's inside
- `core/bin/team.mjs` — CLI (Node >= 18, no deps): `detect|verify|guard|status|see|shot|archive|version`
- `core/PROTOCOL.md` + `core/roles/*.md` — the workflow & role definitions (single source)
- `core/templates/` — plan/task/result templates
- `adapters/generic/AGENT-TEAM.md` — one drop-in instruction file for any agent (generated)
- `install.mjs` — optional copier (install = copy, re-run = update)

## Install (pick one)

### 1) Manual (no installer, most transparent)
```bash
mkdir -p .team/bin .team/templates
cp -r /path/to/agent-team/core/bin/* .team/bin/
cp -r /path/to/agent-team/core/templates/* .team/templates/
cp /path/to/agent-team/adapters/generic/AGENT-TEAM.md ./AGENT-TEAM.md
```
Then tell your agent: `Read AGENT-TEAM.md and follow it.`

### 2) Clone once, install to a project (easy to update)
```bash
git clone https://github.com/dimasawp/agent-team.git ~/.agent-team
node ~/.agent-team/install.mjs --target /path/to/your-project
# update later: git -C ~/.agent-team pull && re-run the same install command
```

### 3) npx from GitHub (no clone)
```bash
npx --yes github:dimasawp/agent-team install --target /path/to/your-project
# pin a release: npx --yes github:dimasawp/agent-team#vX.Y.Z install --target .
```

Re-run the same install command to update (idempotent). `--dry-run` to preview, `--force` to overwrite non-managed files, `--uninstall` to remove managed files (run state kept).

### Test an install (from a local clone of this repo)
```bash
# preview (no changes)
node /path/to/agent-team/install.mjs --target /path/to/your-project --dry-run
# install
node /path/to/agent-team/install.mjs --target /path/to/your-project
# then in your project:
#   tell the agent: "Read AGENT-TEAM.md and follow it."
#   node .team/bin/team.mjs detect --write
#   node .team/bin/team.mjs status
# uninstall managed files (keeps .team/plan.md, tasks/, review/, archive/, project.json)
node /path/to/agent-team/install.mjs --target /path/to/your-project --uninstall
```
(Windows PowerShell: use `node C:path	oagent-teaminstall.mjs --target C:path	oyour-project`.)

## Use
1. Tell your agent: **"Read AGENT-TEAM.md and follow it."** (or paste its contents into your tool's instructions file, e.g. `AGENTS.md` / `CLAUDE.md`).
2. Give it your goal. It triages SOLO vs TEAM, plans in `.team/`, delegates (sr/jr), verifies, reviews.
3. Useful CLI:
   - `node .team/bin/team.mjs detect --write` — detect stack -> `.team/project.json` (review/edit)
   - `node .team/bin/team.mjs verify` — run lint/typecheck/test from project.json
   - `node .team/bin/team.mjs guard .team/tasks/T-xx.md` — enforce allowed_files
   - `node .team/bin/team.mjs status` — resume a run
   - `node .team/bin/team.mjs version` — show version

## How to update
- **Source (clone):** `git -C ~/.agent-team pull` then re-run install.
- **npx:** re-run with the desired `#vX.Y.Z` (or latest).
- **Manual:** re-copy `core/bin`, `core/templates`, and `AGENT-TEAM.md`.
- `install` re-run is safe (idempotent; managed files updated, your run state untouched). `team version`/`status` can remind you; no auto-update.

## Repo layout
```
core/        bin/ templates/ PROTOCOL.md roles/   <- SINGLE source of truth
adapters/
  generic/   AGENT-TEAM.md                         <- generated from core
archive/     agent-team-kit/ (frozen reference)
docs/        notes (e.g. RELEASING.md)
```
Change roles/protocol in `core/` only, then regenerate `AGENT-TEAM.md`.

## Notes
- `.team/` is run state (gitignore it in your project). `.team/config.json` holds no secrets (env var names only).
- No slash commands (`/team /solo /resume`) in generic to avoid clashing with host tools.
- Generic = works everywhere. Host-specific native adapters (optional, later) may add UX (picker/permissions/model-per-role) but are not required.
- License: MIT.
