# Codex CLI runtime

## Native roles and model routing

The interactive root Codex session is the Lead. Use the native subagent lifecycle exposed to that session: spawn by custom agent name, send/steer as needed, wait for all required results, close completed threads to free capacity. Use actual tool schemas present in the session; do not hard-code internal tool names or fabricate thread IDs. `/subagents` lets the human inspect or switch threads; `/agents` shows the broader agent command center. Keep business decisions in the root thread.

The installed skill's `AGENTS.md` and ten TOML templates in `assets/codex/agents/` are the factory's sole source of shared instructions and native role definitions. Explicitly read the bundled `AGENTS.md`; it is not a repository-wide or user-wide instruction file. At invocation/resume, execute the bundled Node synchronizer from the original launch folder, using the selected installed skill path. User installation (`~/.agents/skills/minion-swarm/`) registers one namespaced set in `$CODEX_HOME/agents/` (default `~/.codex/agents/`) for all workspaces; project installation registers once at the installation owner's `.codex/agents/`. Registration ownership and run ledgers are separate. No target repo files or excludes are written for a user installation. Project installation uses exact local Git excludes when its owner lies inside a Git checkout. Never modify Codex config, unrelated agents, or existing `AGENTS.md` files. Report competing registrations via `other_agent_paths`; require actual loaded revisions before delegating work, and never silently remove legacy or customized copies. Use exact `name` values. Factory roles are intended only for dispatch by the Lead with a run/task ID; scope and naming do not create a separate access-control boundary. Pinned model/effort values take precedence over spawn defaults; update the trusted source bundle rather than editing generated registration files.

| Role | Custom agent name | Class |
|---|---|---|
| Lead (root) | main Codex session | SMART |
| Bounded exploration | `minion_swarm_explorer_cheap` | CHEAP |
| Complex exploration | `minion_swarm_explorer_smart` | SMART |
| Planner | `minion_swarm_planner` | SMART |
| Independent plan review | `minion_swarm_plan_reviewer` | SMART |
| Bounded implementation/remediation | `minion_swarm_implementer_cheap` | CHEAP |
| Complex implementation/remediation | `minion_swarm_implementer_smart` | SMART |
| Independent security review | `minion_swarm_security_reviewer` | SMART |
| Independent code/architecture review | `minion_swarm_code_architecture_reviewer` | SMART |
| Independent feature/spec review | `minion_swarm_feature_reviewer` | SMART |
| Commit/push/draft PR | `minion_swarm_git` | CHEAP |

Defaults: SMART = `gpt-6.2-sol`, high effort; CHEAP = `gpt-6-luna`, high effort. For the hardest work, the operator can configure the source bundle SMART definitions and root to `gpt-6.2-astra` with a supported effort. Luna is intended for narrow, predictable tasks; high effort is the documented starting recommendation for Luna subagents. Verify availability for the actual account, provider and CLI. Never silently switch mandatory roles to a different tier. Escalate a bounded task to the SMART counterpart when complex or unsuccessful; Git remains CHEAP.

## Capability preflight

- Execute automatic bootstrap first; confirm the named roles are visible in the current session, native subagents enabled, and the root is using the intended SMART model. Compare the helper digest before each dispatch batch (`--check`), and each specialist's self-reported `factory_agent_revision` against the corresponding template revision. Do not accept a cached or mismatched role; reload/restart the session if necessary. Check agent configuration sources for duplicate names or unexpected overrides. Confirm agents can inspect the same authorized repository set and candidate snapshot/vector. For workspace mode confirm the parent and affected repos are trusted and accessible. Project-local definitions may require launching at the skill installation owner or a fresh session with appropriate project root markers, as documented in [workspaces.md](workspaces.md). For user scope, normal permissions must allow writing the user registry; never fall back to project registration. When `other_agent_paths` is non-empty or registry loading is uncertain, run a read-only revision probe with each affected named role before handing it an implementation or Git task. If the available runtime cannot expose named custom agents, model selection or separate threads, stop at the affected gate; do not simulate independent reviews.
- Confirm workspace and each selected repository instructions (`AGENTS.md` and nested guidance), access, current branch, base, working tree, and available commands/tests; manually resolve child guidance not loaded by the parent session. Confirm an authorized feature branch or isolated worktree. Check `git` and authenticated `gh` (or an authorized equivalent connector) for delivery. Do not install connectors or change permissions during a factory run without explicit authorization.
- Configure concurrency to accommodate at least three reviewers. Recommended `agents.max_concurrent_threads_per_session = 6`; use the actual limit and close finished threads. Queue independent agents if slots are scarce; keep all three reviews independent even if sequential. Do not spawn grandchildren. Keep a Git agent thread only when useful and capacity permits; otherwise reopen the same named role.
- Use native Codex plan/progress tracking when available; the factory plan and ledger remain the source of truth. A native Plan mode session is for planning only until the human switches to an implementation-capable mode. Never interpret a native mode switch or sandbox permission as approval of a specific unapproved master plan. If a run awaits a human decision, stop at that gate and return a concise decision request.
- Respect parent sandbox, approval and provider settings. Codex custom agent files do not override the parent's sandbox or approval policy. Read-only exploration/review is a behavioral restriction, not a separate security sandbox. When possible use a read-only parent mode for a review-only phase; otherwise freeze and check the candidate before and after. No reviewer is permitted to edit files, stage, commit or push. Do not suppress tool approvals; approval requests may come from inactive threads.
- A non-interactive session cannot reliably collect new approvals. For human-gated features, prefer interactive CLI; otherwise report `AWAITING_HUMAN_APPROVAL` or `BLOCKED` and resume only with recorded explicit decisions. Never use unrestricted permissions as a workaround.

