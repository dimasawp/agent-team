#!/usr/bin/env node
// Regenerate adapters/generic/AGENT-TEAM.md from core/ (single source of truth).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8').trimEnd();
const proto = read('core/PROTOCOL.md');
const roles = ['lead', 'engineer-sr', 'engineer-jr', 'reviewer']
  .map((n) => read(`core/roles/${n}.md`)).join('\n\n---\n\n');

const out = `<!-- GENERATED from core/PROTOCOL.md + core/roles/*.md. Edit core/, then regenerate. -->\n# Agent Team (generic)\n\nUse this with ANY coding agent (OpenCode, Claude Code, Codex, Cursor, etc.). No slash commands, no host-specific wiring.\n\n## How to use\n- Read this file, then follow the protocol below.\n- Run CLI (no install needed beyond Node >= 18): \`node .team/bin/team.mjs <command>\` (from project root).\n- State lives in \`.team/\` (plan/tasks/review/result). It is the source of truth.\n- To act as a role, follow that role's section exactly. For a delegated task, give the engineer only: \`Execute .team/tasks/T-xx.md\`.\n\n---\n\n${proto}\n\n---\n\n## Roles (full)\n\n${roles}\n`;

fs.mkdirSync(path.join(root, 'adapters/generic'), { recursive: true });
fs.writeFileSync(path.join(root, 'adapters/generic/AGENT-TEAM.md'), out);
console.log(`generated adapters/generic/AGENT-TEAM.md (${out.split('\n').length} lines)`);
