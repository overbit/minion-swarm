# Minion Swarm

A team of specialized Minions, led by a single accountable Codex session, turning requirements into validated draft pull requests in a single repository or across a workspace of repositories.

## Install

```sh
npx skills add overbit/minion-swarm --skill minion-swarm -a codex -g -y
```

For a project-only skill, omit `-g`. Start Codex in a trusted Git checkout or in a trusted folder containing many Git checkouts, and invoke:

```text
$minion-swarm Implement <feature or issue>.
```

The Lead detects single-repo or workspace mode and automatically synchronizes the ten factory-specific native agents once in the detected root `.codex/agents/`. No separate installer or Python is required. The synchronizer uses Node.js 18+ and Git, never modifies global agent definitions or existing Codex config, protects user-edited files, and keeps generated files out of feature commits (local Git excludes in single mode; non-Git parent in workspace mode). If Codex has cached its agent registry, restart the session and invoke the factory again.

## Workspace example

```text
workspace/
  api/       (.git)
  web/       (.git)
  contracts/ (.git)
```

Launch Codex from `workspace/` and invoke `$minion-swarm Add a new API field and update its consumers.` The Lead discovers repositories, scopes the affected ones, coordinates their dependent tasks and integration tests, runs all three reviews on the integrated candidate, and opens one draft PR for each changed repository. Unrelated repos stay untouched. Launch inside `api/` for single-repo mode. See [workspace rules](skills/minion-swarm/references/workspaces.md) for limits, trust and resume behavior.

## Migrating from previous versions

Install `minion-swarm` using the command above; the skill has a new identifier, so a normal update of `minions-factory` or `software-factory` may not migrate it. Finish active runs under their original skill version before switching. Single-repo runs use `git rev-parse --git-path minion-swarm` for local state; workspace runs use `<workspace>/.codex/minion-swarm/`. Earlier `minions_factory_*`, `software_factory_*` and `sf_*` agents and old run records remain untouched and are never dispatched by Minion Swarm. Review and remove the old installation separately if no longer needed.

## Update

```sh
npx skills update
```

The next factory invocation refreshes the project-local agents from the installed skill. See [installation](skills/minion-swarm/references/installation.md) for model settings, permissions and verification, and [workflow](skills/minion-swarm/SKILL.md) for the full factory protocol.
