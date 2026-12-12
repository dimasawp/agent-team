# Decisions

Short record of important decisions.

## 2026-12-11 — C1 shared memory/resume (locked)

### Decision
- **C1 core (spec locked):** `.agent-team/memory.md` (share-safe, durable: snapshot/project map/decisions/prefs/lessons) + `.agent-team/resume.md` (local resume pointer) + `.agent-team/memory.local.md` (optional local). Lead-only read/write; memory = hint (verify against code/state). No secrets/PII/env values. Default content language: English. Soft limit ~150 lines/~2k tokens.
- **Delivery:** 1 release, 2 commits (C1 core then `team memory check` no-LLM, optional helper). Guard exempts memory/resume/local.

## 2026-12-11 — C2 design mockup workflow (locked)
- **C2 core (spec locked):** `.agent-team/mockups/` workspace (root `index.html` viewer + embedded manifest, `tokens.css` + `design-system.md` root single source of truth, per-scope `spec.md`/`screens/`/`refs/`/`feedback/`). uiux-designer owns design; `reference` default, `match` only on explicit user request. `approved` only on explicit user confirmation; promote to `docs/design/` optional (snapshot, no refs/feedback by default).
- **C2 follow-up (optional, not C2 core):** deterministic/no-LLM helpers (names TBD) for index+manifest generation, Stitch split, promote snapshot, drift/status check. **Optional/not mandatory.**
- **C2-2 backlog:** Stitch/Figma/Paper adapters (MCP/API) only if file-export flow is insufficient.
- Spec: `docs/C1-MEMORY-SPEC.md`. C2 spec: `docs/C2-DESIGN-SPEC.md`.

## 2026-12-10 — UI/UX spec, mockup, and when to add roles

### Context
- Trial note: per-task review `.md` was sometimes missing; features were missed (example: category existed but product edit was missing); UI/UX felt too simple.
- User often provides mockup images as reference (root of project), through many iterations. (Shown in chat; 3 sample mockups were **not** stored/committed to the repo.)

### Decision
- **Option A (current):** UI/UX spec is **required when work touches UI** for all modes (N/T-S/T-M). Form: `## UI/UX Spec` section in plan (markdown checklist + short text): flow/screens, CRUD/actions completeness (or explicit `out of scope`), states (loading/empty/error/success) + validation, layout+viewport/responsive, basic a11y, visual verification criteria.
- **Visual mockup/design (beyond spec) is created only when the user requests it.** Can be requested before/during/after implementation, in any mode.
  - N: lead does it.
  - T-S: lead/engineer (temporary hat, same model).
  - T-M: assigned to engineer/lead; separate role only when load is real.
  - Safe default for text-only: text/ASCII wireframe or static HTML/CSS prototype. Image mockup via external design tool = backlog.
- **Per-task review file is required** in Team: `reviews/T-xx.review.md` (can be brief), including AC/CRUD/UI completeness check.
- **Reference images:** use `node .agent-team/bin/team.mjs see <path> --q "<criterion>"` (path can be anywhere). Do not attach images to chat. `see` = external vision model (needs config/env), not the main model's native vision. PDF/Word/Excel: `see` not supported; export/screenshot to image or read as text.
- **Add new role: NOT now.** Start from checklist/gate (A) -> escalate to a role only when A proves insufficient.
  - Role trigger: real+repeated problem, clear artifact+gate, benefit > overhead.
  - N/T-S: lead/engineer wears the hat + checklist/gate (no new role file). T-M: consider a separate role/model only when load is real.
  - Do not create many dormant roles at once (YAGNI, desync/dual-source risk). Enable per trigger.
- **Candidate triggers (examples):** `uiux-designer` when project is UI-heavy / mockups requested very often / UI quality keeps missing despite A / needs visual focus in T-M. `architect` when system is complex and needs ADR. `security-auditor` when auth/payment/PII/sensitive perimeter.

### Implementation status
- **v0.1:** Option A — UI/UX spec checklist required when UI is touched (all modes), mockup only on request, per-task review file required, image rule uses `team see`.
- **v0.1.1:** added 3 on-demand roles `uiux-designer`, `architect`, `security-auditor` (+ gate/artifact). Strict: active only when trigger is real AND lead and/or user requests/approves; N/T-S = hat+checklist (no separate role), T-M = separate role/model only when load is real. Not default.
- Sample mockup files deleted; not committed.
