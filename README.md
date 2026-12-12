# Agent Team (generic-only, v0.1.1)

Agent-agnostic "agent team" workflow: a small protocol + a zero-dependency CLI that any coding agent can follow (OpenCode, Claude Code, Codex, Cursor, Windsurf, Aider, etc.). No host-specific wiring, no slash commands.

**Source of truth:** `core/` (roles + protocol + CLI + templates). `adapters/generic/AGENT-TEAM.md` is generated from core — do not hand-edit it.

## What's inside
- `core/bin/team.mjs` — CLI (Node >= 18, no deps): `detect|verify|guard|status|see|shot|version`
- `core/PROTOCOL.md` + `core/roles/*.md` — workflow & role definitions (single source)
- `core/templates/` — plan/task templates
- `adapters/generic/AGENT-TEAM.md` — one drop-in instruction file for any agent (generated)
- `install.mjs` — optional copier (install = copy, re-run = update)

## Modes
- **N (Native, default):** agent works alone on small/single-layer tasks.
- **T-S (Team-S, single-model):** team flow (plan/brief/delegate/verify/review), all roles same model.
- **T-M (Team-M, multi-model):** same team flow, roles may use different models (primary/secondary) as chosen by the user.

## Install (pick one)

### 1) Manual (no installer, most transparent)
```bash
mkdir -p .agent-team/bin .agent-team/templates .agent-team/roles
cp -r /path/to/agent-team/core/bin/* .agent-team/bin/
cp -r /path/to/agent-team/core/templates/* .agent-team/templates/
cp -r /path/to/agent-team/core/roles/* .agent-team/roles/
cp /path/to/agent-team/core/PROTOCOL.md .agent-team/PROTOCOL.md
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
#   node .agent-team/bin/team.mjs detect --write
#   node .agent-team/bin/team.mjs status
# uninstall managed files (keeps plans/tasks/reviews/project.json/config/active)
node /path/to/agent-team/install.mjs --target /path/to/your-project --uninstall
```
(Windows PowerShell: use `node C:\path\to\agent-team\install.mjs --target C:\path\to\your-project`.)

## Use
1. Tell your agent: **"Read AGENT-TEAM.md and follow it."** (or paste its contents into your tool's instructions file, e.g. `AGENTS.md` / `CLAUDE.md`). Do this on every new session and after an update. (No auto-load; to avoid repeating it, add that line to your tool's instructions file such as `AGENTS.md`/`CLAUDE.md`.)
2. The agent will ask your goal and which mode (**N default / T-S / T-M**) — it will not guess what to build. Answer the goal; if S/M tell it which model(s) to use.
3. Useful CLI (run as `node .agent-team/bin/team.mjs ...`; no global `team` binary):
   - `node .agent-team/bin/team.mjs detect --write` — detect stack -> `.agent-team/project.json` (review/edit)
   - `node .agent-team/bin/team.mjs verify` — run lint/typecheck/test from project.json
   - `node .agent-team/bin/team.mjs guard .agent-team/tasks/T-xx.md` — enforce allowed_files
   - `node .agent-team/bin/team.mjs status` — show active run (reads `active.json`)
   - `node .agent-team/bin/team.mjs memory check` — optional memory.md sanity check (no LLM)
   - `node .agent-team/bin/team.mjs version` — show version

## Run state (`.agent-team/`)
- `active.json` — pointer to the active run (`run`, `mode`, `status`, `models`).
- `plans/YYYYMMDD-<slug>.<status>.md` — one file per run (plan + result). Status: `draft|active|paused|blocked|done|canceled`.
- `tasks/T-xx.md` — task brief + result (active run only). `reviews/T-xx.review.md` (Team: written per task). `status` also shows `*.security.md` when present.
- `project.json` / `config.json` — project config (config holds no secrets, env var names only).
- `memory.md` — durable project memory (share-safe, no secrets/PII/env). `resume.md` — local resume pointer across model/session change (hint; verify against code/state). `memory.local.md` is optional local-only.
- First-time C1 on an existing project: after install (seeds files) ask the lead to sweep/fill memory, e.g. `Index/sweep this project and fill .agent-team/memory.md now (edit the file, not chat) using C1 format (Snapshot/Project map/Decisions/Preferences(project)/Lessons). Fill every section from actual project state. Each bullet dated + ref:. No secrets/PII/env values. Do not put personal/per-session model or mode choices in Preferences (project). Memory = hint; verify against code/state.` Preferences in memory = stable share-safe **project** preferences only (not personal/per-session model choices).
- Revisions update the SAME plan file (`## Revision N`). A follow-up continues the same run/mode (no re-triage to N). If a primary model hits quota, the agent asks you how to proceed (no silent switch).

## How to update
- **Source (clone):** `git -C ~/.agent-team pull` then re-run install.
- **npx:** re-run with the desired `#vX.Y.Z` (or latest).
- **Manual:** re-copy `core/bin`, `core/templates`, and `AGENT-TEAM.md`.
- `install` re-run is safe (idempotent; managed files updated, your run state untouched). After update, start a new session and ask the agent to "Read AGENT-TEAM.md and follow it." again.

## Repo layout
```
core/        bin/ templates/ PROTOCOL.md roles/   <- SINGLE source of truth
adapters/
  generic/   AGENT-TEAM.md                         <- generated from core
scripts/     gen-generic.mjs                       <- regenerates AGENT-TEAM.md
docs/        notes (e.g. RELEASING.md)
```
Change roles/protocol in `core/` only, then regenerate `AGENT-TEAM.md` (`node scripts/gen-generic.mjs`).

## On-demand roles (strict, lead/user-approved)
- `uiux-designer`, `architect`, `security-auditor` live in `core/roles/` but are **not default**. Use only when trigger is real AND lead/user approves.
- N/T-S: lead/engineer wears the hat (checklist). T-M: may be a separate role/model only when load/focus is real.
- Triggers: UI-heavy/fidelity miss/mockup requested -> uiux-designer. New design/large refactor/stack migration/cross-module change -> architect. Public/auth/payment/PII/upload/secrets/pre-release/incident -> security-auditor.

## Notes
- `.agent-team/` is run state (gitignore it in your project). `.agent-team/config.json` holds local settings (no secrets), e.g. `git.commit`: `ask|auto|never` (default `ask`). Agent never pushes.
- UI work: plan includes `## UI/UX Spec` checklist (flow, CRUD/out-of-scope, states, validation, viewport/a11y, visual criteria). Visual mockup/prototype only when you request it (text wireframe or static HTML/CSS is fine).
- Images: use `node .agent-team/bin/team.mjs see <path> --q "<criterion>"` (path can be anywhere; needs vision model + env key configured) — don't attach images. PDF/Word/Excel not supported by `see` (export to image or read as text).
- More: `docs/USAGE.md`, `docs/RELEASING.md`, `docs/DECISIONS.md`, `docs/BACKLOG.md`, `CHANGELOG.md`.
- No slash commands (`/team /solo /resume`) in generic to avoid clashing with host tools.
- Generic = works everywhere. Host-specific native adapters (optional, later) may add UX but are not required.
- License: MIT.
