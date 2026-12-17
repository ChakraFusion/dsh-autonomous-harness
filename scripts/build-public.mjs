// Build the public repository from the live harness: this workspace plus ~/.dsh/skills.
//   node scripts/build-public.mjs [outDir]     default: ../dsh-autonomous-harness
// The output keeps its own .git (if any) and is otherwise rebuilt from scratch. Machine-specific values become
// placeholders that public/install.ps1 fills in. The build fails if any transform no longer matches (the live
// file changed shape) or if a private detail leaks into the output. Nothing is pushed.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const WS = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const SKILLS = process.env.DSH_SKILLS_DIR || path.join(os.homedir(), '.dsh', 'skills');
const OUT = path.resolve(process.argv[2] || path.join(WS, '..', 'dsh-autonomous-harness'));

const fail = (msg) => { console.error(`BUILD-PUBLIC FAILED: ${msg}`); process.exit(1); };
const skipName = (n) => n === '.git' || /\.bak/.test(n);

// Each transform must match exactly once, so a changed live file fails the build instead of leaking.
function transform(text, file, pairs) {
  for (const [from, to] of pairs) {
    const n = text.split(from).length - 1;
    if (n !== 1) fail(`${file}: expected 1 match of ${JSON.stringify(from.slice(0, 60))}, found ${n}`);
    text = text.replace(from, to);
  }
  return text;
}
function copyTree(src, dst) {
  fs.cpSync(src, dst, { recursive: true, filter: (p) => !skipName(path.basename(p)) });
}
function write(rel, text) {
  const f = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, text);
}

// 1. Clean the output, keeping its git history.
fs.mkdirSync(OUT, { recursive: true });
for (const e of fs.readdirSync(OUT)) if (e !== '.git') fs.rmSync(path.join(OUT, e), { recursive: true, force: true });

// 2. AGENTS.md with the model server as a placeholder.
const agents = fs.readFileSync(path.join(WS, 'AGENTS.md'), 'utf8');
write('AGENTS.md', transform(agents, 'AGENTS.md', [
  ['## The llama-server on port 1234 is YOUR OWN BRAIN', '## The local model server is YOUR OWN BRAIN'],
  ['You (the agent) run on the llama-server at http://127.0.0.1:1234.', 'You (the agent) run on the model server at {{MODEL_SERVER_URL}}.'],
  ['the llama-server rule', 'the model-server rule'],
]));

// 3. Docs, scripts, presets, bundle.
for (const f of ['docs/testability.md', 'docs/lessons.md', 'scripts/harness-check.mjs', 'scripts/harness-check.ps1', 'scripts/build-public.mjs'])
  write(f, fs.readFileSync(path.join(WS, f), 'utf8'));
for (const d of ['dsh-presets-lead', 'dsh-presets-work', 'dsh-bundle-webp-to-png']) copyTree(path.join(WS, d), path.join(OUT, d));
const leadFile = 'dsh-presets-lead/cordis.patch.yml';
write(leadFile, transform(fs.readFileSync(path.join(OUT, leadFile), 'utf8'), leadFile, [
  [`${WS}\\AGENTS.md`, '{{WORKSPACE}}\\AGENTS.md'],
]));

// 4. Skills, then NOTICE.md from their frontmatter.
copyTree(SKILLS, path.join(OUT, 'skills'));
const rows = [];
for (const d of fs.readdirSync(path.join(OUT, 'skills'), { withFileTypes: true })) {
  if (!d.isDirectory()) continue;
  const md = fs.readFileSync(path.join(OUT, 'skills', d.name, 'SKILL.md'), 'utf8').replace(/\r\n/g, '\n');
  const fm = md.match(/^---\n([\s\S]*?)\n---/)?.[1] || '';
  const license = fm.match(/^license:\s*(.+)$/m)?.[1].trim();
  const origin = fm.match(/^\s*origin:\s*(.+)$/m)?.[1].trim();
  if (!license || !origin) fail(`skills/${d.name}: frontmatter needs license and metadata.origin`);
  const files = fs.readdirSync(path.join(OUT, 'skills', d.name)).filter((n) => /^(LICENSE|NOTICE|MODIFICATIONS)/i.test(n));
  rows.push(`| \`${d.name}\` | ${origin} | ${license} | ${files.join(', ') || '-'} |`);
}
write('NOTICE.md', `# Third-party notices

The harness rules (AGENTS.md, docs, scripts, presets) are original work under the LICENSE file. The skills
below and the WebP bundle are third-party work, most of them adapted for DeepSeek Harness; each keeps its
original license. Adapted skills carry "adapted for DSH" or an "In DSH" block that marks the changes.

| Skill | Origin | License | License files in the skill folder |
|---|---|---|---|
${rows.join('\n')}

- \`skills/SUPERPOWERS-LICENSE\`: the MIT license of obra/superpowers, covering every skill whose origin is
  obra/superpowers. \`skills/SUPERPOWERS-SOURCE.md\` records the upstream version and every local change.
- \`dsh-bundle-webp-to-png\`: adapted from MrGnUm/dsh-image-webp-to-png (MIT); see its README.
`);

// 5. Repository files from public/, and a .gitignore that keeps projects in the workspace out of the repo.
for (const f of fs.readdirSync(path.join(WS, 'public'))) fs.copyFileSync(path.join(WS, 'public', f), path.join(OUT, f));
write('.gitignore', `# Only the harness is tracked; projects you build in this workspace are not.
/*
${['.gitignore', 'AGENTS.md', 'README.md', 'LICENSE', 'NOTICE.md', 'install.ps1', 'docs/', 'scripts/', 'skills/',
  'dsh-presets-lead/', 'dsh-presets-work/', 'dsh-bundle-webp-to-png/'].map((p) => `!/${p}`).join('\n')}
/docs/plans/
*.bak*
`);

// 6. Leak scan: no user name, personal paths or private terms in the output. Private terms (project names,
// e-mail addresses) come one per line from the untracked file .private-terms in the workspace root, so this
// script never names them itself.
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const termsFile = path.join(WS, '.private-terms');
const terms = fs.existsSync(termsFile) ? fs.readFileSync(termsFile, 'utf8').split(/\r?\n/).map((t) => t.trim()).filter(Boolean) : [];
const leaks = [new RegExp(`\\b${esc(os.userInfo().username)}\\b`, 'i'), /[A-Za-z]:[\\/]Users[\\/]/, ...terms.map((t) => new RegExp(esc(t), 'i'))];
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) =>
  e.name === '.git' ? [] : e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const hits = [];
for (const f of walk(OUT)) {
  if (!/\.(md|mjs|js|ps1|ya?ml|json|txt)$/i.test(f) && !/LICENSE|NOTICE/.test(f)) continue;
  const text = fs.readFileSync(f, 'utf8');
  for (const re of leaks) if (re.test(text)) hits.push(`${path.relative(OUT, f)} matches ${re}`);
}
if (hits.length) fail(`private details in the output:\n  ${hits.join('\n  ')}`);
console.log(`BUILD-PUBLIC OK: ${OUT} (${rows.length} skills)`);
