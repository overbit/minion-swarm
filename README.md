# Minion Swarm

A team of specialized Minions, led by a single accountable Codex session, turning requirements into a validated draft pull request.

## Install

```sh
npx skills add overbit/minion-swarm --skill minion-swarm -a codex -g -y
```

For a project-only skill, omit `-g`. Start Codex in a trusted Git checkout and invoke:

```text
$minion-swarm Implement <feature or issue>.
```

The Lead automatically synchronizes the ten factory-specific native agents in the target repository's `.codex/agents/`. No separate installer or Python is required. The synchronizer uses Node.js 18+ and Git, never modifies global agent definitions or existing Codex config, protects user-edited files, and excludes its generated files from feature commits using local Git metadata. If Codex has cached its agent registry, restart the session and invoke the factory again.

## Migrating from previous versions

Install `minion-swarm` using the command above; the skill has a new identifier, so a normal update of `minions-factory` or `software-factory` may not migrate it. Finish active runs under their original skill version before switching. New runs use `git rev-parse --git-path minion-swarm` for local state. Earlier `minions_factory_*`, `software_factory_*` and `sf_*` agents and old run records remain untouched and are never dispatched by Minion Swarm. Review and remove the old installation separately if no longer needed.

## Update

```sh
npx skills update
```

The next factory invocation refreshes the project-local agents from the installed skill. See [installation](skills/minion-swarm/references/installation.md) for model settings, permissions and verification, and [workflow](skills/minion-swarm/SKILL.md) for the full factory protocol.
