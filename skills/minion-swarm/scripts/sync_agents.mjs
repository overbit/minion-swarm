#!/usr/bin/env node
// Run by the Lead from the original launch folder. Registration follows the loaded skill, not the target repositories.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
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
// Resolve the selected installation, including the skills CLI's symlink mode.
// The lexical script path identifies the installation when available; a real
// path supplied by the runtime is accepted only if it maps unambiguously.
function installation(workspace) {
  const home = fs.realpathSync(os.homedir());
  const configuredHome = process.env.CODEX_HOME;
  if (configuredHome && !path.isAbsolute(configuredHome)) die('CODEX_HOME must be an absolute path.');
  const codexHome = configuredHome || path.join(home, '.codex');
  const selected = path.dirname(path.dirname(path.resolve(process.argv[1])));
  const source = fs.realpathSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '..'));
  const candidates = [];
  const add = (skillDir, scope, owner, registry) => {
    const normalized = path.resolve(skillDir);
    if (!candidates.some(c => c.skillDir === normalized)) candidates.push({ skillDir: normalized, scope, owner, registry });
  };
  add(path.join(home, '.agents/skills/minion-swarm'), 'user', home, codexHome);
  add(path.join(codexHome, 'skills/minion-swarm'), 'user', home, codexHome);
  for (let dir = fs.realpathSync(process.cwd()); ; dir = path.dirname(dir)) {
    add(path.join(dir, '.agents/skills/minion-swarm'), 'project', dir, path.join(dir, '.codex'));
    if (dir === workspace.root || dir === path.dirname(dir)) break;
  }
  const matches = candidates.filter(c => {
    try { return fs.realpathSync(c.skillDir) === source; }
    catch (error) { if (error.code === 'ENOENT' || error.code === 'ENOTDIR') return false; throw error; }
  });
  const exact = matches.find(c => c.skillDir === selected);
  if (exact) return exact;
  if (matches.length === 1) return matches[0];
  die(matches.length ? 'Ambiguous skill installation; invoke the selected installed SKILL.md via its lexical installation path.' : 'Cannot identify the installed skill scope. Install with npx skills add (global or project) and invoke that copy; no target agent files were installed.');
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
  const install = installation(workspace);
  const { registry, scope, owner, skillDir } = install;
  const agentDir = path.join(registry, 'agents');
  directory(registry); directory(agentDir);
  const gitPath = name => path.resolve(root, git(root, 'rev-parse', '--git-path', name).trim());
  // Run state follows the workspace; agent ownership follows the installation.
  const stateDir = single ? gitPath('minion-swarm') : path.join(root, '.codex', 'minion-swarm');
  const projectInGit = scope === 'project' && single;
  const registrationDir = scope === 'user' ? path.join(registry, 'minion-swarm')
    : projectInGit ? (owner === root ? stateDir : path.join(stateDir, 'agent-installations', hash(owner)))
    : path.join(registry, 'minion-swarm');
  const manifestPath = path.join(registrationDir, 'agents.json');
  const lock = path.join(registrationDir, 'agents-sync.lock');
  const excludePath = projectInGit ? gitPath('info/exclude') : null;
  // Check existing path components before any recursive mkdir. Never follow
  // symlinks in the registry or ownership metadata below an existing root.
  for (let p = registrationDir; ; p = path.dirname(p)) {
    directory(p);
    if (p === registry || p === stateDir || p === path.dirname(p)) break;
  }
  if (projectInGit) { directory(path.dirname(stateDir)); directory(path.dirname(excludePath)); }
  const definitions = loadBundle();
  const hashes = Object.fromEntries(Object.entries(definitions).map(([name, value]) => [name, value.sha256]));
  const revisions = Object.fromEntries(Object.entries(definitions).map(([name, value]) => [name.slice(0, -5), value.revision]));
  const instructions = read(path.join(skillDir, 'AGENTS.md'));
  if (!instructions) die('Missing bundled AGENTS.md; reinstall the selected skill.');
  const instructionsHash = hash(instructions);
  const digest = hash(JSON.stringify({ files: hashes, instructions: instructionsHash }));
  const nextManifest = Buffer.from(JSON.stringify({ schema: 1, digest, instructions_sha256: instructionsHash, files: hashes }, null, 2) + '\n');
  if (!check) {
    fs.mkdirSync(registrationDir, { recursive: true });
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
    const gitFiles = projectInGit ? names.map(name => path.relative(root, path.join(agentDir, name)).split(path.sep).join('/')) : [];
    if (projectInGit && git(root, 'ls-files', '-z', '--', ...gitFiles)) die('Factory agent path is tracked; will not alter tracked files.');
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
    const oldExclude = (projectInGit ? read(excludePath) : null) ?? Buffer.alloc(0);
    const lines = new Set(oldExclude.toString('utf8').split(/\r?\n/));
    const missing = projectInGit ? gitFiles.map(p => `/${p}`).filter(p => !lines.has(p)) : [];
    const needsManifest = !previous || !previous.equals(nextManifest);
    const changed = writes.length > 0 || removals.length > 0 || missing.length > 0 || needsManifest;
    // Other project copies are legacy or separately installed roles. Inspect
    // only the active launch ancestry, never child repositories; do not delete
    // or update those files when using a user installation.
    const otherRegistries = new Set([path.join(os.homedir(), '.codex', 'agents')]);
    if (process.env.CODEX_HOME) otherRegistries.add(path.join(process.env.CODEX_HOME, 'agents'));
    for (let dir = fs.realpathSync(process.cwd()); ; dir = path.dirname(dir)) {
      otherRegistries.add(path.join(dir, '.codex', 'agents'));
      if (dir === root || dir === path.dirname(dir)) break;
    }
    const otherAgentPaths = [];
    for (const candidate of otherRegistries) {
      if (path.resolve(candidate) === path.resolve(agentDir)) continue;
      for (const name of names) {
        const file = path.join(candidate, name);
        if (stat(file)) otherAgentPaths.push(file);
      }
    }
    const result = { install_scope: scope, skill_dir: skillDir, installation_root: owner, agent_dir: agentDir, registration_state_dir: registrationDir, instructions_sha256: instructionsHash, other_agent_paths: otherAgentPaths, status: changed ? (check ? 'SYNC_REQUIRED' : 'SYNCHRONIZED') : 'UP_TO_DATE', root, mode, state_dir: stateDir, repositories: workspace.repositories, discovery_truncated: workspace.truncated, digest, revisions, written: writes.length, removed: removals.length, registry_reload_may_be_required: writes.length > 0 || removals.length > 0 };
    if (check && changed) { console.log(JSON.stringify(result)); return 2; }
    if (!check && changed) {
      fs.mkdirSync(agentDir, { recursive: true });
      if (projectInGit) fs.mkdirSync(path.dirname(excludePath), { recursive: true });
      if (missing.length) {
        const newline = oldExclude.length && !oldExclude.toString().endsWith('\n') ? '\n' : '';
        write(excludePath, Buffer.concat([oldExclude, Buffer.from(`${newline}\n# Minion Swarm generated local agents\n${missing.join('\n')}\n`)]));
      }
      // Verify effective excludes before touching agent files. A repository-level
      // negation can override info/exclude; report rather than stage setup files.
      for (const rel of projectInGit ? Object.keys(hashes).map(name => path.relative(root, path.join(agentDir, name)).split(path.sep).join('/')) : []) {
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
      if (projectInGit) {
        try { git(root, 'check-ignore', '--no-index', '--', path.relative(root, path.join(agentDir, name)).split(path.sep).join('/')); }
        catch { die(`Generated agent path is not ignored: ${name}`); }
      }
    }
    console.log(JSON.stringify(result));
    return 0;
  } finally { if (!check) fs.rmdirSync(lock); }
}
try { process.exitCode = main(); }
catch (error) { console.error(`Minion Swarm bootstrap blocked: ${error.message}`); process.exitCode = 1; }
