# Install and run with Codex CLI

Use a current Codex CLI with native custom agents, Node.js 18+ (already needed for `npx skills`), Git, and authenticated GitHub CLI or an authorized equivalent for delivery. The skill manages only its own agent definitions. It does not require Python.

## Install

For all your repositories:

```sh
npx skills add overbit/minion-swarm --skill minion-swarm -a codex -g -y
```

Or, from the target repository or workspace root, for that project only:

```sh
npx skills add overbit/minion-swarm --skill minion-swarm -a codex -y
```

Start Codex in a trusted Git checkout, or in the trusted parent folder containing the repositories. See [workspace rules](workspaces.md) for discovery and scope. In the composer, invoke:

```text
$minion-swarm Implement <feature or issue>.
```

**No separate agent install or update command is needed.** On every invocation (including planning-only and resume), the Lead runs the bundled `scripts/sync_agents.mjs` automatically from the detected session root (single repo or workspace). The script uses its own location to find the installed TOML templates, independent of how the skills CLI installed or symlinked the skill. It materializes only `minion_swarm_*.toml` once in the detected root `.codex/agents/`. Single mode records managed-file hashes under local Git metadata and adds exact generated-file paths to local Git excludes. Workspace mode records hashes and run state under the non-Git parent `.codex/minion-swarm/`, leaving all child agent directories and Git excludes untouched. It never edits `config.toml`, `.gitignore`, unrelated agents, or global agent files. Existing user edits, tracked files and unsafe symlinks block sync rather than being overwritten.

Codex must be allowed to write the project agent directory and local state. If the non-Git workspace is not recognized as the project, use the normal trust flow and, if necessary, restart there with `codex -c 'project_root_markers=[]'`. This changes only the launched session, not persistent config. If the selected permission or Plan mode prohibits writes, the Lead performs a read-only check first and reports the blocker if setup is required; never bypass permissions. Native roles may be loaded at session initialization: after the first sync or an update, Codex may require a restart if it cannot see the new roles or their loaded revision. Resume the task with the same invocation; the sync is idempotent. No manual script execution is required.

## Update

Use the normal skills CLI update mechanism:

```sh
npx skills update
```

The next factory invocation automatically reconciles the project role definitions with the newly installed skill bundle, replacing only unchanged files it previously managed. It never silently fetches or executes a newer remote version. The skill pins its bundle for a run; do not change definitions while subagents are active. On a resumed run after an update, independently re-review the plan and candidate under the new definitions. See the [skills CLI](https://github.com/vercel-labs/skills) for supported update commands.

The older `sf_*`, `software_factory_*` and `minions_factory_*` registrations, if installed by an earlier version, are not used by Minion Swarm. They are intentionally not deleted automatically because they could have been customized. The ten new roles use an explicit `minion_swarm_` namespace, and reject work without a factory run and task ID. Codex project-scoped roles are still discoverable in that project; the naming and instructions are not a security boundary.

## Migrating from previous versions

Install `minion-swarm` using the command above; the skill has a new identifier, so a normal update of `minions-factory` or `software-factory` may not migrate it. Finish active runs under their original skill version before switching. Single-repo runs use `git rev-parse --git-path minion-swarm` for local state; workspace runs use `<workspace>/.codex/minion-swarm/`. Resume older runs at their original root. Earlier `minions_factory_*`, `software_factory_*` and `sf_*` agents and old run records remain untouched and are never dispatched by Minion Swarm. Review and remove the old installation separately if no longer needed.

## Optional configuration

Merge only required keys from `assets/codex/config.example.toml` into existing trusted Codex configuration. Do not duplicate an `[agents]` table. The root session is the Lead. Defaults: SMART `gpt-6.2-sol` / high; CHEAP `gpt-6-luna` / high. Verify model availability in your Codex account. To change pinned specialist models, customize the trusted source templates before installation/distribution, not the generated files. The synchronizer protects local edits from being overwritten. Configure the root model separately through Codex; do not alter permissions automatically.

For planning only: `$minion-swarm Explore and plan <feature>; stop before implementation.`

For resumption: `codex resume`, then `$minion-swarm Resume the existing run from its recorded gate.`

Inspect native threads via `/subagents` and check permissions via `/permissions`. After sync, if required roles are not exposed, start a fresh session. Never simulate a missing named reviewer.

## Verification

In a disposable trusted Git repo and separately in a parent folder containing two or more disposable repos, invoke the skill and verify the Lead executes the sync without asking you to run it. Confirm ten project-local roles are present, no global configuration is changed, `git status` excludes generated role files, and the role revisions returned by real native agents match the sync output. Repeat after updating the installed bundle. Test a small feature through three fresh reviews, remediation and a draft PR to an authorized test remote; in workspace mode test a producer/consumer change with one integrated review vector and a draft per changed repo. The helper deterministically checks on-disk definitions; a reported revision helps detect a stale runtime but is not cryptographic attestation of an agent's behaviour.
