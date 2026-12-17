// Renders the harness rules into the user-global AGENTS.md that DSH loads for every project, whatever folder is
// open ($DSH_HOME/AGENTS.md, default ~/.dsh/AGENTS.md). One renderer for install.ps1, sync-rules.ps1 and
// harness-check, so the installed copy and the check can never disagree on what "in sync" means.
//   sync-rules.ps1 [-Force]   write the copy; -Force replaces a file the harness did not write (kept as backup)
// Values come from harness.local.json in the harness root (written by install.ps1, git-ignored).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const MARK = '<!-- dsh-autonomous-harness:';

export const harnessRoot = () =>
  path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');

// The source of the rules: rules/AGENTS.md in the public layout, AGENTS.md in a live workspace.
export function rulesSource(ws) {
  const r = path.join(ws, 'rules', 'AGENTS.md');
  return fs.existsSync(r) ? r : path.join(ws, 'AGENTS.md');
}

export function globalRulesPath(env = process.env) {
  return path.join(env.DSH_HOME?.trim() || path.join(os.homedir(), '.dsh'), 'AGENTS.md');
}

export function readLocalConfig(ws) {
  const f = path.join(ws, 'harness.local.json');
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null;
}

export const isGenerated = (text) => text.startsWith(MARK);

export function renderRules(ws, cfg) {
  const src = rulesSource(ws);
  const values = { HARNESS: ws, MODEL_SERVER_URL: cfg?.modelServerUrl };
  const body = fs.readFileSync(src, 'utf8').replace(/\r\n/g, '\n').replace(/\{\{([A-Z_]+)\}\}/g, (all, k) => {
    if (!values[k]) throw new Error(`${src}: no value for ${all} (run install.ps1)`);
    return values[k];
  });
  return `${MARK} generated from ${src}. Edit that file, then run ${path.join(ws, 'scripts', 'sync-rules.ps1')}. -->\n${body}`;
}

function main() {
  const ws = harnessRoot();
  const cfg = readLocalConfig(ws);
  if (!cfg) { console.log('SYNC-RULES FAILED: harness.local.json missing; run install.ps1 first'); process.exit(1); }
  const out = globalRulesPath();
  const text = renderRules(ws, cfg);
  if (fs.existsSync(out)) {
    const cur = fs.readFileSync(out, 'utf8');
    if (cur === text) { console.log(`ok      ${out} is up to date`); return; }
    if (!isGenerated(cur)) {
      if (!process.argv.includes('--force')) {
        console.log(`SYNC-RULES FAILED: ${out} exists and was not written by the harness. Merge it into the rules or re-run with -Force (it is kept as a backup).`);
        process.exit(1);
      }
      const backup = `${out}.bak-${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}`;
      fs.renameSync(out, backup);
      console.log(`backup  ${out} -> ${backup}`);
    }
  }
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, text);
  console.log(`synced  ${out}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) main();
