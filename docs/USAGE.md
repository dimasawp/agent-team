# Usage (detail)

Short reference. Source of truth = `core/PROTOCOL.md` and `AGENT-TEAM.md`.

## Install
- See README. Install copies managed files into `.agent-team/` and `AGENT-TEAM.md`. Re-run to update (idempotent). Run state is never overwritten.
- After install/update/new session: tell the agent `Read AGENT-TEAM.md and follow it.`

## Modes
- `N` (Native, default): agent works alone. Small/single-layer tasks.
- `T-S` (Team single-model): team flow, all roles same model.
- `T-M` (Team multi-model): team flow, primary/secondary models (chosen by user; assignment is host-specific).

Agent asks goal + mode (and model for S/M). It must not guess.

## Run state (`.agent-team/`)
- `active.json` — active run pointer (`run, mode, status, models`). Read first.
- `plans/YYYYMMDD-<slug>.<status>.md` — one file per run (plan + `## Result` + `## Revision N`). Status: `draft|active|paused|blocked|done|canceled`.
- `tasks/T-xx.md` — brief + appended `## Result` (active run only).
- `reviews/T-xx.review.md` — review (active run only; Team writes per task). Optional security review: `reviews/<id>.security.md` (shown by `status`).
- `project.json` (detect output) / `config.json` (local config; no secrets, env var names only).
- `memory.md` — durable project memory (share-safe): snapshot/project map, decisions, prefs, lessons. Hint only; verify before action. No secrets/PII/env values.
- `resume.md` — local session resume pointer (next step + pointers; not run source of truth). `memory.local.md` optional local personal prefs.
- Preferences in memory = stable share-safe **project** preferences only (not personal/per-session model choices; those belong in `config.json`/`active.json` or local `memory.local.md`).
- `manifest.json` — managed-file manifest (installer).

Only one run `active` at a time. New run: confirm, clear `tasks/`+`reviews/` (summary stays in plan), then set new `active.json`. Revision/follow-up: same run+mode, edit same plan file (no re-triage to N).

## Commit policy (`config.json`)
```json
{ "git": { "commit": "ask" } }
```
- `ask` (default): ask user before committing.
- `auto`: agent may commit (Conventional Commits). Never push.
- `never`: do not commit.
Never push. Never run destructive git unless user asked.

## UI work
- When work touches UI: plan must include `## UI/UX Spec` (flow, CRUD/aksi or explicit out-of-scope, states loading/empty/error/success, validation, layout+viewport/responsive, basic a11y, visual verification criteria).
- Mockup/prototype only when user requests (text wireframe or static HTML/CSS ok). Record mockup path in plan; implementation must follow spec/mockup.

## On-demand roles (strict)
- `uiux-designer`, `architect`, `security-auditor` — NOT default. Use only when trigger is real AND lead/user approves.
- N/T-S: lead/engineer wears the hat. T-M: separate role/model only when load/focus is real.
- Artifacts/gates: UI spec+mockup fidelity; design/ADR+migration+rollback; security review (`pass|revise|risk-accepted`, file `reviews/<id>.security.md`).

## Images / documents
- View images via `node .agent-team/bin/team.mjs see <path> --q "<criterion>"` (path anywhere). Do not attach images. Needs vision model + API key env (see `config.json` `vision`).
- PDF/Word/Excel: `see` not supported; export to image or read as text.

## Optional helpers
- `node .agent-team/bin/team.mjs memory check` — sanity-check `memory.md` (header/date/ref/path, line limit). Optional helper (no LLM, no auto-fix); workflow does not require it.


## First-time C1 / memory sweep (existing project)
- Installer seeds `memory.md` + `resume.md` (never overwrites) and does NOT auto-fill content or auto-edit `.gitignore` (project-owned).
- After install/update, ask the lead to sweep/fill memory, e.g.: `Index/sweep this project and fill .agent-team/memory.md now (edit the file, not chat) using C1 format (Snapshot/Project map/Decisions/Preferences(project)/Lessons). Fill every section from actual project state. Each bullet dated + ref:. No secrets/PII/env values. Do not put personal/per-session model or mode choices in Preferences (project). Memory = hint; verify against code/state.`
- `.gitignore` choice (project-owned): ignore all `.agent-team/` (simple) OR share-selective (`.agent-team/*` + `!.agent-team/memory.md`).

## Migration from old `.team/`
1. Re-run install (creates `.agent-team/` managed files + seeds `active.json`).
2. Ask agent: `Read AGENT-TEAM.md and follow it.` and migrate old `.team/` content into `.agent-team/` (plan -> `plans/YYYYMMDD-<slug>.<status>.md`, tasks -> `tasks/T-xx.md` with `## Result`, set `active.json`).
3. Remove old `.team/` manually when satisfied.
