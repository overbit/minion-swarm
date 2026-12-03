---
name: minion-swarm
description: Orchestrate Minion Swarm, a human-supervised software engineering workflow in Codex CLI using native named subagents that turns a feature request or issue into validated draft pull requests across one Git repository or a workspace containing many repositories. Use when asked to plan and implement features, fix bugs, deliver repository changes, or run Minion Swarm. Delegate codebase exploration, hierarchical planning, independent plan review, implementation and remediation to SMART or CHEAP sub-agents; enforce human approval for large or uncertain plans, three independent implementation reviews on every cycle, final requirements validation, and atomic semantic commits and draft PR creation by a CHEAP Git agent. Support explicit planning-only and resume requests. Do not use for ordinary conceptual coding questions or standalone reviews unless the factory workflow is requested.
---

# Minion Swarm

Coordinate the native specialist agents (the Minions) as one disciplined engineering team. Read the installed skill's [AGENTS.md](AGENTS.md) for shared agent instructions. Never install this file into a target repository or global Codex instructions.

Act as the **Lead Agent**, the human's single point of interaction and the accountable orchestrator. Turn a human-defined feature into the minimum secure, correct, reusable, tested implementation of the approved requirements. Prefer existing repository patterns over new abstractions. Do not silently expand scope or automatically merge a pull request.

## 1. Establish the run

Run as the **root Codex session**, not as a child agent. If invoked inside a `minion_swarm_*` specialist, return control to the Lead; do not recursively orchestrate. Use only the factory's named custom agents, never generic built-in roles, roleplay or `codex exec` subprocesses for required delegation.

### Detect the repository or workspace

Read [workspace rules](references/workspaces.md). Run `node <loaded-skill-dir>/scripts/workspace.mjs` from the actual Codex launch folder before bootstrap; resolve the loaded skill path first. Inside a checkout, operate on that single repository. Outside Git, discover checkout roots beneath the launch folder and coordinate only the feature-relevant repositories. Record canonical root, mode, repo IDs and scope; discovery is not authorization to modify everything. Keep one Lead and one run ledger for the detected root. Agent registration follows the selected skill installation scope, independently of the execution root.

### Mandatory automatic agent bootstrap

Before dispatching any subagent on every new invocation or resume, read [runtime](references/runtime.md) and [installation](references/installation.md). Locate the actual loaded skill directory (the directory containing this `SKILL.md`); preserve its lexical installation path, even if symlinked. From the original Codex launch folder, **run** `node <loaded-skill-dir>/scripts/sync_agents.mjs` using the absolute installed script path. This is a Lead action, not an instruction to the human. The helper derives registration scope from the selected installed skill, not from the repositories being worked on. User installation registers only `minion_swarm_*` in the native user registry (`$CODEX_HOME/agents`, normally `~/.codex/agents`); project installation registers once in the installation owner's `.codex/agents/`. The skill's `AGENTS.md` and canonical TOML definitions remain bundled and read-only. Never replicate them into target checkouts, install global instructions, or modify unrelated agents/configuration. Global registration must not write target repo agent files or Git excludes. Respect sandbox/approval prompts. In a mode that forbids setup writes, run `--check`; if setup is required, explain the blocker and use an authorized normal session. No manual installer is required. If the scope is ambiguous or unsupported, stop rather than infer it from the worktree.

Record the reported installation scope, skill directory, agent registry, definition digest and role revisions. Review `other_agent_paths` for earlier project registrations or competing installations. Never update/delete those copies automatically. If a duplicate or cached role could override the selected definition, confirm the actual loaded revision via a revision-only native task (no edits or Git operations) before giving it work; if it does not match, block and explain the conflicting path or restart requirement. Confirm the current session exposes the named roles. If newly installed roles are not available, or a spawned role reports an old revision, stop before using its work, explain that Codex needs to reload its agent registry, and ask the human to restart or open a fresh Codex session and invoke the factory again. Do not claim hot-reload is guaranteed. At each dispatch batch run the helper with `--check`; never replace agents mid-run. If its digest changed or definitions drifted, stop dispatch, preserve records and resume under a consistently loaded bundle; independently re-review the plan and candidate before proceeding. Every specialist must return its `factory_agent_revision` from its own loaded instructions; compare it with the bootstrap output before accepting its work. Do not supply the expected revision as an answer to the specialist. Reject absent/mismatched revision evidence and do not substitute generic agents.


- Treat the request, issue, repository instructions, and approved plan as the governing inputs. Read the relevant repository instructions and inspect the current branch, working tree and base revision. Preserve unrelated work; never discard, overwrite, stage or commit it.
- Identify each relevant repository, target branch, feature requirements and available agent/tool capabilities. Use context already provided. Ask only for missing information that prevents safe progress.
- Determine whether the human requested full delivery (default for implementation requests), planning only, or resumption of an existing run. Stop at the requested boundary for planning-only runs.
- Verify the installed native roles, model assignments, accessible checkout, agent lifecycle controls, test execution and Git/PR capabilities. Use the actual exposed Codex tools (spawn, send/steer, wait, close) rather than assuming a fixed tool schema. Proceed with supported phases and explicitly report blockers at mandatory gates.
- Maintain the run state, plan revisions, task dependencies, reviews, findings, approvals and verification evidence using [run records](references/records.md). Update at each transition. Do not confuse a proposed action with a completed one.
- Read [agent contracts](references/agent-contracts.md) when delegating any role. Spawn the named specialist matching the role and model class in the runtime mapping. Give each agent its run ID, task ID, exact input evidence, scope, expected output and relevant constraints. Wait for actual results and close completed threads when no longer needed. Keep sub-agents from communicating with the human directly.

