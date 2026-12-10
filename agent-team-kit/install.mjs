#!/usr/bin/env node
// Agent Team installer for OpenCode. Zero dependencies, Node >= 18.
//   node install.mjs --scope user|project|local [--target DIR] [--lead p/m] [--sr p/m] [--jr p/m] [--reviewer p/m]
//                    [--vision-model m] [--vision-base-url URL] [--vision-key-env VAR] [--yes] [--dry-run] [--force]
//   node install.mjs --uninstall --scope ... [--target DIR]
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import readline from 'node:readline/promises';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const VERSION = '0.1.0';
const MARK = `<!-- agent-team:managed v${VERSION} -->`;
const MANAGED_RE = /<!-- agent-team:managed/;
const AGENTS = ['lead', 'engineer-sr', 'engineer-jr', 'reviewer'];
const COMMANDS = ['team', 'solo', 'resume'];
const TEMPLATES = ['plan.md', 'task.md', 'result.md'];
const fwd = (p) => p.replace(/\\/g, '/');
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function parseArgs(a) {
  const o = {};
  for (let i = 0; i < a.length; i++) {
    if (!a[i].startsWith('--')) continue;
    const k = a[i].slice(2); const n = a[i + 1];
    if (n === undefined || n.startsWith('--')) o[k] = true; else { o[k] = n; i++; }
  }
  return o;
}
const args = parseArgs(process.argv.slice(2));
const dry = !!args['dry-run'];
const log = (...m) => console.log(...m);

function usage() {
  log(`Agent Team installer v${VERSION}
  node install.mjs --scope user|project|local [--target DIR]
       [--lead provider/model] [--sr provider/model] [--jr provider/model] [--reviewer provider/model]
       [--vision-model id] [--vision-base-url URL] [--vision-key-env ENVVAR]
       [--yes] [--dry-run] [--force]
  node install.mjs --uninstall --scope ... [--target DIR]

scope: user    -> ~/.config/opencode (global; nothing shows up in git)
       project -> <target>/.opencode + .team (commit it to share with the team)
       local   -> same as project, but excluded via .git/info/exclude (private)
Models left empty inherit the model of the session (single-model mode).`);
}

function layout(scope, target) {
  const xdg = process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config');
  const oc = path.join(xdg, 'opencode');
  if (scope === 'user') {
    const teamHome = path.join(xdg, 'agent-team');
    return { agentsDir: path.join(oc, 'agents'), commandsDir: path.join(oc, 'commands'), teamHome,
      TEAM: `node "${fwd(path.join(teamHome, 'bin', 'team.mjs'))}"`, TEAM_HOME: fwd(teamHome) };
  }
  const teamHome = path.join(target, '.team');
  return { agentsDir: path.join(target, '.opencode', 'agents'), commandsDir: path.join(target, '.opencode', 'commands'), teamHome,
    TEAM: 'node .team/bin/team.mjs', TEAM_HOME: '.team' };
}

function render(text, vars) {
  let out = text.replace(/\{\{MARK\}\}/g, MARK).replace(/\{\{TEAM_HOME\}\}/g, vars.TEAM_HOME).replace(/\{\{TEAM\}\}/g, vars.TEAM);
  out = out.replace(/\{\{MODEL_LINE\}\}/g, vars.model ? `model: ${vars.model}` : '__DROP__');
  return out.split('\n').filter((l) => l !== '__DROP__').join('\n');
}

function put(dest, content, { managedCheck, force }, written) {
  const existed = fs.existsSync(dest);
  if (existed) {
    const cur = fs.readFileSync(dest, 'utf8');
    if (cur === content) { log(`  unchanged  ${dest}`); written.push(dest); return; }
    if (managedCheck && !MANAGED_RE.test(cur) && !force) { log(`  SKIPPED    ${dest}  (exists and is not managed by agent-team; use --force to overwrite)`); return; }
  }
  if (!dry) { fs.mkdirSync(path.dirname(dest), { recursive: true }); fs.writeFileSync(dest, content); }
  log(`  ${existed ? 'updated  ' : 'created  '}  ${dest}`);
  written.push(dest);
}

