// Discover local Git worktrees without following symlinks or entering repositories.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const skipped = new Set(['node_modules', 'vendor', 'dist', 'build', 'target', '__pycache__']);
const maxDepth = 6;
const maxDirectories = 3000;
function stat(p) {
  try { return fs.lstatSync(p); } catch (error) { if (error.code === 'ENOENT') return null; throw error; }
}
function git(cwd, ...args) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trimEnd();
}
function verifyRepo(dir) {
  const marker = stat(path.join(dir, '.git'));
  if (!marker || marker.isSymbolicLink() || (!marker.isDirectory() && !marker.isFile())) throw new Error(`Unsafe or invalid Git marker: ${dir}`);
  const root = fs.realpathSync(git(dir, 'rev-parse', '--show-toplevel'));
  if (root !== dir || git(dir, 'rev-parse', '--is-inside-work-tree') !== 'true') throw new Error(`Not a Git worktree root: ${dir}`);
  return { id: '.', root, common_git_dir: fs.realpathSync(git(dir, 'rev-parse', '--path-format=absolute', '--git-common-dir')) };
}
export function discoverWorkspace(cwd = process.cwd()) {
  for (const key of ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_COMMON_DIR', 'GIT_INDEX_FILE']) {
    if (process.env[key]) throw new Error(`Unset ${key} before discovering worktrees; Git location overrides are unsupported.`);
  }
  const start = fs.realpathSync(cwd);
  for (let current = start; ; current = path.dirname(current)) {
    if (stat(path.join(current, '.git'))) return { mode: 'single', root: current, repositories: [verifyRepo(current)], skipped: [], truncated: false };
    if (current === path.dirname(current)) break;
  }
  if (start === path.parse(start).root) throw new Error('Use a dedicated workspace folder, not the filesystem root.');
  const repositories = [], omitted = [];
  let visited = 0, truncated = false;
  function visit(dir, depth) {
    if (++visited > maxDirectories) { truncated = true; return; }
    if (dir !== start && stat(path.join(dir, '.git'))) {
      const repo = verifyRepo(dir);
      repositories.push({ ...repo, id: path.relative(start, dir).split(path.sep).join('/') });
      return;
    }
    const children = fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name, 'en'));
    for (const entry of children) {
      if (entry.name.startsWith('.') || skipped.has(entry.name)) continue;
      const child = path.join(dir, entry.name);
      if (entry.isSymbolicLink()) { if (omitted.length < 50) omitted.push(path.relative(start, child)); continue; }
      if (!entry.isDirectory()) continue;
      if (depth >= maxDepth || visited >= maxDirectories) { truncated = true; continue; }
      visit(child, depth + 1);
    }
  }
  visit(start, 0);
  repositories.sort((a,b) => a.id.localeCompare(b.id, 'en'));
  if (!repositories.length) throw new Error('No Git worktrees discovered. Start Codex inside a checkout or a folder containing checkouts.');
  return { mode: 'workspace', root: start, repositories, skipped: omitted, truncated, limits: { maxDepth, maxDirectories } };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    if (process.argv.length !== 2) throw new Error('Usage: workspace.mjs (run from the intended root)');
    console.log(JSON.stringify(discoverWorkspace(), null, 2));
  } catch (error) { console.error(`Minion Swarm discovery blocked: ${error.message}`); process.exitCode = 1; }
}