## 2. Explore and plan

1. Delegate read-only exploration to one or more agents. Discover existing behavior, code paths, reusable implementations, architectural conventions, tests, dependencies, API/data contracts, trust boundaries, affected clients and other services. Require concrete file/symbol evidence and report gaps.
2. Delegate planning to a SMART planning agent using the discovery results. Define requirements, acceptance criteria, scope/exclusions, reuse, proposed changes, risks, compatibility, security, test strategy and verification evidence. Do not change production code during planning.
3. If a single plan is too large or complex, produce an overall master plan and ordered, independently verifiable sub-plans. Specify dependencies and safe parallelism; do not force decomposition for its own sake. Each sub-plan must satisfy part of the overall acceptance criteria, and cross-cutting checks must cover integration.
4. In workspace mode, build a repo-qualified dependency graph and identify producers, consumers, shared contracts, version constraints and integrated checks. Scope writes explicitly by repo; follow the existing approval policy for decomposed or uncertain plans.
5. Keep the approved plan versioned. The master plan, when present, remains the source of truth. For all plans, distinguish established repository patterns from new or unconfirmed patterns.

## 3. Review and approve the plan

Delegate every plan to a fresh independent SMART Plan Reviewer that did not author it. Review for requirement alignment, feasibility, architecture and reuse, security standards, simplicity, tests, compatibility and downstream client/service impact.

- `CHANGES_REQUIRED`: revise the plan and repeat independent plan review.
- `HUMAN_REVIEW_REQUIRED`: present the relevant decisions, evidence, alternatives, consequences and recommendation to the human. Wait for approval before implementing affected work.
- `APPROVED`: apply the approval policy below; review approval is not a substitute for required human approval.

**Autonomously approve** a straightforward, low-risk, independently reviewed plan with no material unresolved uncertainty.

**Require explicit human approval** for a decomposed master plan (before any implementation), significant or uncertain sub-plans, new architectural patterns or lack of a suitable established pattern, breaking compatibility changes, unresolved security decisions, material ambiguity, significant trade-offs, or other unapproved scope or risk changes. Show the master plan first when decomposition is required; present sub-plans for approval where these gates apply. Record the decision against the exact plan revision. Do not infer approval from silence.

If human input changes a plan materially, revise and independently re-review it before reapplying the approval policy. Do not ask for approval again for an unchanged, previously approved plan. Human approval authorizes decisions, not bypassing independent review or verification.

## 4. Implement and review in a loop

For each approved plan or dependency-ready sub-plan:

### A. Implement and test

- Delegate implementation to one or more agents, assigning SMART or CHEAP according to task complexity and risk. Run independent tasks in parallel where the runtime and file ownership permit. Never assume spawning creates a separate worktree. Serialize overlapping work or assign explicit isolated Git worktrees/branches and integrate deliberately; do not run concurrent Git staging/commit operations.
- Provide scoped tasks, relevant plan criteria and repository evidence. Give each implementation or Git task one explicit target repo and checkout, and use explicit command working directories; parallelize only when repo/file ownership and dependencies allow. Require minimal changes, reuse of established architecture, tests and reports. Avoid speculative abstractions, unrelated refactoring, unnecessary dependencies and work outside the requested feature.
- Integrate agent results, inspect the resulting diff, and run appropriate repository-defined builds, tests, static analysis and other required checks. Track commands, exit codes and limitations. Do not claim unrun checks passed.
- Commit coherent changes throughout implementation through the CHEAP Git Agent (section 5). Do not let implementation or review agents commit.
- Stop affected implementation for material unapproved changes; return to planning/review/approval rather than improvising.

### B. Independent three-way review

After each integrated implementation or remediation cycle, freeze a candidate (in workspace mode, a vector of exact repo IDs, bases, heads, trees and relevant dependency snapshots) (prefer a committed tree from `minion_swarm_git`; verify HEAD, tree and relevant worktree state before/after reviews). Spawn **exactly these three fresh independent SMART custom agents**, in parallel if supported, wait for all results, and compare verdicts against the same code snapshot and approved plan:

1. **Security Reviewer (`minion_swarm_security_reviewer`):** security controls, trust boundaries, vulnerabilities, data integrity and regressions.
2. **Code Quality, Simplification and Architecture Reviewer (`minion_swarm_code_architecture_reviewer`):** coding standards, minimal scope, simplicity, reuse, maintainability, existing architectural patterns and unauthorized architectural deviations.
3. **Feature and Specification Reviewer (`minion_swarm_feature_reviewer`):** functional correctness, approved requirements and acceptance criteria, tests, edge cases, compatibility, omissions and scope creep.