function upsertBlock(file, id, lines) {
  const begin = `# >>> agent-team ${id}`; const end = `# <<< agent-team ${id}`;
  const cur = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  const block = [begin, ...lines, end].join('\n');
  const re = new RegExp(`${esc(begin)}[\\s\\S]*?${esc(end)}\\n?`);
  const next = re.test(cur) ? cur.replace(re, block + '\n') : (cur && !cur.endsWith('\n') ? cur + '\n' : cur) + block + '\n';
  if (next === cur) return;
  if (!dry) { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, next); }
  log(`  updated    ${file}  (agent-team block)`);
}
function removeBlock(file, id) {
  if (!fs.existsSync(file)) return;
  const begin = `# >>> agent-team ${id}`; const end = `# <<< agent-team ${id}`;
  const cur = fs.readFileSync(file, 'utf8');
  const next = cur.replace(new RegExp(`\\n?${esc(begin)}[\\s\\S]*?${esc(end)}\\n?`), '\n').replace(/\n{3,}/g, '\n\n');
  if (next !== cur) { fs.writeFileSync(file, next); log(`  cleaned    ${file}`); }
}

function gitExcludePath(target) {
  const r = spawnSync('git rev-parse --git-path info/exclude', { shell: true, cwd: target, encoding: 'utf8' });
  if (r.status !== 0) return null;
  return path.resolve(target, r.stdout.trim());
}

function uninstall(scope, target) {
  const L = layout(scope, target);
  const mp = path.join(L.teamHome, 'manifest.json');
  if (!fs.existsSync(mp)) { log('Nothing to uninstall (manifest not found).'); return; }
  const m = JSON.parse(fs.readFileSync(mp, 'utf8'));
  for (const f of m.files || []) if (fs.existsSync(f)) { if (!dry) fs.rmSync(f); log(`  removed    ${f}`); }
  if (!dry) for (const b of m.blocks || []) removeBlock(b.file, b.id);
  if (!dry) fs.rmSync(mp, { force: true });
  for (const d of [path.join(L.teamHome, 'bin'), path.join(L.teamHome, 'templates'), L.agentsDir, L.commandsDir, L.teamHome]) {
    try { if (!dry) fs.rmdirSync(d); } catch { /* not empty: keep */ }
  }
  log('Uninstalled. Run state (.team/plan.md, tasks, archive) and project.json were left untouched.');
}

