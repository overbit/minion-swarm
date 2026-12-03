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
const count = dir => fs.readdirSync(dir).filter(f => /^minion_swarm_.*\.toml$/.test(f)).length;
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
function install(root, source = skill, link = false) {
  const dest = path.join(root, '.agents', 'skills', 'minion-swarm');
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  if (link) fs.symlinkSync(source, dest, 'dir');
  else fs.cpSync(source, dest, { recursive: true });
  return dest;
}
function run(dir, script, args = [], bundle = skill, home = dir, codexHome) {
  const env = { ...process.env, HOME: home, USERPROFILE: home };
  delete env.CODEX_HOME;
  if (codexHome) env.CODEX_HOME = codexHome;
  return spawnSync(node, [path.join(bundle, 'scripts', script), ...args], { cwd: dir, env, encoding: 'utf8' });
}
function json(result, code = 0) {
  assert.equal(result.status, code, result.stderr);
  return JSON.parse(result.stdout);
}
function exclude(root) { return fs.readFileSync(path.join(root, '.git', 'info', 'exclude')); }

test('global install serves two repos and their parent; no target agent, instruction, state or ignore writes', t => {
  const home = temp(t), root = temp(t), bundle = install(home);
  const api = repo(path.join(root, 'api')), web = repo(path.join(root, 'web'));
  const guidance = path.join(api, 'AGENTS.md'); fs.writeFileSync(guidance, 'existing instructions\n');
  const before = [api, web].map(r => [git(r, 'status', '--porcelain'), exclude(r)]);
  assert.equal(json(run(api, 'sync_agents.mjs', ['--check'], bundle, home), 2).status, 'SYNC_REQUIRED');
  assert.equal(fs.existsSync(path.join(home, '.codex')), false);
  const synced = json(run(api, 'sync_agents.mjs', [], bundle, home));
  assert.equal(synced.install_scope, 'user'); assert.equal(synced.agent_dir, agentDir(home));
  assert.equal(count(agentDir(home)), 10);
  assert.equal(synced.registration_state_dir, path.join(home, '.codex', 'minion-swarm'));
  assert.equal(synced.state_dir, path.join(api, '.git', 'minion-swarm'));
  assert.equal(json(run(web, 'sync_agents.mjs', [], bundle, home)).written, 0);
  const workspace = json(run(root, 'sync_agents.mjs', [], bundle, home));
  assert.equal(workspace.mode, 'workspace'); assert.equal(workspace.agent_dir, synced.agent_dir);
  assert.equal(workspace.status, 'UP_TO_DATE');
  for (const [i, r] of [api, web].entries()) {
    assert.equal(fs.existsSync(path.join(r, '.codex')), false);
    assert.equal(git(r, 'status', '--porcelain'), before[i][0]); assert.deepEqual(exclude(r), before[i][1]);
    assert.equal(fs.existsSync(path.join(r, '.git', 'minion-swarm')), false);
  }
  assert.equal(fs.readFileSync(guidance, 'utf8'), 'existing instructions\n');
  assert.equal(fs.existsSync(path.join(root, '.codex')), false);
  assert.equal(fs.existsSync(path.join(home, '.codex', 'AGENTS.md')), false);
  assert.ok(fs.existsSync(path.join(bundle, 'AGENTS.md')));
  fs.appendFileSync(path.join(bundle, 'AGENTS.md'), '\n# revised shared instructions\n');
  const changed = json(run(web, 'sync_agents.mjs', ['--check'], bundle, home), 2);
  assert.notEqual(changed.digest, synced.digest); assert.equal(changed.written, 0);
  assert.equal(json(run(web, 'sync_agents.mjs', [], bundle, home)).written, 0);
  assert.equal(fs.existsSync(path.join(web, '.codex')), false);
});