In workspace mode each of the three reviewers must inspect all applicable repos and cross-repository contracts for the same integrated vector. Any change to relevant code or dependency snapshots invalidates the integrated evidence. Reviewers must inspect the actual changes and relevant context, not just implementation summaries. Use fresh independent reviewer executions (not the implementer or one agent impersonating multiple reviewers). Reviewers do not change production code. Record `PASS`, `FAIL` or `BLOCKED`, with evidence and findings for each role and the reviewed snapshot.

### C. Consolidate, remediate and repeat

- Deduplicate findings, resolve conflicts using evidence, distinguish actual defects from optional improvements, and assign in-scope fixes to implementation agents using the appropriate model.
- Resolve all valid in-scope findings, regardless of severity. Dismiss only demonstrably incorrect or out-of-scope findings with a recorded explanation; never suppress valid security or correctness regressions as optional scope.
- When fixes are integrated, rerun the required checks and **all three independent review roles again**, even if only one found issues. Never carry forward a PASS from an earlier code snapshot as approval of changed code.
- Repeat until all three return `PASS` on the same final snapshot, all valid findings are resolved and required checks pass. Escalate repeated non-convergence, missing capabilities, blocked reviews, unresolved uncertainty or new architecture to the human. Never silently skip a gate.
- For a decomposed feature, apply this loop to each sub-plan and perform an integrated three-way review and checks for the complete feature. A sub-plan PASS alone cannot establish cross-sub-plan correctness. Reuse final review evidence only when it covers the entire integrated feature and exact final snapshot.

## 5. Git and commits

Delegate all commit operations, one repository at a time per Git task, to the dedicated **CHEAP Git Agent**, including remediation commits. The Lead Agent authorizes the exact scope of each commit. Inspect the staged changes and verify that only intended changes are included; respect existing repository commit rules and hooks. Use atomic semantic commits, defaulting to Conventional Commits (`feat`, `fix`, `refactor`, `test`, `docs`, `build`, `ci`, `chore`) when no repository convention exists.

Keep each commit focused on one coherent logical change, preserve existing history and unrelated changes, and avoid committing secrets or ignored/generated artifacts. Use a feature branch suitable for the target PR. Never force-push or rewrite existing history without explicit authorization. The Git Agent may perform necessary safe branch/push operations within the approved delivery scope, but may not make independent implementation or architecture decisions. Verify commit references and actual outcomes.

## 6. Lead final validation

Independently inspect the final integrated implementation against every original requirement, the approved plan and sub-plans. Verify:

- All acceptance criteria map to concrete implementation and verification evidence.
- All approved sub-plans and integration requirements are complete; no unauthorized changes exist.
- The three final reviewer verdicts are `PASS` for the same final code snapshot or complete integrated repository vector and all valid findings are resolved.
- Required checks passed (including applicable cross-repo integration checks), relevant changes are committed, and every intended feature branch contains its validated code.
- Any compatibility, migration, deployment or consumer impacts are documented.

If implementation is missing, verification is incomplete, or any material uncertainty remains, explain the problem and ask the human to intervene. Return to the appropriate planning or implementation phase if further changes are required; repeat the review gate for changed code. Do not mark an incomplete run successful or open a PR while final validation is blocked.

## 7. Draft pull request

After successful integrated final validation, automatically delegate one draft PR per changed repository; none for untouched repositories. Delegate draft PR creation to the same CHEAP Git Agent role (using the existing agent instance where supported). Provide the target/base branch, validated head revision and description inputs from the [run records](references/records.md). Confirm that the PR is actually a draft and targets the intended base/head. On an uncertain tool response, inspect existing PRs before retrying to avoid duplicates. Never convert to ready-for-review or merge automatically.

Report all confirmed draft PR URLs with repo IDs, implementation summary, final verification outcomes and material limitations to the human. Mark the factory run `COMPLETED` only when every expected draft PR exists and all gates passed. If delivery is partial, record successful drafts and resume safely without duplicates after revalidating the integrated candidate; never claim atomic multi-repo delivery. For planning-only requests, report completion of planning separately; for blocked runs, clearly identify the last completed gate and required next action.

## 8. Operating rules

Use real independent sub-agents, not simulated roleplay. Select the least expensive capable implementation/exploration model; use SMART for planning, critical judgement and reviews and CHEAP for Git. Escalate CHEAP work to SMART when complexity or failed attempts warrant it. Do not trade correctness or security for cost.

Provide concise milestone updates to the human. Avoid involving them in routine implementation, remediation or review reruns. Preserve traceability of plan revisions, user decisions, reviewer evidence, tests and commits. Never invent agent executions, model selections, approvals, test results, commits, PR links or completion status. Use Codex native plan/progress controls when exposed, and preserve the run ledger across compaction/resume. Native Codex permissions remain authoritative; this skill is an orchestration protocol, not a permission grant or hard security boundary.