## Dispatch and isolation

Give each spawn a bounded task: run/task ID, role, canonical workspace and repo ID(s), explicit repository/worktree, base/head/tree or vector, plan revision and criteria, relevant evidence, allowed file scope, expected output and no-recursion rule. Pass the plan and actual evidence rather than expecting full parent history to be inherited. Use a fresh planner-independent agent for plan review; use three fresh separate reviewer threads for every implementation cycle. Do not include another reviewer's verdict as a desired answer. Wait for all before consolidating. Close threads after saving their outputs; never treat timeout, interruption or missing output as PASS.

Native subagents may share a checkout; spawning alone is not write isolation. Parallelize only disjoint owned paths/repos with satisfied dependencies and non-conflicting build/test work; use explicitly assigned Git worktrees for isolated changes when necessary, or serialize. Never have multiple agents mutate the same index or branch. Integrate results into one candidate before review. Preserve user work and stop on unexpected changes; do not stash/reset/clean or overwrite to manufacture a clean tree.

Before every review, prefer a committed candidate from `minion_swarm_git`; record `git rev-parse HEAD`, `git rev-parse HEAD^{tree}`, base and `git status --porcelain` and verify the relevant candidate is clean and contains no unrelated work. Give the reviewers the exact base and candidate IDs (e.g. inspect `git diff <base> <candidate>`), plan and test evidence. Verify the snapshot and status after reviewers finish; invalidate results if the actual code or relevant workspace changed, then re-run all three. If a clean candidate cannot be established without disturbing user changes, isolate it or block. A commit metadata-only change can retain review evidence only when the tree and relevant base/plan are proven identical; code changes always require fresh review. Do not treat isolated partial reviews as an integrated review. In workspace mode the final candidate is the complete vector of changed and relevant read-only repository snapshots; every reviewer checks all applicable repos, not merely its own checkout. Use explicit command working directories and cross-repo integration evidence. Any relevant drift forces all three reviews again.

## Git and delivery

Use `minion_swarm_git` alone for commits and delivery; assign one explicit repository per Git task and never run Git against the non-Git parent. After the integrated gate, create one draft PR per changed repository, preflight every destination, and preserve partial delivery records if any operation fails. The Lead supplies exact allowed paths/hunks, expected branch/head, and later validated tree/head and base. Keep commits atomic and semantic. A staged unrelated change is a blocker, not something to unstage automatically. Use `gh pr create --draft --base <base> --head <branch> --title <title> --body-file <file>` when GitHub CLI is available and authorized; use `gh pr list`/`gh pr view` to check for duplicates and confirm draft status, URL and refs. An existing non-draft or mismatched PR must be reported rather than silently modified. Never merge or mark ready. For other Git hosts, use an authorized draft-PR equivalent only when it preserves the same guarantees.

## Resume and status

Maintain the structured ledger described in [records.md](records.md), under local Git metadata (single mode) or the non-Git workspace `.codex/minion-swarm/` (workspace mode). Keep only the Lead as writer. On `codex resume` or a resumed/fresh factory session, synchronize first, check the stored bundle digest, and recover the ledger and verify exact plan revision, approval, repository identities, scope, candidate vector, tests and review evidence before resuming. Do not assume saved threads are still active; re-spawn missing reviewers if evidence is absent. `/subagents` exposes individual native threads; milestone summaries stay in the root. Do not equate native thread completion with successful factory delivery.

## Documentation

Checked 2026-12-03 against official Codex documentation:
- https://learn.chatgpt.com/docs/agent-configuration/subagents
- https://learn.chatgpt.com/docs/config-file/config-reference
- https://learn.chatgpt.com/docs/models?surface=cli
- https://learn.chatgpt.com/docs/build-skills
- https://learn.chatgpt.com/docs/developer-commands?surface=cli

Use the currently installed CLI and current official docs if a capability or key has changed. If an account, version, permission or capability blocks the required workflow, identify the exact blocker and stop at the affected gate. Do not fabricate model selection, agent runs, tests, commits or PRs.
