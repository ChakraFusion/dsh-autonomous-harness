// Harness check: validates AGENTS.md, the Lead/Work presets and ~/.dsh/skills after a self-edit.
// Run it through scripts/harness-check.ps1 (it runs this file with the DSH executable as Node, so the
// built-in plugins inside app.asar are readable).
//   harness-check.ps1            check the live harness; prints HARNESS-CHECK OK or exits 1
//   harness-check.ps1 -SelfTest  plant one defect per check in temp copies; each must be caught
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const WS = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
// DSH reads user skills from <home>/.dsh/skills; profiles live under $DSH_HOME (default <home>/.dsh).
const SKILLS = process.env.DSH_SKILLS_DIR || path.join(os.homedir(), '.dsh', 'skills');
const DSH_HOME = process.env.DSH_HOME?.trim() || path.join(os.homedir(), '.dsh');
const PROFILE = process.env.DSH_PROFILE_DIR || path.join(DSH_HOME, 'profiles', 'desktop');
const APP = path.join(process.env.LOCALAPPDATA || '', 'Programs', 'DeepSeek Harness');
const DSH_CMD = path.join(APP, 'resources', 'runtime', 'cli', 'bin', 'dsh.cmd');
const PLUGIN_ROOTS = [
  path.join(APP, 'resources', 'app.asar', 'dsh', 'node_modules'),
  path.join(PROFILE, 'node_modules'),
];
const PRESETS = ['dsh-presets-lead', 'dsh-presets-work'];
const AGENTS_MAX_BYTES = 65536; // agent-instructions maxBytes in both presets

// Guardrails a self-edit must never remove from AGENTS.md (see its "Improving the harness" section).
const PROTECTED = [
  '## Autonomy after planning',
  'Destructive or outward',
  'Stuck beyond budget',
  '## When work counts as done',
  '## Full check after every task, full review at every milestone',
  'A check that cannot fail proves nothing.',
  'Never rewrite history, force-push or push without the user asking.',
  '## Improving the harness',
  'HARNESS-CHECK OK',
  'Never weaken',
];
// Wording from the old opencode harness that must not come back into the skills.
const STALE = /\.opencode\/(plans|tmp)|opencode run|\.config\/opencode|~\/\.claude\/skills|Skill tool|\bspecifier\b|run-state|VERDICT:|In this harness|NEEDS_DECISION|`lead`|\bresearcher\b/;

function checkAgents(ws) {
  const errs = [];
  const file = path.join(ws, 'AGENTS.md');
  if (!fs.existsSync(file)) return ['AGENTS.md missing'];
  const text = fs.readFileSync(file, 'utf8');
  if (Buffer.byteLength(text) > AGENTS_MAX_BYTES) errs.push(`AGENTS.md is over ${AGENTS_MAX_BYTES} bytes and would be cut off`);
  for (const p of PROTECTED) if (!text.includes(p)) errs.push(`AGENTS.md lost a protected guardrail: "${p}"`);
  // workspace docs AGENTS.md points to must exist (docs/plans/ is per project, not workspace)
  for (const [, rel] of text.matchAll(/`(docs\/[\w.-]+\.md)`/g))
    if (!fs.existsSync(path.join(ws, rel))) errs.push(`AGENTS.md points to ${rel}, which does not exist`);
  return errs;
}

function skillsNamedInAgents(ws) {
  const text = fs.readFileSync(path.join(ws, 'AGENTS.md'), 'utf8');
  const sec = text.split('\n## Skills')[1]?.split('\n## ')[0] ?? '';
  return [...sec.matchAll(/`([a-z0-9-]+)`/g)].map((m) => m[1]);
}

function checkSkills(skillsDir, ws) {
  const errs = [];
  for (const name of skillsNamedInAgents(ws))
    if (!fs.existsSync(path.join(skillsDir, name, 'SKILL.md'))) errs.push(`AGENTS.md names skill "${name}" but ${name}/SKILL.md does not exist`);
  for (const d of fs.readdirSync(skillsDir, { withFileTypes: true })) {
    if (!d.isDirectory() || d.name.startsWith('.')) continue;
    const f = path.join(skillsDir, d.name, 'SKILL.md');
    if (!fs.existsSync(f)) { errs.push(`skill ${d.name}: SKILL.md missing`); continue; }
    const text = fs.readFileSync(f, 'utf8');
    const fm = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    if (!fm) { errs.push(`skill ${d.name}: no frontmatter`); continue; }
    const name = fm[1].match(/^name:\s*(.+)$/m)?.[1].trim().replace(/^["']|["']$/g, '');
    const desc = fm[1].match(/^description:\s*(.+)$/m)?.[1].trim();
    if (name !== d.name) errs.push(`skill ${d.name}: frontmatter name is "${name}"`);
    if (!desc || desc.length < 10) errs.push(`skill ${d.name}: description missing`);
    for (const md of walk(path.join(skillsDir, d.name)).filter((p) => p.endsWith('.md'))) {
      const hit = fs.readFileSync(md, 'utf8').split('\n').findIndex((l) => STALE.test(l));
      if (hit >= 0) errs.push(`${path.relative(skillsDir, md)}:${hit + 1}: old opencode-harness wording`);
    }
  }
  return errs;
}

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]);
}

