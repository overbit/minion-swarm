# Install and run with Codex CLI

Use a current Codex CLI with native custom agents, Node.js 18+ for the bundled helper (use the version required by your installed skills CLI), Git, and authenticated GitHub CLI or an authorized equivalent for delivery. The skill manages only its own agent definitions. It does not require Python.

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

**No separate agent install or update command is needed.** On every invocation (including planning-only and resume), the Lead automatically runs `scripts/sync_agents.mjs` from the original Codex launch folder using the selected skill's installed script path. The helper resolves the actual installation scope, including symlinked installations. It never chooses scope from the target repository. If the selected physical source matches both global and project installation links, preserve the selected lexical installation path; an ambiguous or unsupported path blocks setup.

| Scope | Bundled instructions and definitions | Native Codex registration |
|---|---|---|
| Global (`-g`) | `~/.agents/skills/minion-swarm/AGENTS.md` and `assets/codex/agents/` inside the skill | `$CODEX_HOME/agents/` (default `~/.codex/agents/`) |
| Project | `<install-root>/.agents/skills/minion-swarm/AGENTS.md` and `assets/codex/agents/` inside the skill | `<install-root>/.codex/agents/` |

Codex discovers native custom agents in its user/project registry, not in an arbitrary skill folder. The synchronizer therefore renders only the ten namespaced TOML registrations with their revision stamps into the appropriate registry. The canonical skill content stays read-only and moves with `npx skills add` / `npx skills update`. A global install uses one shared registration manifest at `$CODEX_HOME/minion-swarm/agents.json` (default `~/.codex/minion-swarm/agents.json`) and does not write agent files or Git excludes in any target repository or workspace. A local install uses only its install owner's registry and locally managed ownership metadata; exact Git excludes protect generated role paths when the owner is in a checkout. Run state is separate and follows the actual execution root. Neither scope copies the skill's `AGENTS.md` to a repo or to global Codex instructions. Existing repository `AGENTS.md`, `config.toml`, `.gitignore`, unrelated agents, tracked agent paths and user edits are preserved.

Codex must be allowed to write the selected registry and ownership metadata. Use the normal permission flow if global setup writes outside the sandbox. Do not fall back to repo copies. If a project-installed skill's owner is not recognized as the project, launch at that trusted install root; for a non-Git workspace, if necessary use `codex -c 'project_root_markers=[]'`. In read-only/Plan mode the Lead checks with `--check` first. After initial sync or updates, a session restart may be needed for native role discovery; resume with the same invocation. No manual script execution is required.

## Update

Use the normal skills CLI update mechanism:

```sh
npx skills update
```

The next factory invocation automatically reconciles the selected installation's native registry with the newly installed skill bundle, replacing only unchanged files it previously managed. It never silently fetches or executes a newer remote version. The skill pins its bundle for a run; do not update an installation shared by active runs until they finish. Detect drift before every dispatch batch. On a resumed run after an update, independently re-review the plan and candidate under the new definitions. See the [skills CLI](https://github.com/vercel-labs/skills) for supported update commands.

The older `sf_*`, `software_factory_*` and `minions_factory_*` registrations, if installed by an earlier version, are not used by Minion Swarm. They are intentionally not deleted automatically because they could have been customized. The ten new roles use an explicit `minion_swarm_` namespace, and reject work without a factory run and task ID. Native roles are discoverable at their registration scope; the naming and factory-only instructions are not a security boundary.

## Migrating from previous versions

Install `minion-swarm` using the command above; the skill has a new identifier, so a normal update of `minions-factory` or `software-factory` may not migrate it. Finish active runs under their original skill version before switching. Single-repo runs use `git rev-parse --git-path minion-swarm` for local state; workspace runs use `<workspace>/.codex/minion-swarm/`. Resume older runs at their original root. Earlier `minions_factory_*`, `software_factory_*` and `sf_*` agents and old run records remain untouched and are never dispatched by Minion Swarm. Review and remove the old installation separately if no longer needed. Earlier versions of `minion-swarm` placed `minion_swarm_*` registrations in each execution root. A globally installed updated skill never refreshes or deletes those legacy copies. The helper reports matching names in other active registries via `other_agent_paths`. Verify actual role revisions before allowing work; if old project copies shadow the selected registry, report the exact paths and obtain authorization to remove only verified, unchanged, untracked managed copies. Preserve customized/tracked definitions and unrelated agents. Restart if needed.

## Optional configuration

Merge only required keys from `assets/codex/config.example.toml` into existing trusted Codex configuration. Do not duplicate an `[agents]` table. The root session is the Lead. Defaults: SMART `gpt-6.2-sol` / high; CHEAP `gpt-6-luna` / high. Verify model availability in your Codex account. To change pinned specialist models, customize the trusted source templates before installation/distribution, not the generated files. The synchronizer protects local edits from being overwritten. Configure the root model separately through Codex; do not alter permissions automatically.

For planning only: `$minion-swarm Explore and plan <feature>; stop before implementation.`

For resumption: `codex resume`, then `$minion-swarm Resume the existing run from its recorded gate.`

Inspect native threads via `/subagents` and check permissions via `/permissions`. After sync, if required roles are not exposed, start a fresh session. Never simulate a missing named reviewer.

## Verification

In a disposable trusted Git repo and separately in a parent folder containing two or more disposable repos, invoke the skill and verify the Lead executes the sync without asking you to run it. With a global installation, confirm ten roles exist only in the user registry, that another repo/workspace reuses the same registry, and that target `AGENTS.md`, agent directories, Git excludes and status are unchanged by registration. With a project installation, confirm roles exist only at its install root and are excluded from feature commits if inside Git. In both cases verify actual loaded role revisions match the sync output. Repeat after updating the installed bundle. Test a small feature through three fresh reviews, remediation and a draft PR to an authorized test remote; in workspace mode test a producer/consumer change with one integrated review vector and a draft per changed repo. The helper deterministically checks on-disk definitions; a reported revision helps detect a stale runtime but is not cryptographic attestation of an agent's behaviour.
