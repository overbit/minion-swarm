// Offline regression tests: node --test scripts/test_workspace.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const skill = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const node = process.execPath;
const git = (dir, ...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const agentDir = root => path.join(root, '.codex', 'agents');
const agent = root => path.join(agentDir(root), 'minion_swarm_planner.toml');
const count = root => fs.readdirSync(agentDir(root)).filter(f => /^minion_swarm_.*\.toml$/.test(f)).length;
function temp(t) {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'minion-swarm-test-')));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}
function repo(dir) {
  fs.mkdirSync(dir, { recursive: true });
  git(dir, 'init', '-q');
  git(dir, '-c', 'user.name=Minion Test', '-c', 'user.email=test@example.invalid', 'commit', '-q', '--allow-empty', '-m', 'initial');
  return dir;
}
function run(dir, script, args = [], bundle = skill) {
  return spawnSync(node, [path.join(bundle, 'scripts', script), ...args], { cwd: dir, encoding: 'utf8' });
}
function json(result, code = 0) {
  assert.equal(result.status, code, result.stderr);
  return JSON.parse(result.stdout);
}
test('single repo from subdirectory: check is read-only, sync ignores generated roles, repeat is idempotent', t => {
  const root = repo(temp(t)), sub = path.join(root, 'src'); fs.mkdirSync(sub);
  const discovered = json(run(sub, 'workspace.mjs'));
  assert.equal(discovered.mode, 'single'); assert.equal(discovered.root, root);
  assert.equal(json(run(sub, 'sync_agents.mjs', ['--check']), 2).status, 'SYNC_REQUIRED');
  assert.equal(fs.existsSync(path.join(root, '.codex')), false);
  const synced = json(run(sub, 'sync_agents.mjs'));
  assert.equal(synced.mode, 'single'); assert.equal(count(root), 10);
  assert.equal(git(root, 'status', '--porcelain'), '');
  assert.equal(json(run(root, 'sync_agents.mjs', ['--check'])).status, 'UP_TO_DATE');
  assert.equal(json(run(root, 'sync_agents.mjs')).written, 0);
});
test('workspace discovers nested repos and linked worktrees, skips symlinks, dependency dirs, hidden dirs and nested repo boundaries', t => {
  const root = temp(t), api = repo(path.join(root, 'api'));
  const web = repo(path.join(root, 'services', 'web app'));
  git(api, 'worktree', 'add', '-q', '-b', 'linked', path.join(root, 'linked'));
  repo(path.join(api, 'nested')); repo(path.join(root, '.hidden', 'repo'));
  repo(path.join(root, 'node_modules', 'dep'));
  fs.symlinkSync(web, path.join(root, 'alias'), 'dir');
  const result = json(run(root, 'workspace.mjs'));
  assert.equal(result.mode, 'workspace'); assert.deepEqual(result.repositories.map(r => r.id).sort(), ['api', 'linked', 'services/web app']);
  assert.equal(result.repositories.find(r => r.id === 'api').common_git_dir, result.repositories.find(r => r.id === 'linked').common_git_dir);
  assert.ok(result.skipped.includes('alias'));
  const childStatus = git(api, 'status', '--porcelain');
  const childExclude = fs.readFileSync(path.join(api, '.git', 'info', 'exclude'));
  assert.equal(json(run(root, 'sync_agents.mjs', ['--check']), 2).status, 'SYNC_REQUIRED');
  assert.equal(fs.existsSync(path.join(root, '.codex')), false);
  const synced = json(run(root, 'sync_agents.mjs'));
  assert.equal(synced.state_dir, path.join(root, '.codex', 'minion-swarm'));
  assert.equal(count(root), 10);
  assert.equal(fs.existsSync(agentDir(api)), false); assert.equal(fs.existsSync(agentDir(web)), false);
  assert.equal(git(api, 'status', '--porcelain'), childStatus);
  assert.deepEqual(fs.readFileSync(path.join(api, '.git', 'info', 'exclude')), childExclude);
  assert.equal(json(run(root, 'sync_agents.mjs')).status, 'UP_TO_DATE');
});
test('workspace updates only owned agents; protects user edits and unrelated roles', t => {
  const root = temp(t); repo(path.join(root, 'api')); repo(path.join(root, 'web'));
  const bundle = path.join(temp(t), 'bundle'); fs.cpSync(skill, bundle, { recursive: true });
  const first = json(run(root, 'sync_agents.mjs', [], bundle));
  const unrelated = path.join(agentDir(root), 'my_agent.toml'); fs.writeFileSync(unrelated, 'user-owned');
  const template = path.join(bundle, 'assets', 'codex', 'agents', 'minion_swarm_planner.toml');
  fs.appendFileSync(template, '\n# test bundle update\n');
  const second = json(run(root, 'sync_agents.mjs', [], bundle));
  assert.notEqual(second.digest, first.digest); assert.equal(second.written, 1);
  assert.equal(fs.readFileSync(unrelated, 'utf8'), 'user-owned');
  fs.appendFileSync(agent(root), '\n# user customization\n');
  const before = fs.readFileSync(agent(root));
  fs.appendFileSync(template, '\n# another update\n');
  const blocked = run(root, 'sync_agents.mjs', [], bundle);
  assert.equal(blocked.status, 1); assert.match(blocked.stderr, /Conflict/);
  assert.deepEqual(fs.readFileSync(agent(root)), before);
});
test('unsafe workspace setup and no-repo folders block; tracked repo roles block', t => {
  const empty = temp(t);
  assert.equal(run(empty, 'sync_agents.mjs').status, 1); assert.equal(fs.existsSync(path.join(empty, '.codex')), false);
  const workspace = temp(t); repo(path.join(workspace, 'api'));
  fs.symlinkSync(temp(t), path.join(workspace, '.codex'), 'dir');
  const unsafe = run(workspace, 'sync_agents.mjs'); assert.equal(unsafe.status, 1); assert.match(unsafe.stderr, /Unsafe directory/);
  const root = repo(temp(t)); fs.mkdirSync(agentDir(root), { recursive: true }); fs.writeFileSync(agent(root), 'tracked'); git(root, 'add', '.codex/agents/minion_swarm_planner.toml');
  assert.match(run(root, 'sync_agents.mjs').stderr, /tracked/); assert.equal(fs.readFileSync(agent(root), 'utf8'), 'tracked');
});
test('workspace depth limit is explicit, and one child checkout is still workspace mode', t => {
  const root = temp(t); repo(path.join(root, 'api')); repo(path.join(root, 'a', 'b', 'c', 'd', 'e', 'f', 'g', 'deep'));
  const result = json(run(root, 'workspace.mjs'));
  assert.equal(result.mode, 'workspace'); assert.equal(result.truncated, true); assert.deepEqual(result.repositories.map(r => r.id), ['api']);
});