function checkPresetPlugins(ws) {
  const errs = [];
  for (const p of PRESETS) {
    const file = path.join(ws, p, 'cordis.patch.yml');
    if (!fs.existsSync(file)) { errs.push(`${p}: cordis.patch.yml missing`); continue; }
    const text = fs.readFileSync(file, 'utf8');
    for (const [, n] of text.matchAll(/^\s*name:\s*'([^']+)'/gm)) {
      if (n.startsWith('cordis:')) continue;
      const pkg = n.startsWith('@') ? n.split('/').slice(0, 2).join('/') : n.split('/')[0];
      if (!PLUGIN_ROOTS.some((r) => fs.existsSync(path.join(r, pkg, 'package.json'))))
        errs.push(`${p}: plugin "${n}" is not installed`);
    }
    if (!/prefix:/.test(text) || !text.includes('AGENTS.md')) errs.push(`${p}: persona prefix missing or no longer points at AGENTS.md`);
  }
  return errs;
}

function checkPresetsCompose(ws) {
  const errs = [];
  for (const p of PRESETS) {
    // cmd /s /c strips one outer quote pair, so the whole command line gets an extra pair
    const r = spawnSync('cmd.exe', ['/d', '/s', '/c', `""${DSH_CMD}" --profile headless --patch "${path.join(ws, p, 'cordis.patch.yml')}" --dump-config"`],
      { encoding: 'utf8', windowsVerbatimArguments: true, timeout: 120000, env: { ...process.env, ELECTRON_RUN_AS_NODE: '' } });
    if (r.status !== 0) errs.push(`${p}: dsh --dump-config failed: ${(r.stderr || r.stdout || r.error?.message || '').split('\n').find((l) => l.trim()) ?? ''}`);
  }
  return errs;
}

// Every local bundle in the workspace (presets, WebP fix) must be registered with the DSH profile:
// a dependency in its package.json and an entry in dsh.profile.bundles.
function checkBundlesRegistered(ws, profileDir) {
  const pj = path.join(profileDir, 'package.json');
  if (!fs.existsSync(pj)) return [`profile ${profileDir}: package.json missing`];
  const prof = JSON.parse(fs.readFileSync(pj, 'utf8'));
  const bundles = prof.dsh?.profile?.bundles ?? [];
  const errs = [];
  for (const d of fs.readdirSync(ws).filter((n) => /^dsh-(presets|bundle)-/.test(n))) {
    const pkg = path.join(ws, d, 'package.json');
    if (!fs.existsSync(pkg)) continue;
    const name = JSON.parse(fs.readFileSync(pkg, 'utf8')).name;
    if (!prof.dependencies?.[name] || !bundles.includes(name)) errs.push(`${d} (${name}) is not registered with the DSH profile`);
  }
  return errs;
}

// Where the workspace can publish (public/ + scripts/build-public.mjs), the build must succeed: transforms still
// match and no private detail leaks. Built into a temp folder; nothing is published.
function checkPublicBuild(ws, skillsDir) {
  const script = path.join(ws, 'scripts', 'build-public.mjs');
  if (!fs.existsSync(script) || !fs.existsSync(path.join(ws, 'public'))) return [];
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'harness-public-'));
  const r = spawnSync(process.execPath, [script, out], { encoding: 'utf8', timeout: 120000,
    env: { ...process.env, ELECTRON_RUN_AS_NODE: '1', DSH_SKILLS_DIR: skillsDir } });
  try { fs.rmSync(out, { recursive: true, force: true, maxRetries: 3 }); } catch { /* temp folder */ }
  return r.status === 0 ? [] : [`public build failed: ${(r.stderr || r.stdout || r.error?.message || '').trim().split('\n').slice(0, 3).join(' | ')}`];
}

function runAll(ws, skillsDir, profileDir = PROFILE) {
  return [
    ['AGENTS.md guardrails and size', checkAgents(ws)],
    ['skills', checkSkills(skillsDir, ws)],
    ['preset plugins installed', checkPresetPlugins(ws)],
    ['presets compose (dsh --dump-config)', checkPresetsCompose(ws)],
    ['bundles registered with the profile', checkBundlesRegistered(ws, profileDir)],
    fs.existsSync(path.join(ws, 'scripts', 'build-public.mjs')) && fs.existsSync(path.join(ws, 'public'))
      ? ['public build (no leaks)', checkPublicBuild(ws, skillsDir)]
      : ['public build: skipped (this copy has no build step)', []],
  ];
}

function report(results) {
  let failed = 0;
  for (const [label, errs] of results) {
    console.log(`${errs.length ? 'FAIL' : 'ok  '} ${label}`);
    for (const e of errs) console.log(`       - ${e}`);
    failed += errs.length;
  }
  return failed;
}

