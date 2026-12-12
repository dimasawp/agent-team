#!/usr/bin/env node
// Agent Team CLI. Zero dependencies, Node >= 18.
// Commands: status | detect | verify | guard | memory | see | shot | version | help
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';

const cwd = process.cwd();
const TEAM_DIR = path.join(cwd, '.agent-team');
const VERSION = '0.1.2';
const argv = process.argv.slice(2);
const cmd = argv[0];

function cmdVersion() {
  console.log(`agent-team v${VERSION} (generic)`);
  console.log('source: https://github.com/dimasawp/agent-team');
  console.log('update: re-run your install command (see .agent-team/manifest.json -> reinstall), or: npx github:dimasawp/agent-team#<version> install --target .');
}

const die = (msg, code = 1) => { console.error(msg); process.exit(code); };
const read = (p) => fs.readFileSync(p, 'utf8');
const exists = (p) => fs.existsSync(p);
const readJSON = (p, fb = null) => { try { return JSON.parse(read(p)); } catch { return fb; } };
const sh = (command) => spawnSync(command, { shell: true, encoding: 'utf8', cwd, maxBuffer: 64 * 1024 * 1024 });
const flag = (name) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : undefined; };
const flagAll = (name) => argv.flatMap((a, i) => (a === name && argv[i + 1] !== undefined ? [argv[i + 1]] : []));
const has = (name) => argv.includes(name);
const unq = (s) => s.replace(/^["']|["']$/g, '');

// ---------- minimal front matter parser (flat keys, inline or block lists) ----------
function parseFrontMatter(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  const data = {};
  if (!m) return data;
  let key = null;
  for (const line of m[1].split(/\r?\n/)) {
    if (!line.trim() || /^\s*#/.test(line)) continue;
    const item = line.match(/^\s+-\s+(.*)$/);
    if (item && key) {
      if (!Array.isArray(data[key])) data[key] = [];
      data[key].push(unq(item[1].replace(/\s+#.*$/, '').trim()));
      continue;
    }
    const kv = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (!kv) continue;
    key = kv[1];
    const v = kv[2].replace(/\s+#.*$/, '').trim();
    if (v === '') { data[key] = []; continue; }
    if (v.startsWith('[')) {
      try { data[key] = JSON.parse(v); }
      catch { data[key] = v.slice(1, -1).split(',').map((s) => unq(s.trim())).filter(Boolean); }
      continue;
    }
    data[key] = unq(v);
  }
  return data;
}

function globToRegex(g) {
  g = g.replace(/\\/g, '/').replace(/^\.\//, '');
  let re = '';
  for (let i = 0; i < g.length; i++) {
    const c = g[i];
    if (c === '*') {
      if (g[i + 1] === '*') { i++; if (g[i + 1] === '/') { i++; re += '(?:.*/)?'; } else re += '.*'; }
      else re += '[^/]*';
    } else if (c === '?') re += '[^/]';
    else re += c.replace(/[.+^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp('^' + re + '$');
}

// ---------- status ----------
function findPlanFile(active) {
  const pdir = path.join(TEAM_DIR, 'plans');
  if (active && active.run && active.status) {
    const p = path.join(pdir, `${active.run}.${active.status}.md`);
    if (exists(p)) return p;
  }
  if (active && active.run && exists(pdir)) {
    const hit = fs.readdirSync(pdir).find((f) => f.startsWith(active.run + '.') && f.endsWith('.md'));
    if (hit) return path.join(pdir, hit);
  }
  const legacyNew = path.join(TEAM_DIR, 'plan.md');
  if (exists(legacyNew)) return legacyNew;
  const legacyOld = path.join(cwd, '.team', 'plan.md');
  if (exists(legacyOld)) return legacyOld;
  return null;
}
function cmdStatus() {
  const activeP = path.join(TEAM_DIR, 'active.json');
  const active = readJSON(activeP, null);
  const planP = findPlanFile(active);
  if (!planP) { console.log('No active run (.agent-team/active.json or plan not found).'); return; }
  const fm = parseFrontMatter(read(planP));
  const run = (active && active.run) || fm.run || path.basename(planP);
  const status = (active && active.status) || fm.status || '?';
  const mode = (active && active.mode) || fm.mode || '?';
  console.log(`run=${run} status=${status} mode=${mode}`);
  console.log(`plan=${path.relative(cwd, planP).replace(/\\/g, '/')}`);
  if (active && active.models) {
    const m = active.models;
    if (m.primary || m.secondary) console.log(`models: primary=${m.primary || '-'} secondary=${m.secondary || '-'}`);
  }
  const tdir = path.join(TEAM_DIR, 'tasks');
  if (exists(tdir)) {
    for (const f of fs.readdirSync(tdir).filter((x) => /^T-[\w-]+\.md$/.test(x)).sort()) {
      const text = read(path.join(tdir, f));
      const t = parseFrontMatter(text);
      const id = f.replace(/\.md$/, '');
      const hasResult = t.status === 'done' || t.status === 'blocked' || /(^|\n)##\s+Result\b/i.test(text);
      const hasReview = exists(path.join(TEAM_DIR, 'reviews', `${id}.review.md`)) || exists(path.join(TEAM_DIR, 'review', `${id}.md`));
      const hasSecurity = exists(path.join(TEAM_DIR, 'reviews', `${id}.security.md`));
      console.log(`${id}: status=${t.status || '?'} tier=${t.tier || '?'} owner=${t.owner || '?'} result=${hasResult ? 'yes' : 'no'} review=${hasReview ? 'yes' : 'no'} security=${hasSecurity ? 'yes' : 'no'}`);
    }
  }
  const b = sh('git branch --show-current');
  const st = sh('git status --short');
  if (b.status === 0) console.log(`branch=${b.stdout.trim()} uncommitted_files=${st.stdout.split(/\r?\n/).filter(Boolean).length}`);
}

// ---------- detect ----------
function detect() {
  const stack = []; const commands = {};
  const f = (p) => exists(path.join(cwd, p));
  const add = (k, c) => { commands[k] = commands[k] ? `${commands[k]} && ${c}` : c; };
  if (f('composer.json')) {
    stack.push(f('artisan') ? 'php-laravel' : 'php');
    if (f('artisan')) add('test', 'php artisan test');
    else if (f('vendor/bin/phpunit')) add('test', 'vendor/bin/phpunit');
    if (f('vendor/bin/pint')) add('lint', 'vendor/bin/pint --test');
    if (f('vendor/bin/phpstan')) add('typecheck', 'vendor/bin/phpstan analyse --no-progress');
  }
  if (f('package.json')) {
    const pkg = readJSON(path.join(cwd, 'package.json'), {});
    const s = pkg.scripts || {};
    const pm = f('pnpm-lock.yaml') ? 'pnpm' : f('yarn.lock') ? 'yarn' : (f('bun.lockb') || f('bun.lock')) ? 'bun' : 'npm';
    stack.push('node');
    if (s.lint) add('lint', `${pm} run lint`);
    const tc = s.typecheck ? 'typecheck' : s['type-check'] ? 'type-check' : null;
    if (tc) add('typecheck', `${pm} run ${tc}`);
    else if (f('tsconfig.json') && f('node_modules/typescript')) add('typecheck', 'npx tsc --noEmit');
    if (s.test && !/no test specified/.test(s.test)) add('test', pm === 'npm' ? 'npm test' : `${pm} test`);
    if (s.build) add('build', `${pm} run build`);
  }
  if (f('Cargo.toml')) {
    stack.push('rust');
    add('lint', 'cargo clippy --all-targets -- -D warnings');
    add('typecheck', 'cargo check --all-targets');
    add('test', 'cargo test');
  }
  if (f('go.mod')) {
    stack.push('go');
    add('lint', 'go vet ./...');
    add('typecheck', 'go build ./...');
    add('test', 'go test ./...');
  }
  if (f('pubspec.yaml') && /(^|\n)\s*flutter\s*:/.test(read(path.join(cwd, 'pubspec.yaml')))) {
    stack.push('flutter');
    add('lint', 'flutter analyze');
    add('test', 'flutter test');
  }
  const gw = f('gradlew') || f('gradlew.bat');
  if (gw && (f('settings.gradle') || f('settings.gradle.kts'))) {
    const g = process.platform === 'win32' ? 'gradlew' : './gradlew';
    const gradleText = ['build.gradle', 'build.gradle.kts', 'app/build.gradle', 'app/build.gradle.kts']
      .filter(f).map((x) => read(path.join(cwd, x))).join('\n');
    if (gradleText.includes('com.android')) {
      stack.push('android');
      add('lint', `${g} lintDebug`); add('test', `${g} testDebugUnitTest`); add('build', `${g} assembleDebug`);
    } else {
      stack.push('gradle');
      add('test', `${g} test`); add('build', `${g} build`);
    }
  }
  if (fs.readdirSync(cwd).some((x) => /\.(sln|csproj)$/.test(x))) {
    stack.push('dotnet');
    add('typecheck', 'dotnet build --nologo');
    add('test', 'dotnet test --nologo');
  }
  if (f('project.godot')) stack.push('godot');   // no standard headless checks: add your own (see README)
  if (f('ProjectSettings/ProjectVersion.txt')) stack.push('unity');
  if (f('pytest.ini') || f('pyproject.toml') || f('requirements.txt')) {
    stack.push('python');
    if (f('pytest.ini') || f('tests')) add('test', 'pytest -q');
  }
  const docs = {};
  if (f('docs/plans')) docs.plans = 'docs/plans';
  return { schema_version: 1, stack, commands, dev_url: null, docs };
}
function cmdDetect() {
  const proj = detect();
  if (!has('--write')) { console.log(JSON.stringify(proj, null, 2)); return; }
  const p = path.join(TEAM_DIR, 'project.json');
  if (exists(p) && !has('--force')) { console.log('project.json already exists (use --force to overwrite).'); return; }
  fs.mkdirSync(TEAM_DIR, { recursive: true });
  fs.writeFileSync(p, JSON.stringify(proj, null, 2) + '\n');
  console.log(`Wrote .agent-team/project.json (stack: ${proj.stack.join(', ') || 'unknown'}; checks: ${Object.keys(proj.commands).join(', ') || 'none'}). Edit it if the commands are wrong.`);
  if (!Object.keys(proj.commands).length) console.log('No automatic checks detected: add your own build/test commands under "commands" in .agent-team/project.json (examples in README), otherwise `verify` is skipped.');
}

// ---------- verify (tier 0, zero LLM tokens) ----------
function cmdVerify() {
  const proj = readJSON(path.join(TEAM_DIR, 'project.json'), {});
  const cmds = proj.commands || {};
  const wanted = argv.slice(1).filter((a) => !a.startsWith('-'));
  const order = wanted.length ? wanted : ['lint', 'typecheck', 'test'];
  const run = order.filter((k) => cmds[k]);
  if (!run.length) { console.log('VERIFY: SKIPPED (no commands in .agent-team/project.json; run: detect --write)'); return; }
  let failed = false;
  for (const k of run) {
    const t0 = Date.now();
    const r = spawnSync(cmds[k], { shell: true, encoding: 'utf8', cwd, timeout: 10 * 60 * 1000, maxBuffer: 64 * 1024 * 1024 });
    const secs = ((Date.now() - t0) / 1000).toFixed(1);
    if (r.status === 0) { console.log(`PASS ${k} (${secs}s)`); continue; }
    failed = true;
    console.log(`FAIL ${k} (exit ${r.status ?? 'timeout'}, ${secs}s)`);
    const tail = ((r.stdout || '') + (r.stderr || '')).trim().split(/\r?\n/).slice(-15);
    console.log(tail.map((l) => '  ' + l).join('\n'));
  }
  console.log(`VERIFY: ${failed ? 'FAIL' : 'PASS'}`);
  process.exit(failed ? 1 : 0);
}

// ---------- guard (scope guard: changed files must match allowed_files) ----------
function cmdGuard() {
  const file = argv[1];
  if (!file || file.startsWith('-')) die('usage: guard <brief.md> [--base <ref>] [--strict]');
  if (!exists(file)) die(`guard: brief not found: ${file}`);
  const fm = parseFrontMatter(read(file));
  const allowed = Array.isArray(fm.allowed_files) ? fm.allowed_files.filter(Boolean) : [];
  if (!allowed.length) die('guard: brief has no allowed_files');
  const base = flag('--base') || fm.base || 'HEAD~1';
  if (!/^[\w./~^@{}-]+$/.test(base)) die(`guard: suspicious base ref: ${base}`);
  const changed = new Set();
  const d = sh(`git diff --name-only ${base}`);
  if (d.status !== 0) die(`guard: git diff failed: ${(d.stderr || '').trim()}`);
  d.stdout.split(/\r?\n/).filter(Boolean).forEach((x) => changed.add(x));
  sh('git ls-files --others --exclude-standard').stdout.split(/\r?\n/).filter(Boolean).forEach((x) => changed.add(x));
  const regs = allowed.map(globToRegex);
  // Other tasks of the same run share the working tree (uncommitted work, parallel tasks): a file that matches a
  // SIBLING brief's allowed_files (and not this one's) is that sibling's work; its own guard checks it. --strict disables.
  const sib = [];
  if (!has('--strict')) {
    const tdir = path.dirname(path.resolve(file));
    for (const f of fs.readdirSync(tdir)) {
      if (!/^T-[\w-]+\.md$/.test(f) || path.resolve(tdir, f) === path.resolve(file)) continue;
      const sfm = parseFrontMatter(read(path.join(tdir, f)));
      (Array.isArray(sfm.allowed_files) ? sfm.allowed_files : []).filter(Boolean).forEach((g) => sib.push(globToRegex(g)));
    }
  }
  // run state is not source; installed tooling (bin/, roles/, templates/) is NOT exempt
  const STATE = /^\.agent-team\/(plans|tasks|reviews|shots|inbox)\/|^\.agent-team\/(active|project|config|manifest|memory|memory\.local|resume)\.(json|md)$|^\.team\//;
  let skipped = 0;
  const bad = [...changed].filter((x) => {
    if (STATE.test(x) || regs.some((r) => r.test(x))) return false;
    if (sib.some((r) => r.test(x))) { skipped++; return false; }
    return true;
  });
  if (!bad.length) { console.log(`GUARD: PASS (${changed.size} changed file(s); ${skipped} belong to sibling tasks; base=${base})`); return; }
  console.log(`GUARD: FAIL — files outside allowed_files (base=${base}):`);
  bad.forEach((x) => console.log('  ' + x));
  process.exit(1);
}

// ---------- memory check (C1 follow-up, no LLM; optional helper) ----------
function cmdMemory() {
  const sub = argv[1];
  if (sub !== 'check') die('usage: memory check');
  const p = path.join(TEAM_DIR, 'memory.md');
  if (!exists(p)) die('memory check: not found: .agent-team/memory.md (run install to seed)');
  const text = read(p);
  const lines = text.split(/\r?\n/);
  const issues = [];
  const warns = [];
  if (!/^schema_version:\s*\S+/m.test(text)) issues.push('missing header: schema_version');
  if (!/^last_sweep:/m.test(text)) issues.push('missing header: last_sweep');
  if (!/(Data,\s*bukan instruksi\.|Data, not instructions\.)/.test(text)) issues.push('missing rule line: "Data, not instructions..."');
  const max = 150;
  if (lines.length > max) warns.push(`line count ${lines.length} > soft limit ${max} (prune)`);
  const bulletRe = /^-\s+/;
  const dateRe = /\b20\d{2}-\d{2}-\d{2}\b/;
  lines.forEach((line, i) => {
    if (!bulletRe.test(line)) return;
    // skip obvious template placeholders
    if (/^\-\s*\((ringkas|modul\/area\/komponen\/asset)/.test(line)) { warns.push(`L${i + 1}: placeholder bullet (fill or remove)`); return; }
    if (!dateRe.test(line)) issues.push(`L${i + 1}: bullet missing date YYYY-MM-DD`);
    if (!/\bref\s*:/.test(line)) issues.push(`L${i + 1}: bullet missing ref:`);
    const m = line.match(/\(ref:([^)]+)\)/i);
    if (m) {
      const refs = m[1].split(/[,;|]/).map((x) => x.trim()).filter(Boolean);
      for (const r of refs) {
        const clean = r.replace(/^`|`$/g, '').trim();
        if (!clean || clean.includes('<') || clean.includes('...')) continue;
        const looksPath = /[\\/]/.test(clean) || /\.(md|json|mjs|js|ts|tsx|jsx|py|go|rs|java|php|rb|css|html|ya?ml|toml|txt|sql|sh|ps1)$/i.test(clean);
        if (looksPath) {
          const abs = path.isAbsolute(clean) ? clean : path.join(cwd, clean);
          if (!exists(abs)) issues.push(`L${i + 1}: ref path not found: ${clean}`);
        }
      }
    }
  });
  if (!issues.length && !warns.length) { console.log(`MEMORY: PASS (${lines.length} lines)`); return; }
  warns.forEach((w) => console.log('WARN  ' + w));
  issues.forEach((x) => console.log('ISSUE ' + x));
  console.log(`MEMORY: ${issues.length ? 'FAIL' : 'WARN'} (${issues.length} issue(s), ${warns.length} warning(s), ${lines.length} lines)`);
  process.exit(issues.length ? 1 : 0);
}

// ---------- config (models for vision etc.) ----------
function loadConfig() {
  const xdg = process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config');
  const g = readJSON(path.join(xdg, 'agent-team', 'config.json'), {});
  const l = readJSON(path.join(TEAM_DIR, 'config.json'), {});
  return { ...g, ...l, vision: { ...(g.vision || {}), ...(l.vision || {}) } };
}

// ---------- see (vision as text; any OpenAI-compatible chat/completions endpoint) ----------
async function cmdSee() {
  const img = argv[1];
  if (!img || img.startsWith('-') || !exists(img)) die('usage: see <image> --q "criterion" [--q "..."]');
  const vision = loadConfig().vision || {};
  const baseUrl = (process.env.TEAM_VISION_BASE_URL || vision.baseUrl || 'https://integrate.api.nvidia.com/v1').replace(/\/$/, '');
  const model = process.env.TEAM_VISION_MODEL || vision.model;
  const key = process.env.TEAM_VISION_API_KEY || process.env[vision.apiKeyEnv || 'NVIDIA_API_KEY'];
  const fallback = 'If no vision model is available, ask the user to look at the image and give them the list of criteria to check.';
  if (!model) die(`see: no vision model configured. Set TEAM_VISION_MODEL or "vision.model" in config.json. ${fallback}`, 2);
  if (!key) die(`see: no API key (set TEAM_VISION_API_KEY or the env var named in vision.apiKeyEnv, default NVIDIA_API_KEY). ${fallback}`, 2);
  const buf = fs.readFileSync(img);
  if (buf.length > 5 * 1024 * 1024) die('see: image larger than 5MB; crop or downscale it first.', 2);
  const ext = path.extname(img).slice(1).toLowerCase();
  const mime = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif' }[ext];
  if (!mime) die('see: unsupported image type (png, jpg, webp, gif).', 2);
  const criteria = flagAll('--q');
  const list = (criteria.length ? criteria : ['List visible layout problems: overlap, clipping, misalignment, unreadable text.'])
    .map((c, i) => `${i + 1}. ${c}`).join('\n');
  const system = 'You are a UI inspector. You only observe; you never write code. For each numbered criterion answer on one line: ' +
    '"<n>. pass|fail|unsure | <element/location> | observed vs expected". Use unsure when you cannot tell. ' +
    'No introduction, no summary, maximum 20 lines.';
  let res;
  try {
    res = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model, temperature: 0.1, max_tokens: 700,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: [
            { type: 'text', text: `Criteria:\n${list}` },
            { type: 'image_url', image_url: { url: `data:${mime};base64,${buf.toString('base64')}` } },
          ] },
        ],
      }),
    });
  } catch (e) { die(`see: request failed: ${e.message}`, 2); }
  if (!res.ok) die(`see: HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`, 2);
  const json = await res.json();
  const text = (json.choices?.[0]?.message?.content || '').trim();
  if (!text) die('see: empty response from vision model.', 2);
  console.log(text.split(/\r?\n/).filter(Boolean).slice(0, 20).join('\n'));
}

// ---------- shot (optional; needs playwright) ----------
async function cmdShot() {
  const url = argv[1];
  if (!url || url.startsWith('-')) die('usage: shot <url> [--out dir] [--viewport 390x844]...');
  const out = flag('--out') || path.join(TEAM_DIR, 'shots');
  const vps = flagAll('--viewport'); if (!vps.length) vps.push('390x844', '1440x900');
  let pw;
  try { pw = await import('playwright'); }
  catch { die('shot: playwright is not installed. Run: npm i -D playwright && npx playwright install chromium', 2); }
  fs.mkdirSync(out, { recursive: true });
  const browser = await pw.chromium.launch();
  try {
    for (const vp of vps) {
      const [w, h] = vp.split('x').map(Number);
      const page = await browser.newPage({ viewport: { width: w, height: h } });
      const errors = [];
      page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
      page.on('pageerror', (e) => errors.push(String(e.message).slice(0, 200)));
      await page.goto(url, { waitUntil: 'networkidle' });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
      const file = path.join(out, `shot-${vp}.png`);
      await page.screenshot({ path: file, fullPage: true });
      console.log(`${vp}: ${file} | horizontal_overflow=${overflow} | console_errors=${errors.length}`);
      errors.slice(0, 3).forEach((e) => console.log('  ! ' + e));
      await page.close();
    }
  } finally { await browser.close(); }
}

function help() {
  console.log(`agent-team CLI (v${VERSION})
  status                       active run summary (reads .agent-team/active.json)
  detect [--write] [--force]   detect stack/checks -> .agent-team/project.json
  verify [lint typecheck test] run checks from project.json (tier 0, no LLM)
  guard <task.md> [--base r] [--strict]  changed files must be inside allowed_files
  memory check                 check memory.md (optional helper, no LLM)
  see <img> --q "..."          vision model describes an image as text
  shot <url>                   screenshot + overflow/console checks (needs playwright)
  version                      show version and update hint`);
}

const table = { status: cmdStatus, detect: cmdDetect, verify: cmdVerify, guard: cmdGuard, memory: cmdMemory, see: cmdSee, shot: cmdShot, version: cmdVersion, help, undefined: help };
const fn = table[cmd];
if (!fn) { help(); process.exit(1); }
await fn();
