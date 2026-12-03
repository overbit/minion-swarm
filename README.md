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

The Lead detects single-repo or workspace mode automatically. `AGENTS.md` and the ten canonical TOML role definitions ship with the skill; the Lead synchronizes native Codex registrations at the **skill installation scope**, not the target repository. With `-g`, the skill is at `~/.agents/skills/minion-swarm/` and the ten native registrations are shared in `$CODEX_HOME/agents/` (default `~/.codex/agents/`). Project installation registers once in the installation owner's `.codex/agents/`. Global registration never writes repo agent files or Git excludes. No manual installer or Python is required. The synchronizer uses Node.js and Git, preserves existing instructions, unrelated agents and configuration, and detects locally modified definitions. Restart Codex if its registry is cached.

## Workspace example

```text
workspace/
  api/       (.git)
  web/       (.git)
  contracts/ (.git)
```

Launch Codex from `workspace/` and invoke `$minion-swarm Add a new API field and update its consumers.` The Lead discovers repositories, scopes the affected ones, coordinates their dependent tasks and integration tests, runs all three reviews on the integrated candidate, and opens one draft PR for each changed repository. Unrelated repos stay untouched. Launch inside `api/` for single-repo mode. See [workspace rules](skills/minion-swarm/references/workspaces.md) for limits, trust and resume behavior.

## Migrating from previous versions

Install `minion-swarm` using the command above; the skill has a new identifier, so a normal update of `minions-factory` or `software-factory` may not migrate it. Finish active runs under their original skill version before switching. Single-repo runs use `git rev-parse --git-path minion-swarm` for local state; workspace runs use `<workspace>/.codex/minion-swarm/`. Earlier `minions_factory_*`, `software_factory_*` and `sf_*` agents and old run records remain untouched and are never dispatched by Minion Swarm. Review and remove the old installation separately if no longer needed. Earlier per-repository `minion_swarm_*` registrations are not automatically removed; if they shadow the new registry, the Lead reports the conflict and asks for authorized cleanup of verified managed copies.

## Update

```sh
npx skills update
```

The next factory invocation refreshes the agents in the selected installation scope. See [installation](skills/minion-swarm/references/installation.md) for model settings, permissions and verification, and [workflow](skills/minion-swarm/SKILL.md) for the full factory protocol.
