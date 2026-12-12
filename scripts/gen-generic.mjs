#!/usr/bin/env node
// Regenerate adapters/generic/AGENT-TEAM.md from core/ (single source of truth).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8').trimEnd();
const proto = read('core/PROTOCOL.md');
// Only always-loaded roles are inlined. On-demand roles (uiux-designer, architect, security-auditor) stay as files in
// .agent-team/roles/ and are read only when triggered + approved, which keeps the always-loaded guide small.
const roles = ['lead', 'engineer-sr', 'engineer-jr', 'reviewer']
  .map((n) => read(`core/roles/${n}.md`)).join('\n\n---\n\n');

const out = `<!-- GENERATED from core/PROTOCOL.md + core/roles/*.md. Edit core/, then regenerate. -->
# Agent Team (generic)

Use this with ANY coding agent (OpenCode, Claude Code, Codex, Cursor, etc.). No slash commands, no host-specific wiring.

## How to use
- Read this file, then follow the protocol below.
- New session / after update: tell the agent \`Read AGENT-TEAM.md and follow it.\` (or put that line in \`AGENTS.md\`/\`CLAUDE.md\`).
- First-time memory on an existing project (or after memory reset): ask the agent to \`Index/sweep this project and fill .agent-team/memory.md now (edit the file, not chat) using C1 format (Snapshot/Project map/Decisions/Preferences(project)/Lessons). Fill every section from actual project state. Each bullet dated + ref:. No secrets/PII/env values. Do not put personal/per-session model or mode choices in Preferences (project). Memory = hint; verify against code/state. Then update .agent-team/resume.md with current pointer.\`
- Run CLI (no install needed beyond Node >= 18): \`node .agent-team/bin/team.mjs <command>\` (from project root).
- State lives in \`.agent-team/\` (active.json + plans/tasks/reviews/memory.md/resume.md). It is the source of truth.
- To act as a role, follow that role's section exactly. For a delegated task, give the engineer only: \`Execute .agent-team/tasks/T-xx.md\`.

---

${proto}

---

## Roles (full)

${roles}
`;

fs.mkdirSync(path.join(root, 'adapters/generic'), { recursive: true });
fs.writeFileSync(path.join(root, 'adapters/generic/AGENT-TEAM.md'), out);
console.log(`generated adapters/generic/AGENT-TEAM.md (${out.split('\n').length} lines)`);