test('project install in repo: local registry at install owner; check is read-only; generated roles ignored', t => {
  const home = temp(t), root = repo(temp(t)), sub = path.join(root, 'src'); fs.mkdirSync(sub);
  const bundle = install(root); const before = git(root, 'status', '--porcelain');
  const discovered = json(run(sub, 'workspace.mjs', [], bundle, home));
  assert.equal(discovered.mode, 'single'); assert.equal(discovered.root, root);
  assert.equal(json(run(sub, 'sync_agents.mjs', ['--check'], bundle, home), 2).status, 'SYNC_REQUIRED');
  assert.equal(fs.existsSync(path.join(root, '.codex')), false);
  const synced = json(run(sub, 'sync_agents.mjs', [], bundle, home));
  assert.equal(synced.install_scope, 'project'); assert.equal(synced.installation_root, root); assert.equal(count(agentDir(root)), 10);
  assert.equal(git(root, 'status', '--porcelain'), before);
  assert.equal(json(run(root, 'sync_agents.mjs', ['--check'], bundle, home)).status, 'UP_TO_DATE');
  assert.equal(json(run(root, 'sync_agents.mjs', [], bundle, home)).written, 0);
  assert.equal(fs.existsSync(path.join(home, '.codex')), false);
});

test('workspace discovery and project install keep child repos, nested checkouts and linked worktrees isolated', t => {
  const home = temp(t), root = temp(t), api = repo(path.join(root, 'api'));
  const web = repo(path.join(root, 'services', 'web app'));
  git(api, 'worktree', 'add', '-q', '-b', 'linked', path.join(root, 'linked'));
  repo(path.join(api, 'nested')); repo(path.join(root, '.hidden', 'repo')); repo(path.join(root, 'node_modules', 'dep'));
  fs.symlinkSync(web, path.join(root, 'alias'), 'dir');
  const bundle = install(root), result = json(run(root, 'workspace.mjs', [], bundle, home));
  assert.equal(result.mode, 'workspace'); assert.deepEqual(result.repositories.map(r => r.id).sort(), ['api', 'linked', 'services/web app']);
  assert.equal(result.repositories.find(r => r.id === 'api').common_git_dir, result.repositories.find(r => r.id === 'linked').common_git_dir);
  assert.ok(result.skipped.includes('alias'));
  const childStatus = git(api, 'status', '--porcelain'), childExclude = exclude(api);
  const synced = json(run(root, 'sync_agents.mjs', [], bundle, home));
  assert.equal(synced.install_scope, 'project'); assert.equal(synced.state_dir, path.join(root, '.codex', 'minion-swarm'));
  assert.equal(count(agentDir(root)), 10);
  assert.equal(fs.existsSync(agentDir(api)), false); assert.equal(fs.existsSync(agentDir(web)), false);
  assert.equal(git(api, 'status', '--porcelain'), childStatus); assert.deepEqual(exclude(api), childExclude);
  assert.equal(json(run(root, 'sync_agents.mjs', [], bundle, home)).status, 'UP_TO_DATE');
});

test('global updates only owned agents in custom CODEX_HOME; reports legacy copies without changing them', t => {
  const home = temp(t), root = repo(temp(t)), bundle = install(home), codexHome = path.join(home, 'custom-codex');
  const first = json(run(root, 'sync_agents.mjs', [], bundle, home, codexHome));
  assert.equal(first.agent_dir, path.join(codexHome, 'agents'));
  assert.equal(fs.existsSync(path.join(home, '.codex')), false);
  const unrelated = path.join(first.agent_dir, 'my_agent.toml'); fs.writeFileSync(unrelated, 'user-owned');
  fs.mkdirSync(agentDir(root), { recursive: true }); fs.writeFileSync(agent(root), 'legacy user copy');
  const oldExclude = exclude(root), template = path.join(bundle, 'assets', 'codex', 'agents', 'minion_swarm_planner.toml');
  fs.appendFileSync(template, '\n# test bundle update\n');
  const second = json(run(root, 'sync_agents.mjs', [], bundle, home, codexHome));
  assert.notEqual(second.digest, first.digest); assert.equal(second.written, 1); assert.ok(second.other_agent_paths.includes(agent(root)));
  assert.equal(fs.readFileSync(agent(root), 'utf8'), 'legacy user copy'); assert.deepEqual(exclude(root), oldExclude);
  assert.equal(fs.readFileSync(unrelated, 'utf8'), 'user-owned');
  const registered = path.join(first.agent_dir, 'minion_swarm_planner.toml'); fs.appendFileSync(registered, '\n# user customization\n');
  const before = fs.readFileSync(registered); fs.appendFileSync(template, '\n# another update\n');
  const blocked = run(root, 'sync_agents.mjs', [], bundle, home, codexHome);
  assert.equal(blocked.status, 1); assert.match(blocked.stderr, /Conflict/); assert.deepEqual(fs.readFileSync(registered), before);
});

