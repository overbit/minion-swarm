# Software Factory

Human-supervised multi-agent software engineering for Codex CLI, from requirements to a validated draft pull request.

## Install

```sh
npx skills add overbit/software-factory --skill software-factory -a codex -g -y
```

For a project-only skill, omit `-g`. Start Codex in a trusted Git checkout and invoke:

```text
$software-factory Implement <feature or issue>.
```

The Lead automatically synchronizes the ten factory-specific native agents in the target repository's `.codex/agents/`. No separate installer or Python is required. The synchronizer uses Node.js 18+ and Git, never modifies global agent definitions or existing Codex config, protects user-edited files, and excludes its generated files from feature commits using local Git metadata. If Codex has cached its agent registry, restart the session and invoke the factory again.

## Update

```sh
npx skills update
```

The next factory invocation refreshes the project-local agents from the installed skill. See [installation](skills/software-factory/references/installation.md) for model settings, permissions and verification, and [workflow](skills/software-factory/SKILL.md) for the full factory protocol.
