#!/usr/bin/env node
// Agent Team installer (generic-only). Zero dependencies, Node >= 18.
// Copies core/ -> <project>/.team/ and adapters/generic/AGENT-TEAM.md -> <project>/.
//   node install.mjs [--target DIR] [--dry-run] [--force] [--uninstall]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const VERSION = '0.1.0-dev';
const MARK = `<!-- agent-team:managed v${VERSION} -->`;
const MANAGED_RE = /<!-- agent-team:managed/;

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
  log(`Agent Team installer v${VERSION} (generic-only)
  node install.mjs [--target DIR] [--dry-run] [--force] [--uninstall]

Copies core/ -> <target>/.team/{bin,templates,roles,PROTOCOL.md}
and    adapters/generic/AGENT-TEAM.md -> <target>/AGENT-TEAM.md

Options:
  --target DIR   project directory (default: cwd)
  --dry-run      show what would change
  --force        overwrite files not managed by agent-team
  --uninstall    remove managed files (keeps .team/ run state)

Manual install (no installer): copy core/bin+core/templates -> .team/, copy adapters/generic/AGENT-TEAM.md -> project root.`);
}

function put(dest, content, { managedCheck, force }, written) {
  const existed = fs.existsSync(dest);
  if (existed) {
    const cur = fs.readFileSync(dest, 'utf8');
    if (cur === content) { log(`  unchanged  ${dest}`); written.push(dest); return; }
    if (managedCheck && !MANAGED_RE.test(cur) && !force) { log(`  SKIPPED    ${dest}  (exists, not managed by agent-team; use --force to overwrite)`); return; }
  }
  if (!dry) { fs.mkdirSync(path.dirname(dest), { recursive: true }); fs.writeFileSync(dest, content); }
  log(`  ${existed ? 'updated  ' : 'created  '}  ${dest}`);
  written.push(dest);
}

function readSrc(rel) { return fs.readFileSync(path.join(HERE, rel), 'utf8'); }

function install(target) {
  const teamHome = path.join(target, '.team');
  const written = [];
  const opts = { managedCheck: true, force: !!args.force };
  const unmanaged = { managedCheck: false, force: !!args.force };
  log(`Installing Agent Team v${VERSION} (generic-only${dry ? ', dry-run' : ''})`);
  log(`  target: ${target}`);

  // core -> .team/
  put(path.join(teamHome, 'bin', 'team.mjs'), readSrc('core/bin/team.mjs'), unmanaged, written);
  for (const t of ['plan.md', 'task.md', 'result.md']) {
    put(path.join(teamHome, 'templates', t), readSrc(`core/templates/${t}`), unmanaged, written);
  }
  for (const r of ['lead.md', 'engineer-sr.md', 'engineer-jr.md', 'reviewer.md']) {
    put(path.join(teamHome, 'roles', r), readSrc(`core/roles/${r}`), unmanaged, written);
  }
  put(path.join(teamHome, 'PROTOCOL.md'), readSrc('core/PROTOCOL.md'), unmanaged, written);

  // generic instruction (managed marker so re-install can update it)
  const guideSrc = readSrc('adapters/generic/AGENT-TEAM.md');
  const guide = guideSrc.includes('agent-team:managed') ? guideSrc : guideSrc.replace('\n', `\n${MARK}\n`);
  put(path.join(target, 'AGENT-TEAM.md'), guide, opts, written);

  // manifest
  const mp = path.join(teamHome, 'manifest.json');
  const manifest = { version: VERSION, adapter: 'generic', target, files: written.filter((f) => f !== mp), createdAt: new Date().toISOString(),
    reinstall: `node ${fwd(path.join(HERE, 'install.mjs'))} --target ${fwd(target)}` };
  if (!dry) { fs.mkdirSync(teamHome, { recursive: true }); fs.writeFileSync(mp, JSON.stringify(manifest, null, 2) + '\n'); }

  // gitignore hint (non-destructive): only suggest
  const gi = path.join(target, '.gitignore');
  if (fs.existsSync(gi)) {
    const cur = fs.readFileSync(gi, 'utf8');
    if (!cur.includes('.team/')) log('  hint: add ".team/" to .gitignore (run state) — not modified automatically.');
  }

  log('\nDone. Next:');
  log('  1. Tell your coding agent: "Read AGENT-TEAM.md and follow it."');
  log('  2. (Optional) Run: node .team/bin/team.mjs detect --write');
  log('  3. Talk to the agent about your goal. State lives in .team/.');
  log(`\nUpdate/reinstall (same command): node ${fwd(path.join(HERE, 'install.mjs'))} --target ${fwd(target)}`);
}

function uninstall(target) {
  const teamHome = path.join(target, '.team');
  const mp = path.join(teamHome, 'manifest.json');
  const guide = path.join(target, 'AGENT-TEAM.md');
  let removed = 0;
  if (fs.existsSync(mp)) {
    const m = JSON.parse(fs.readFileSync(mp, 'utf8'));
    for (const f of m.files || []) { if (fs.existsSync(f)) { if (!dry) fs.rmSync(f); log(`  removed    ${f}`); removed++; } }
    if (!dry) fs.rmSync(mp, { force: true });
    log(`  removed    ${mp}`);
  } else {
    // best-effort: only managed guide
    if (fs.existsSync(guide)) {
      const cur = fs.readFileSync(guide, 'utf8');
      if (MANAGED_RE.test(cur)) { if (!dry) fs.rmSync(guide); log(`  removed    ${guide}`); removed++; }
      else log(`  SKIPPED    ${guide} (not managed)`);
    }
    log('  (no manifest) .team/ left in place; remove it manually if you want.');
  }
  // clean empty dirs under .team (never touch plan/tasks/review/archive/result/project.json)
  for (const d of [path.join(teamHome,'bin'), path.join(teamHome,'templates'), path.join(teamHome,'roles'), teamHome]) {
    try { if (!dry) fs.rmdirSync(d); } catch { /* not empty: keep */ }
  }
  log(removed ? 'Uninstalled managed files. Run state (.team/plan.md, tasks/, review/, archive/, project.json) left untouched.' : 'Nothing to uninstall.');
}

function main() {
  if (args.help || args.h) return usage();
  const target = path.resolve(typeof args.target === 'string' ? args.target : process.cwd());
  if (!fs.existsSync(target) || !fs.statSync(target).isDirectory()) { log(`Target is not a directory: ${target}`); process.exit(1); }
  if (args.uninstall) return uninstall(target);
  install(target);
}
main();