test('symlink installs select exact scope, canonical ambiguous path blocks rather than choosing target repo', t => {
  const home = temp(t), root = repo(temp(t)), source = path.join(temp(t), 'bundle'); fs.cpSync(skill, source, { recursive: true });
  const global = install(home, source, true);
  assert.equal(json(run(root, 'sync_agents.mjs', [], source, home)).install_scope, 'user');
  const project = install(root, source, true);
  assert.match(run(root, 'sync_agents.mjs', [], source, home).stderr, /Ambiguous/);
  assert.equal(json(run(root, 'sync_agents.mjs', [], global, home)).install_scope, 'user');
  assert.equal(fs.existsSync(agentDir(root)), false);
  assert.equal(json(run(root, 'sync_agents.mjs', [], project, home)).install_scope, 'project');
  assert.equal(count(agentDir(root)), 10); assert.equal(count(agentDir(home)), 10);
});

test('nested project install registers at install owner not the checkout root', t => {
  const home = temp(t), root = repo(temp(t)), owner = path.join(root, 'module'); fs.mkdirSync(owner);
  const bundle = install(owner), before = git(root, 'status', '--porcelain');
  const synced = json(run(owner, 'sync_agents.mjs', [], bundle, home));
  assert.equal(synced.installation_root, owner); assert.equal(synced.agent_dir, agentDir(owner));
  assert.equal(fs.existsSync(agentDir(root)), false); assert.equal(git(root, 'status', '--porcelain'), before);
});

test('unsafe, unsupported or tracked installation paths and no-repo workspaces block', t => {
  const home = temp(t), empty = temp(t), global = install(home);
  assert.equal(run(empty, 'sync_agents.mjs', [], global, home).status, 1); assert.equal(fs.existsSync(path.join(home, '.codex')), false);
  const root = repo(temp(t)); assert.match(run(root, 'sync_agents.mjs', [], skill, home).stderr, /Cannot identify/);
  const workspace = temp(t); repo(path.join(workspace, 'api')); const bundle = install(workspace);
  fs.symlinkSync(temp(t), path.join(workspace, '.codex'), 'dir');
  assert.match(run(workspace, 'sync_agents.mjs', [], bundle, home).stderr, /Unsafe directory/);
  const project = install(root); fs.mkdirSync(agentDir(root), { recursive: true }); fs.writeFileSync(agent(root), 'tracked'); git(root, 'add', '.codex/agents/minion_swarm_planner.toml');
  assert.match(run(root, 'sync_agents.mjs', [], project, home).stderr, /tracked/); assert.equal(fs.readFileSync(agent(root), 'utf8'), 'tracked');
});

test('workspace depth limit is explicit, and one child checkout is still workspace mode', t => {
  const root = temp(t); repo(path.join(root, 'api')); repo(path.join(root, 'a', 'b', 'c', 'd', 'e', 'f', 'g', 'deep'));
  const result = json(run(root, 'workspace.mjs'));
  assert.equal(result.mode, 'workspace'); assert.equal(result.truncated, true); assert.deepEqual(result.repositories.map(r => r.id), ['api']);
});
