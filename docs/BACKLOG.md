# Backlog / Future ideas (not now)

Notes for future development. Not in v0.1.0 scope.

## 1) Shared memory (cross agent/model) — C1 implemented on dev (pending dogfood/release)
- Spec: `docs/C1-MEMORY-SPEC.md` (locked). C1 core: `memory.md` (share-safe) + `resume.md` (local) + `memory.local.md` (optional local) + rules/guard/installer/docs.
- C1 follow-up (same release): `team memory check` (CLI, no LLM, optional helper) — header/limit/date+ref/path-exists check.
- When model/session changes, durable context stays available; agent reads only relevant sections (token-cheap).

## 2) Design mockup workflow (C2) — specced (pending C1 release)
- Spec: `docs/C2-DESIGN-SPEC.md` (locked). C2 core (file-based, no `team` design commands): uiux-designer workspace `.agent-team/mockups/` (root `index.html` viewer + `tokens.css` + `design-system.md` + per-scope `spec.md`/`screens/`/`refs/`/`feedback/`), reference/match modes, promote-to-`docs/design/` on approved+request.
- C2 follow-up (optional helpers, deterministic/no-LLM, **not mandatory**; command names TBD): generate/update root `index.html` + embedded manifest; split large Stitch export into `refs/stitch/` + per-screen files; promote snapshot to `docs/design/`; drift/status check (mockups vs snapshot, token_version/recheck). Viewer zoom/pan/pointer-select = follow-up (viewer-only).
- C2-2 backlog: Stitch/Figma/Paper adapters (MCP/API) only if file-export flow is insufficient. Core owns the artifact contract; adapters are optional.

## 3) Additional roles
- Existing (on-demand, strict): `uiux-designer`, `architect`, `security-auditor` (see DECISIONS + `core/roles/`). Not default; only when trigger is real and lead/user approves.
- Next candidates (wait for evidence): perf/qa/etc.
- Pattern stays: trigger + artifact+gate + benefit>overhead. N/T-S = hat/checklist; T-M = separate only when load/focus is real.

## Related notes (current decisions)
- UI/UX spec (checklist) wajib saat pekerjaan menyentuh UI, di semua mode (N/T-S/T-M).
- Visual mockup/design is created only when the user requests it.
