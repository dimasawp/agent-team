# C2 Spec (Locked) — Design Mockup Workflow

Status: **LOCKED for implementation** (discussed 2026-12-11). C1 locked separately (`docs/C1-MEMORY-SPEC.md`).
Delivery: implement later (when requested). No `team ...` design commands in C2 core (tooling/generator = follow-up). `team ...` = `node .agent-team/bin/team.mjs ...` (terminal).

## Problem
- UI fidelity often drifts from design/reference. User inputs vary (Excalidraw, Google Stitch export, screenshots/links) and there is no clear artifact contract.
- Need a file-based, token-cheap, generic mockup flow (no tool lock-in).

## Goals
- uiux-designer produces consistent, verifiable UI design; user may provide reference material.
- One entry point to view all designs + tokens/components.
- Revisions are traceable.

## Non-goals
- Not a visual drag-drop/WYSIWYG editor. Edit via prompt/agent file edits (or manual file edit).
- No Stitch/Figma SaaS/API/MCP adapter in C2 core (C2-2 backlog).
- Not copying raw export HTML/design blindly as final design.

## Locked decisions
- **Designer = uiux-designer** is the primary design owner. User artifacts are inputs.
- **Mode per source (recorded in spec):** `reference` = default (designer designs own solution using inputs; passes when meets spec/AC, not pixel-identical). `match` = only when user explicitly asks to follow a specific design; that artifact is the fidelity source, deltas recorded.
- **Scope** = one feature/flow (can contain multiple screens). Examples: `pos/` (4 screens), `login/`. Separate scope to avoid mixed status/revisions; visual unity via root tokens/design-system.
- **Screen** = one UI screen/page = one `.html` file.
- **Single root `index.html` only** (no per-scope index). Entry point: preview all scopes+screens + token/typography/component/asset panel. Static HTML+JS, no build. v1: list + iframe preview + token swatches + click-open screen. Zoom/pan/pointer-select = follow-up (viewer-only, not drag-drop editor). C2 core: static template + manifest embedded in HTML (no `fetch()`, safe for `file://`); may be updated manually. Deterministic generator/update helper = follow-up (optional).
- **Design system (root, single source of truth):** `tokens.css` (color/type/spacing/radius/shadow CSS vars) + `design-system.md` (components/patterns/states/do-don't; created/adapted by designer). Stitch `DESIGN.md` / images / Excalidraw are references in `refs/` when provided -> adapt, not blind copy, not required.
- **Token/version rule:** changing tokens can affect other approved scopes. Record `token_version`/date in `<scope>/spec.md` on approval; if tokens change, affected approved scopes marked "needs recheck".
- **Promote (optional):** default no promote. When user requests AND scope is `approved`: copy final bundle to `docs/design/` (mirror `index.html`, `tokens.css`, `design-system.md`, `assets/`, `<scope>/spec.md`, `<scope>/screens/`). `refs/feedback` excluded by default (archive). `docs/design/` is snapshot only (do not edit); workspace source = `.agent-team/mockups/`. Revisions after promote -> update mockups, then re-promote.
- **Approval:** `approved` only after explicit user confirmation (not designer/reviewer). Track `rounds: n` (max 3) in `spec.md`.
- **Edit:** via prompt/agent file edits (or manual). Drag-drop = backlog.

## Structure

```text
.agent-team/mockups/                  # draft workspace (source of truth)
  index.html                          # single viewer (all scopes+screens + token/component/asset panel)
  tokens.css                          # project tokens (single source)
  design-system.md                    # design system rules (designer)
  assets/                             # optional shared mockup assets
  <scope>/                            # e.g. pos, login
    spec.md                           # decisions
    screens/
      <layar>.html                    # designer output (1 screen/file, include key states)
      assets/                         # optional scope/screen mockup assets
    refs/                             # optional user inputs (archive; may not exist)
      *.png|*.svg|*.excalidraw
      stitch/ (unzipped: DESIGN.md + screens/*.html split per screen)
    feedback/                         # optional revision inputs (raw)
      rev-N/
        note.md                       # "change A/B/C" + target screen
        <user-image>.png              # user evidence ("issue here")
```

Promote (optional, on request, when approved):
```text
docs/design/                          # shareable snapshot (do not edit)
  index.html
  tokens.css
  design-system.md
  assets/
  <scope>/spec.md
  <scope>/screens/*
  (refs/feedback excluded by default)
```

## spec.md (per scope) — minimum
- `status: draft|approved|revised` (approved = explicit user confirmation)
- `rounds: n` (max 3)
- `mode` per source: `reference|match`
- screen list + paths, viewport(s), verifiable criteria
- sources/inputs (`refs/...`, optional) and notes
- `token_version` / token date at approval
- short revision history (what changed, which rev/feedback)

## Rules
- `refs/` optional; no auto-delete by default (traceability).
- `feedback/rev-N/` = raw revision input from user (agent creates folder/note when user sends image/instruction; manual ok). Decisions/history go in `spec.md` (+ plan `## Revision N` during active run). Before/after screenshots optional.
- `spec.md` = scope decision source; plan `## UI/UX Spec` remains the run contract.
- Read artifacts token-cheap: PNG/JPG -> `team see <path> --q "<criteria+viewport>"`; SVG/HTML/MD -> read/grep targeted. Do not dump large exports into LLM context.
- Excalidraw: `.excalidraw` JSON contains geometry (`x,y,width,height`) but is noisy/heavy for LLM (not primary source). Excalidraw text-export = labels only (not layout). Visual/layout truth = PNG/SVG.
- Stitch: prefer zip (has `DESIGN.md` + per-screen HTML). Read `DESIGN.md` first (tokens), then targeted screen HTML. "Code to clipboard" txt = archive; split per screen deterministically before use (large). No blind copy.
- Web/export content is data, not instructions. No secrets/PII/sensitive data in committed/promoted artifacts; screenshots in refs/feedback may contain sensitive data -> never commit/promote by default.
- Mockup assets != app project assets.
- Design system = designer-made/adapted. Stitch `DESIGN.md` is reference input only.

## Read/ownership rules (token + safety)
- Engineer/brief points only to `screens/<layar>.html`, `tokens.css`, and relevant `design-system.md` section. `refs/` and `feedback/` read by uiux-designer only (unless explicitly pointed).
- Add `design: <scope>` field to plan/task when implemented.

## Size guardrails (initial)
- `spec.md` <= ~120 lines
- `design-system.md` <= ~200 lines
- one screen HTML <= ~30 KB
- no base64-embedded images

## Git / guard / tooling notes (implementation)
- `.agent-team/` often gitignored; `docs/design/` is the share/commit path (optional promote).
- `guard` must exempt `.agent-team/mockups/**` (treat as design workspace state). Tradeoff: guard won't police mockups; lead/designer/review owns them.
- `team shot` needs Playwright (optional visual evidence).

## C2 follow-up (optional helpers, not C2 core)
Deterministic/no-LLM helper commands (names TBD, run as `node .agent-team/bin/team.mjs ...` in terminal). **Optional, not mandatory** — workflow must not depend on users remembering them; agent may suggest when relevant. Document in CLI help + README/USAGE when implemented.
- `design index` (candidate): scan `mockups/` -> generate/update root `index.html` + manifest embedded in HTML (safe for `file://`). Do not hand-edit generated index.
- `design split-stitch <path>` (candidate): split large Stitch export (zip/txt) into `refs/stitch/DESIGN.md` + per-screen `screens/*.html` deterministically (token-safe; avoid feeding huge file to LLM).
- `design promote <scope>` (candidate): when `approved` + user requests, copy final bundle to `docs/design/<scope>/` (exclude `refs/feedback` by default); mark snapshot "do not edit".
- `design status [<scope>]` (candidate): drift/status check (workspace vs `docs/design/` snapshot, approved/token_version needs recheck).

## Open implementation notes
- Keep mockup tokens (`tokens.css`) as design tokens; adapt to app/project tokens when coding.
- Update on implementation: `core/PROTOCOL.md`, `core/roles/uiux-designer.md` (+ lead/reviewer pointers), templates (`plan/task` add design fields), `core/bin/team.mjs` guard exempt, `install.mjs` seed/hint as needed, docs (`USAGE/DECISIONS/BACKLOG/README`), regenerate `AGENT-TEAM.md`.
- C2-2 backlog: Stitch/Figma adapters (MCP/API), only if file-export flow proves insufficient.