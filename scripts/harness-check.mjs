// Harness check: validates the rules (AGENTS.md), their installed copy ~/.dsh/AGENTS.md, ~/.dsh/skills, the local
// bundles and, where they exist, the Lead/Work presets, after a self-edit.
// Run it through scripts/harness-check.ps1 (it runs this file with the DSH executable as Node, so the
// built-in plugins inside app.asar are readable).
//   harness-check.ps1            check the live harness; prints HARNESS-CHECK OK or exits 1
//   harness-check.ps1 -SelfTest  plant one defect per check in temp copies; each must be caught
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { globalRulesPath, readLocalConfig, renderRules, rulesSource } from './render-rules.mjs';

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
  '## Every request starts with a plan',
  'is a request for this process, not a reason to skip it.',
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
  const file = rulesSource(ws);
  if (!fs.existsSync(file)) return ['AGENTS.md missing'];
  const text = fs.readFileSync(file, 'utf8');
  if (Buffer.byteLength(text) > AGENTS_MAX_BYTES) errs.push(`AGENTS.md is over ${AGENTS_MAX_BYTES} bytes and would be cut off`);
  for (const p of PROTECTED) if (!text.includes(p)) errs.push(`AGENTS.md lost a protected guardrail: "${p}"`);
  // harness docs the rules point to (HARNESS\docs\x.md) must exist; docs/plans/ is per project
  for (const [, rel] of text.matchAll(/HARNESS\\(docs\\[\w.-]+\.md)/g))
    if (!fs.existsSync(path.join(ws, ...rel.split('\\')))) errs.push(`AGENTS.md points to HARNESS\\${rel}, which does not exist`);
  return errs;
}

