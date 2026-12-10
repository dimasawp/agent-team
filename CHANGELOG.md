# Changelog

## 0.1.0-dev (unreleased)

Initial generic-only agent-team (v0.1.0-dev).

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
- `agent-team-kit/` kept as frozen reference under `archive/agent-team-kit/`.
- No auto-update; re-run install to update. After update, ask agent to `Read AGENT-TEAM.md and follow it.`
