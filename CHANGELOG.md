# Changelog

## 0.1.2 - 2026-12-12

### Added
- C1 project memory/resume: `.agent-team/memory.md` (durable, share-safe) + `.agent-team/resume.md` (local resume pointer) + optional `.agent-team/memory.local.md`. Protocol/lead rules: lead-only, read on session start, sweep before pause/blocked/done/model-session change; memory is hint (verify against code/state); no secrets/PII/env values.
- C1 follow-up: `team memory check` (optional helper, no LLM, no auto-fix) for memory.md sanity checks.
- Specs locked: `docs/C1-MEMORY-SPEC.md`, `docs/C2-DESIGN-SPEC.md`.
- Quick-start prompts in generated `AGENT-TEAM.md`/PROTOCOL for new session and first-time memory sweep.

### Changed
- `guard` exempts memory/resume state files. Installer seeds `memory.md` and `resume.md` (no overwrite, no auto-fill).
- Memory/resume default content language clarified as English; `Preferences (project)` clarified as stable share-safe project prefs only (no personal/per-session model/mode choices).
- Docs/AGENT-TEAM regenerated for memory/resume workflow.

## 0.1.1 - 2026-12-11

### Added
- On-demand roles (strict, lead/user-approved, not default): `uiux-designer`, `architect`, `security-auditor` with triggers + artifacts/gates. N/T-S = hat/checklist; T-M = separate role/model only when load/focus is real.
- `guard --strict` option; `status` reports on-demand security review files (`<id>.security.md`).

### Changed
- Protocol/lead/README/USAGE/DECISIONS/BACKLOG updated to document on-demand role triggers and artifacts.
- `guard` treats `.agent-team/` run-state as exempt and allows sibling-task allowed files by default (use `--strict` for old behavior).
- Installer copies all `core/templates/*` and `core/roles/*` (on-demand roles + review template no longer missed).

### Removed
- Frozen `archive/agent-team-kit/` reference.

## 0.1.0 - 2026-12-10

Initial generic-only agent-team release.

### Added
- Core protocol + roles (`lead`, `engineer-sr`, `engineer-jr`, `reviewer`) as single source of truth (`core/`).
- Generic adapter `adapters/generic/AGENT-TEAM.md` generated from core (no host-specific wiring).
- CLI `core/bin/team.mjs` (Node >= 18, no deps): `version`, `status`, `detect`, `verify`, `guard`, `see`, `shot`.
- Templates: plan, task, review, result (section format).
- Installer `install.mjs` (copy, idempotent re-run, dry-run/force/uninstall) + manual copy path.
- Run state layout `.agent-team/`: `active.json` (pointer), `plans/YYYYMMDD-<slug>.<status>.md`, `tasks/T-xx.md`, `reviews/T-xx.review.md`, `project.json`, `config.json`.
- Modes: `N` (Native, default), `T-S` (Team single-model), `T-M` (Team multi-model); status enum `draft|active|paused|blocked|done|canceled`.
- UI/UX Spec checklist required when work touches UI (all modes); mockup/prototype only on user request.
- Commit policy config: `.agent-team/config.json` `git.commit` = `ask|auto|never` (default `ask`); never push.
- Docs: README, RELEASING, DECISIONS, BACKLOG. MIT license.

### Notes
- No auto-update; re-run install to update. After update, ask agent to `Read AGENT-TEAM.md and follow it.`
