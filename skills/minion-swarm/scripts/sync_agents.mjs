#!/usr/bin/env node
// Run by the Lead from the session checkout or workspace root. No network or global configuration.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { discoverWorkspace } from './workspace.mjs';

const prefix = 'minion_swarm_';
const validName = /^minion_swarm_[a-z_]+\.toml$/;
const expectedRoles = ['explorer_cheap', 'explorer_smart', 'planner', 'plan_reviewer',
  'implementer_cheap', 'implementer_smart', 'security_reviewer',
  'code_architecture_reviewer', 'feature_reviewer', 'git'];
const stamp = '__MINION_SWARM_DEFINITION_SHA256__';
const hash = data => createHash('sha256').update(data).digest('hex');
const die = message => { throw new Error(message); };
const check = process.argv.includes('--check');
const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
function stat(p) {
  try { return fs.lstatSync(p); } catch (err) { if (err.code === 'ENOENT') return null; throw err; }
}
function directory(p) {
  const s = stat(p);
  if (s && (s.isSymbolicLink() || !s.isDirectory())) die(`Unsafe directory: ${p}`);
}
function read(p) {
  const s = stat(p);
  if (!s) return null;
  if (s.isSymbolicLink() || !s.isFile()) die(`Unsafe file: ${p}`);
  return fs.readFileSync(p);
}
function write(p, data) {
  const temp = `${p}.tmp-${process.pid}`;
  try {
    fs.writeFileSync(temp, data, { flag: 'wx', mode: stat(p)?.mode & 0o777 || 0o644 });
    fs.renameSync(temp, p);
  } finally { if (stat(temp)) fs.unlinkSync(temp); }
}
function loadBundle() {
  const source = path.join(path.dirname(fileURLToPath(import.meta.url)), '../assets/codex/agents');
  const files = fs.readdirSync(source).filter(name => name.endsWith('.toml')).sort();
  const required = expectedRoles.map(role => `${prefix}${role}.toml`).sort();
  if (JSON.stringify(files) !== JSON.stringify(required)) die('Invalid factory role set.');
  const definitions = {};
  for (const name of files) {
    const original = read(path.join(source, name));
    if (!original) die(`Missing source: ${name}`);
    const content = original.toString('utf8');
    if (!content.includes(`name = "${name.slice(0, -5)}"`) || content.split(stamp).length !== 2) die(`Invalid role template: ${name}`);
    const revision = hash(original);
    const rendered = Buffer.from(content.replace(stamp, revision));
    definitions[name] = { revision, rendered, sha256: hash(rendered) };
  }
  return definitions;
}
function main() {
  if (process.argv.slice(2).some(arg => arg !== '--check')) die('Usage: sync_agents.mjs [--check]');
  const workspace = discoverWorkspace();
  const { root, mode } = workspace;
  const single = mode === 'single';
  const projectCodex = path.join(root, '.codex');
  const agentDir = path.join(projectCodex, 'agents');
  directory(projectCodex); directory(agentDir);
  const gitPath = name => path.resolve(root, git(root, 'rev-parse', '--git-path', name).trim());
  const stateDir = single ? gitPath('minion-swarm') : path.join(projectCodex, 'minion-swarm');
  const manifestPath = path.join(stateDir, 'agents.json');
  const lock = path.join(stateDir, 'agents-sync.lock');
  const excludePath = single ? gitPath('info/exclude') : null;
  directory(path.dirname(stateDir)); directory(stateDir);
  if (single) directory(path.dirname(excludePath));
  const definitions = loadBundle();
  const hashes = Object.fromEntries(Object.entries(definitions).map(([name, value]) => [name, value.sha256]));
  const revisions = Object.fromEntries(Object.entries(definitions).map(([name, value]) => [name.slice(0, -5), value.revision]));
  const digest = hash(JSON.stringify(hashes));
  const nextManifest = Buffer.from(JSON.stringify({ schema: 1, digest, files: hashes }, null, 2) + '\n');
  if (!check) {
    fs.mkdirSync(stateDir, { recursive: true });
    try { fs.mkdirSync(lock); } catch (err) { if (err.code === 'EEXIST') die(`Another sync is active or left a stale lock: ${lock}`); throw err; }
  } else if (stat(lock)) die('Agent sync is in progress; retry after it finishes.');
  try {
    const previous = read(manifestPath);
    const managed = previous ? JSON.parse(previous.toString('utf8')) : { schema: 1, files: {} };
    if (managed.schema !== 1 || !managed.files || Array.isArray(managed.files) || typeof managed.files !== 'object') die('Invalid factory agent ownership manifest.');
    for (const [name, value] of Object.entries(managed.files)) {
      if (!validName.test(name) || typeof value !== 'string' || !/^[0-9a-f]{64}$/.test(value)) die('Invalid ownership manifest entry.');
    }
    const names = [...new Set([...Object.keys(hashes), ...Object.keys(managed.files)])].sort();
    const gitFiles = names.map(name => `.codex/agents/${name}`);
    if (single && git(root, 'ls-files', '-z', '--', ...gitFiles)) die('Factory agent path is tracked; will not alter tracked files.');
    const writes = [], removals = [];
    for (const name of names) {
      const dest = path.join(agentDir, name);
      const old = read(dest);
      const current = old && hash(old);
      const wanted = definitions[name];
      if (wanted && current === wanted.sha256) continue;
      if (old && (!Object.hasOwn(managed.files, name) || current !== managed.files[name])) die(`Conflict: unowned or locally modified factory path ${dest}. No agent changes applied.`);
      if (wanted) writes.push([dest, wanted.rendered]);
      else if (old) removals.push(dest);
    }
    // Local-only ignores keep factory materialization out of feature commits.
    // Keep exact entries; never rewrite .gitignore or remove other ignore rules.
    const oldExclude = (single ? read(excludePath) : null) ?? Buffer.alloc(0);
    const lines = new Set(oldExclude.toString('utf8').split(/\r?\n/));
    const missing = single ? gitFiles.map(p => `/${p}`).filter(p => !lines.has(p)) : [];
    const needsManifest = !previous || !previous.equals(nextManifest);
    const changed = writes.length > 0 || removals.length > 0 || missing.length > 0 || needsManifest;
    const result = { status: changed ? (check ? 'SYNC_REQUIRED' : 'SYNCHRONIZED') : 'UP_TO_DATE', root, mode, state_dir: stateDir, repositories: workspace.repositories, discovery_truncated: workspace.truncated, digest, revisions, written: writes.length, removed: removals.length, registry_reload_may_be_required: writes.length > 0 || removals.length > 0 };
    if (check && changed) { console.log(JSON.stringify(result)); return 2; }
    if (!check && changed) {
      fs.mkdirSync(agentDir, { recursive: true });
      if (single) fs.mkdirSync(path.dirname(excludePath), { recursive: true });
      if (missing.length) {
        const newline = oldExclude.length && !oldExclude.toString().endsWith('\n') ? '\n' : '';
        write(excludePath, Buffer.concat([oldExclude, Buffer.from(`${newline}\n# Minion Swarm generated local agents\n${missing.join('\n')}\n`)]));
      }
      // Verify effective excludes before touching agent files. A repository-level
      // negation can override info/exclude; report rather than stage setup files.
      for (const rel of single ? Object.keys(hashes).map(name => `.codex/agents/${name}`) : []) {
        try { git(root, 'check-ignore', '--no-index', '--', rel); }
        catch { die(`Generated agent path is not ignored: ${rel}. Resolve repository ignore policy.`); }
      }
      for (const [dest, content] of writes) write(dest, content);
      for (const dest of removals) fs.unlinkSync(dest);
      if (needsManifest) write(manifestPath, nextManifest);
    }
    for (const [name, wanted] of Object.entries(definitions)) {
      const content = read(path.join(agentDir, name));
      if (!content || hash(content) !== wanted.sha256) die(`Verification failed for ${name}`);
      if (single) {
        try { git(root, 'check-ignore', '--no-index', '--', `.codex/agents/${name}`); }
        catch { die(`Generated agent path is not ignored: ${name}`); }
      }
    }
    console.log(JSON.stringify(result));
    return 0;
  } finally { if (!check) fs.rmdirSync(lock); }
}
try { process.exitCode = main(); }
catch (error) { console.error(`Minion Swarm bootstrap blocked: ${error.message}`); process.exitCode = 1; }