function skillsNamedInAgents(ws) {
  const text = fs.readFileSync(rulesSource(ws), 'utf8');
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

// The installed copy of the rules (~/.dsh/AGENTS.md, which DSH loads for every project) must equal the rules
// rendered now. Only where install.ps1 ran (harness.local.json exists); a live workspace without it skips.
function checkGlobalRules(ws, dshHome) {
  const cfg = readLocalConfig(ws);
  const out = globalRulesPath({ DSH_HOME: dshHome });
  if (!fs.existsSync(out)) return [`${out} missing: run scripts\\sync-rules.ps1`];
  let want;
  try { want = renderRules(ws, cfg); } catch (e) { return [e.message]; }
  return fs.readFileSync(out, 'utf8') === want ? [] : [`${out} is out of date with the rules: run scripts\\sync-rules.ps1`];
}

const hasPresets = (ws) => PRESETS.every((p) => fs.existsSync(path.join(ws, p)));

// Each entry: [key, label, errors]. Checks that cannot apply to this copy say "skipped" instead of "ok".
function runAll(ws, skillsDir, profileDir = PROFILE, dshHome = DSH_HOME) {
  const skip = (key, label) => [key, `${label}: skipped (${key === 'public' ? 'this copy has no build step' : key === 'global' ? 'rules not installed with install.ps1' : 'no presets in this copy'})`, []];
  const presets = hasPresets(ws);
  return [
    ['agents', 'AGENTS.md guardrails and size', checkAgents(ws)],
    ['skills', 'skills', checkSkills(skillsDir, ws)],
    readLocalConfig(ws) ? ['global', 'rules installed for every project (~/.dsh/AGENTS.md)', checkGlobalRules(ws, dshHome)] : skip('global', 'rules installed for every project'),
    presets ? ['plugins', 'preset plugins installed', checkPresetPlugins(ws)] : skip('plugins', 'preset plugins installed'),
    presets ? ['compose', 'presets compose (dsh --dump-config)', checkPresetsCompose(ws)] : skip('compose', 'presets compose'),
    ['bundles', 'bundles registered with the profile', checkBundlesRegistered(ws, profileDir)],
    fs.existsSync(path.join(ws, 'scripts', 'build-public.mjs')) && fs.existsSync(path.join(ws, 'public'))
      ? ['public', 'public build (no leaks)', checkPublicBuild(ws, skillsDir)] : skip('public', 'public build'),
  ];
}

function report(results) {
  let failed = 0;
  for (const [, label, errs] of results) {
    console.log(`${errs.length ? 'FAIL' : 'ok  '} ${label}`);
    for (const e of errs) console.log(`       - ${e}`);
    failed += errs.length;
  }
  return failed;
}

function copyTree(src, dst) {
  // realpath: ~/.dsh/skills is a junction, and copying the link itself needs admin rights or Developer Mode
  fs.cpSync(fs.realpathSync(src), dst, { recursive: true, filter: (s) => path.basename(s) !== '.git' });
}

function selfTest() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'harness-selftest-'));
  const rules = path.relative(WS, rulesSource(WS));
  const fresh = (tag) => {
    const ws = path.join(tmp, tag, 'ws'), sk = path.join(tmp, tag, 'skills'), prof = path.join(tmp, tag, 'profile');
    const home = path.join(tmp, tag, 'dsh-home');
    for (const d of [ws, prof, home]) fs.mkdirSync(d, { recursive: true });
    fs.mkdirSync(path.dirname(path.join(ws, rules)), { recursive: true });
    // the copy's HARNESS folder is the copy itself, as the live one is the live workspace
    fs.writeFileSync(path.join(ws, rules), fs.readFileSync(path.join(WS, rules), 'utf8').split('`' + WS + '`').join('`' + ws + '`'));
    for (const d of ['docs', 'scripts', 'public', ...fs.readdirSync(WS).filter((n) => /^dsh-(presets|bundle)-/.test(n))])
      if (fs.existsSync(path.join(WS, d))) copyTree(path.join(WS, d), path.join(ws, d));
    if (fs.existsSync(path.join(WS, '.private-terms'))) fs.copyFileSync(path.join(WS, '.private-terms'), path.join(ws, '.private-terms'));
    if (hasPresets(WS)) {
      // the copy's Lead persona points at the copy, as the live one points at the live workspace
      const lead = path.join(ws, PRESETS[0], 'cordis.patch.yml');
      fs.writeFileSync(lead, fs.readFileSync(lead, 'utf8').split(`${WS}\\AGENTS.md`).join(`${ws}\\AGENTS.md`));
    }
    fs.copyFileSync(path.join(PROFILE, 'package.json'), path.join(prof, 'package.json'));
    copyTree(SKILLS, sk);
    // every copy has its rules installed into its own DSH home, so the global-rules check runs too
    fs.writeFileSync(path.join(ws, 'harness.local.json'), JSON.stringify({ modelServerUrl: 'http://127.0.0.1:1' }));
    fs.writeFileSync(globalRulesPath({ DSH_HOME: home }), renderRules(ws, readLocalConfig(ws)));
    return { ws, sk, prof, home };
  };
  const edit = (file, fn) => fs.writeFileSync(file, fn(fs.readFileSync(file, 'utf8')));
  const presets = hasPresets(WS), pub = fs.existsSync(path.join(WS, 'public'));
  const cases = [
    ['removed guardrail', 'agents', ({ ws }) => edit(path.join(ws, rules), (t) => t.replace('Stuck beyond budget', 'Stuck'))],
    ['pointed-to doc missing', 'agents', ({ ws }) => fs.rmSync(path.join(ws, 'docs', 'testability.md'))],
    ['AGENTS.md too large', 'agents', ({ ws }) => edit(path.join(ws, rules), (t) => t + 'x'.repeat(AGENTS_MAX_BYTES))],
    ['skill map names a missing skill', 'skills', ({ ws }) => edit(path.join(ws, rules), (t) => t.replace('`systematic-debugging`', '`no-such-skill`'))],
    ['skill name mismatch', 'skills', ({ sk }) => edit(path.join(sk, 'grill-me', 'SKILL.md'), (t) => t.replace(/^name:.*$/m, 'name: grill-you'))],
    ['stale opencode wording', 'skills', ({ sk }) => edit(path.join(sk, 'writing-plans', 'SKILL.md'), (t) => t + '\nhand it to `specifier`\n')],
    ['installed rules out of date', 'global', ({ ws }) => edit(path.join(ws, rules), (t) => t + '\nedited after the sync\n')],
    ['installed rules missing', 'global', ({ home }) => fs.rmSync(globalRulesPath({ DSH_HOME: home }))],
    ['bundle not registered', 'bundles', ({ prof }) => edit(path.join(prof, 'package.json'), (t) => { const j = JSON.parse(t); j.dsh.profile.bundles = j.dsh.profile.bundles.filter((n) => n !== '@local/dsh-bundle-webp-to-png'); return JSON.stringify(j); })],
    ...(presets ? [
      ['unknown plugin', 'plugins', ({ ws }) => edit(path.join(ws, PRESETS[1], 'cordis.patch.yml'), (t) => t.replace("'@deepseek-ai/dsh-time-context'", "'@deepseek-ai/dsh-does-not-exist'"))],
      ['broken YAML', 'compose', ({ ws }) => edit(path.join(ws, PRESETS[1], 'cordis.patch.yml'), (t) => t.replace('- insert:', '- insert:\n  bad: [unclosed'))],
    ] : []),
    ...(pub ? [['private detail in the public build', 'public', ({ ws }) => edit(path.join(ws, 'docs', 'lessons.md'), (t) => t + `\nseen in ${os.homedir()}\n`)]] : []),
  ];
  let missed = 0;
  try {
    // positive control: the unmodified copies must pass
    const base = fresh('control');
    const control = runAll(base.ws, base.sk, base.prof, base.home).flatMap(([, , e]) => e);
    console.log(`${control.length ? 'FAIL' : 'ok  '} control copy passes${control.length ? ': ' + control.join('; ') : ''}`);
    if (control.length) missed++;
    for (const [label, key, plant] of cases) {
      const c = fresh(label.replace(/\W+/g, '-'));
      plant(c);
      const caught = runAll(c.ws, c.sk, c.prof, c.home).find(([k]) => k === key)[2].length > 0;
      console.log(`${caught ? 'ok  ' : 'FAIL'} catches: ${label}`);
      if (!caught) missed++;
    }
  } finally {
    try { fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 3 }); }
    catch (e) { console.log(`note: could not remove ${tmp} (${e.code}); delete it by hand`); }
  }
  if (missed) { console.log(`SELFTEST FAILED (${missed})`); process.exit(1); }
  console.log('SELFTEST OK');
}

if (process.argv.includes('--selftest')) selfTest();
else {
  const failed = report(runAll(WS, SKILLS));
  if (failed) { console.log(`HARNESS-CHECK FAILED (${failed})`); process.exit(1); }
  console.log('HARNESS-CHECK OK');
}