async function main() {
  if (args.help || args.h) return usage();
  const interactive = process.stdin.isTTY && !args.yes;
  let scope = args.scope;
  const models = { lead: args.lead, sr: args.sr, jr: args.jr, reviewer: args.reviewer };
  let vision = { model: args['vision-model'], baseUrl: args['vision-base-url'], apiKeyEnv: args['vision-key-env'] };

  if (interactive && !args.uninstall) {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    if (!scope) scope = (await rl.question('Scope [user/project/local] (default user): ')).trim() || 'user';
    log('Models use the form provider/model (see `opencode models`). Leave empty to inherit the session model.');
    for (const [k, label] of [['lead', 'lead'], ['sr', 'engineer-sr'], ['jr', 'engineer-jr'], ['reviewer', 'reviewer']]) {
      if (models[k] === undefined) models[k] = (await rl.question(`Model for ${label}: `)).trim() || undefined;
    }
    if (vision.model === undefined) vision.model = (await rl.question('Vision model id for `team see` (empty = skip): ')).trim() || undefined;
    if (vision.model && vision.baseUrl === undefined) vision.baseUrl = (await rl.question('Vision base URL (empty = https://integrate.api.nvidia.com/v1): ')).trim() || undefined;
    rl.close();
  }
  scope = scope || 'user';
  if (!['user', 'project', 'local'].includes(scope)) { log(`Unknown scope: ${scope}`); return usage(); }
  const target = path.resolve(typeof args.target === 'string' ? args.target : process.cwd());
  if (scope !== 'user' && !fs.statSync(target, { throwIfNoEntry: false })?.isDirectory()) { log(`Target is not a directory: ${target}`); process.exit(1); }
  if (args.uninstall) return uninstall(scope, target);

  for (const [k, v] of Object.entries(models)) if (typeof v === 'string' && !v.includes('/')) log(`  warning: model for ${k} ("${v}") does not look like provider/model`);
  const L = layout(scope, target);
  const written = []; const blocks = [];
  const opts = { managedCheck: true, force: !!args.force };
  log(`Installing Agent Team v${VERSION} (scope: ${scope}${dry ? ', dry-run' : ''})`);

  const modelFor = { lead: models.lead, 'engineer-sr': models.sr, 'engineer-jr': models.jr, reviewer: models.reviewer };
  for (const a of AGENTS) {
    const src = fs.readFileSync(path.join(HERE, 'agents', `${a}.md`), 'utf8');
    put(path.join(L.agentsDir, `${a}.md`), render(src, { ...L, model: typeof modelFor[a] === 'string' ? modelFor[a] : undefined }), opts, written);
  }
  for (const c of COMMANDS) {
    const src = fs.readFileSync(path.join(HERE, 'commands', `${c}.md`), 'utf8');
    put(path.join(L.commandsDir, `${c}.md`), render(src, { ...L }), opts, written);
  }
  put(path.join(L.teamHome, 'bin', 'team.mjs'), fs.readFileSync(path.join(HERE, 'bin', 'team.mjs'), 'utf8'), { managedCheck: false }, written);
  for (const t of TEMPLATES) put(path.join(L.teamHome, 'templates', t), fs.readFileSync(path.join(HERE, 'templates', t), 'utf8'), { managedCheck: false }, written);

  // vision config (never stores secrets: only the NAME of the env var holding the key)
  if (vision.model || vision.baseUrl || vision.apiKeyEnv) {
    const cp = path.join(L.teamHome, 'config.json');
    const cur = fs.existsSync(cp) ? JSON.parse(fs.readFileSync(cp, 'utf8')) : {};
    cur.vision = { ...(cur.vision || {}), ...Object.fromEntries(Object.entries(vision).filter(([, v]) => typeof v === 'string')) };
    put(cp, JSON.stringify(cur, null, 2) + '\n', { managedCheck: false }, written);
  }

  // keep run state out of git
  if (scope === 'project') {
    const lines = ['.team/plan.md', '.team/result.md', '.team/tasks/', '.team/review/', '.team/shots/', '.team/inbox/', '.team/archive/', '.team/config.json', '.team/manifest.json'];
    const gi = path.join(target, '.gitignore');
    upsertBlock(gi, 'state', lines); blocks.push({ file: gi, id: 'state' });
  } else if (scope === 'local') {
    const ex = gitExcludePath(target);
    if (!ex) log('  warning: target is not a git repository; nothing was added to .git/info/exclude');
    else {
      const lines = [...AGENTS.map((a) => `.opencode/agents/${a}.md`), ...COMMANDS.map((c) => `.opencode/commands/${c}.md`), '.team/'];
      upsertBlock(ex, 'local', lines); blocks.push({ file: ex, id: 'local' });
    }
  }

  if (scope !== 'user' && !dry) {
    const r = spawnSync(`node "${path.join(L.teamHome, 'bin', 'team.mjs')}" detect --write`, { shell: true, cwd: target, encoding: 'utf8' });
    if (r.stdout) log('  ' + r.stdout.trim());
  }
  const mp = path.join(L.teamHome, 'manifest.json');
  const manifest = { version: VERSION, scope, target: scope === 'user' ? null : target, files: written.filter((f) => f !== mp), blocks, createdAt: new Date().toISOString() };
  if (!dry) { fs.mkdirSync(L.teamHome, { recursive: true }); fs.writeFileSync(mp, JSON.stringify(manifest, null, 2) + '\n'); }

  log('\nDone. Next:');
  log('  1. Open OpenCode in your project and press Tab until the agent "lead" is selected (check: opencode agent list).');
  log('  2. Talk to lead, or use /solo <goal> and /team <goal>. After a quota cut or a new session: /resume.');
  if (vision.model) log(`  3. Vision: export the API key in the env var ${vision.apiKeyEnv || 'NVIDIA_API_KEY'} (the key itself is never stored).`);
  else log('  3. Vision is optional: re-run with --vision-model <id> to enable `team see`.');
  if (scope === 'user') log('  Tip: run state lives in <project>/.team/. Ignore it globally once: echo ".team/" >> ~/.config/git/ignore');
  if (scope === 'project') log('  Commit .opencode/, .team/bin, .team/templates, .team/project.json and .gitignore BEFORE the first run (the scope guard flags uncommitted tooling files).');
}
await main();