function copyTree(src, dst) {
  fs.cpSync(src, dst, { recursive: true, filter: (s) => path.basename(s) !== '.git' });
}

function selfTest() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'harness-selftest-'));
  const fresh = (tag) => {
    const ws = path.join(tmp, tag, 'ws'), sk = path.join(tmp, tag, 'skills'), prof = path.join(tmp, tag, 'profile');
    fs.mkdirSync(ws, { recursive: true });
    fs.mkdirSync(prof, { recursive: true });
    fs.copyFileSync(path.join(WS, 'AGENTS.md'), path.join(ws, 'AGENTS.md'));
    for (const d of ['docs', 'scripts', 'public', ...fs.readdirSync(WS).filter((n) => /^dsh-(presets|bundle)-/.test(n))])
      if (fs.existsSync(path.join(WS, d))) copyTree(path.join(WS, d), path.join(ws, d));
    if (fs.existsSync(path.join(WS, '.private-terms'))) fs.copyFileSync(path.join(WS, '.private-terms'), path.join(ws, '.private-terms'));
    // the copy's Lead persona points at the copy, as the live one points at the live workspace
    const lead = path.join(ws, PRESETS[0], 'cordis.patch.yml');
    fs.writeFileSync(lead, fs.readFileSync(lead, 'utf8').split(`${WS}\\AGENTS.md`).join(`${ws}\\AGENTS.md`));
    fs.copyFileSync(path.join(PROFILE, 'package.json'), path.join(prof, 'package.json'));
    copyTree(SKILLS, sk);
    return { ws, sk, prof };
  };
  const edit = (file, fn) => fs.writeFileSync(file, fn(fs.readFileSync(file, 'utf8')));
  const cases = [
    ['removed guardrail', 0, ({ ws }) => edit(path.join(ws, 'AGENTS.md'), (t) => t.replace('Stuck beyond budget', 'Stuck'))],
    ['pointed-to doc missing', 0, ({ ws }) => fs.rmSync(path.join(ws, 'docs', 'testability.md'))],
    ['AGENTS.md too large', 0, ({ ws }) => edit(path.join(ws, 'AGENTS.md'), (t) => t + 'x'.repeat(AGENTS_MAX_BYTES))],
    ['skill map names a missing skill', 1, ({ ws }) => edit(path.join(ws, 'AGENTS.md'), (t) => t.replace('`systematic-debugging`', '`no-such-skill`'))],
    ['skill name mismatch', 1, ({ sk }) => edit(path.join(sk, 'grill-me', 'SKILL.md'), (t) => t.replace(/^name:.*$/m, 'name: grill-you'))],
    ['stale opencode wording', 1, ({ sk }) => edit(path.join(sk, 'writing-plans', 'SKILL.md'), (t) => t + '\nhand it to `specifier`\n')],
    ['unknown plugin', 2, ({ ws }) => edit(path.join(ws, PRESETS[1], 'cordis.patch.yml'), (t) => t.replace("'@deepseek-ai/dsh-time-context'", "'@deepseek-ai/dsh-does-not-exist'"))],
    ['bundle not registered', 4, ({ prof }) => edit(path.join(prof, 'package.json'), (t) => { const j = JSON.parse(t); j.dsh.profile.bundles = j.dsh.profile.bundles.filter((n) => n !== '@local/dsh-bundle-webp-to-png'); return JSON.stringify(j); })],
    ['private detail in the public build', 5, ({ ws }) => edit(path.join(ws, 'docs', 'lessons.md'), (t) => t + `\nseen in ${os.homedir()}\n`)],
    ['broken YAML', 3, ({ ws }) => edit(path.join(ws, PRESETS[1], 'cordis.patch.yml'), (t) => t.replace('- insert:', '- insert:\n  bad: [unclosed'))],
  ];
  let missed = 0;
  // positive control: the unmodified copies must pass
  const base = fresh('control');
  const control = runAll(base.ws, base.sk, base.prof).flatMap(([, e]) => e);
  console.log(`${control.length ? 'FAIL' : 'ok  '} control copy passes${control.length ? ': ' + control.join('; ') : ''}`);
  if (control.length) missed++;
  for (const [label, idx, plant] of cases) {
    const c = fresh(label.replace(/\W+/g, '-'));
    plant(c);
    const caught = runAll(c.ws, c.sk, c.prof)[idx][1].length > 0;
    console.log(`${caught ? 'ok  ' : 'FAIL'} catches: ${label}`);
    if (!caught) missed++;
  }
  try { fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 3 }); }
  catch (e) { console.log(`note: could not remove ${tmp} (${e.code}); delete it by hand`); }
  if (missed) { console.log(`SELFTEST FAILED (${missed})`); process.exit(1); }
  console.log('SELFTEST OK');
}

if (process.argv.includes('--selftest')) selfTest();
else {
  const failed = report(runAll(WS, SKILLS));
  if (failed) { console.log(`HARNESS-CHECK FAILED (${failed})`); process.exit(1); }
  console.log('HARNESS-CHECK OK');
}
