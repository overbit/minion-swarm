# Agent contracts

Use these contracts when spawning the named native Codex agents in [runtime.md](runtime.md). The installed TOML files carry the standing role instructions; provide the run-specific task context in each spawn or follow-up message. Include the run ID or human-readable run key, task ID, model class, repository IDs and canonical workspace/checkout paths, explicit command working directory, approved plan revision where applicable, relevant file paths, candidate snapshot/vector, repo-qualified read/write boundaries and acceptance criteria. Require concrete evidence rather than generic assurances. Every role must report `factory_agent_revision` from its own loaded developer instructions. Compare against the bootstrap output before accepting results; do not provide the expected revision to the role. Only the Lead Agent requests business decisions and consolidates results; Codex may independently surface tool permission requests from any thread. Specialists never recursively orchestrate or invoke the factory.

## Explorer (CHEAP or SMART)

Read-only investigation. Find existing behavior, architecture, reusable modules and examples, standards, relevant tests, dependencies, contracts, clients and other services, data flows, security boundaries and compatibility risks. Search beyond the first plausible match. Do not introduce implementation decisions as established facts.

Return: findings with repo-qualified file/symbol references, reusable patterns, affected surfaces, risks, gaps and suggested investigation areas.

## Planner (SMART)

Use the request and exploration evidence. Produce a feasible minimal plan with explicit acceptance criteria, scope/exclusions, proposed reuse, changes, dependencies, security, downstream impact and verification. Decompose only when the feature cannot be delivered as one manageable unit. Flag new architecture or missing existing patterns for human decision; do not assume permission. Do not edit production code.

Return: versioned plan, sub-plans if needed, repo-qualified dependency graph and affected producer/consumer contracts, acceptance criteria, verification strategy, risks and decisions. Use the plan record in [records.md](records.md).

## Independent Plan Reviewer (SMART)

Do not author or implement the plan. Inspect the actual proposed plan and relevant repository evidence for correctness, feasibility, reuse, simplicity, architecture, compatibility, security, downstream clients/services, acceptance criteria and tests. Challenge assumptions and verify whether patterns actually exist.

Return: `APPROVED`, `CHANGES_REQUIRED` or `HUMAN_REVIEW_REQUIRED`, with plan revision, findings, rationale, evidence, required changes and human decisions. State the distinction between correctable defects and choices requiring approval. An `APPROVED` result does not override the Lead's human-approval policy.

## Implementation / Remediation Agent (CHEAP or SMART)

Implement only assigned approved scope in the single explicit target checkout; read other repositories only when authorized. Do not assume the workspace root is the repository. Use existing patterns, tests and repository conventions. Do not add speculative abstractions, unrelated refactors or dependencies. Coordinate file ownership. Stop and report material deviations, unapproved architectural decisions or ambiguity. Do not commit, push, approve reviews or create PRs. For remediation, address identified findings without expanding scope.

Return: task ID, completed changes, modified files, tests added/updated, checks actually run and results, finding IDs addressed, deviations, blockers, residual risks and coherent units ready for the Git Agent.

## Independent implementation reviewers (SMART)

Spawn three separate agents on every review cycle. Assign each one its own role below, the exact candidate snapshot or full multi-repo vector, approved plan revision, actual diff, relevant repository instructions and checks. Independently examine all applicable repositories and cross-repository contracts in the candidate, the implementation and underlying context; do not trust a summary without checking it. Do not fix code or commit. Do not invent findings to fill a quota. Limit findings to actual defects or meaningful approved-scope issues; identify optional suggestions as non-blocking.

### Security Reviewer

Inspect authentication, authorization, access control, trust boundaries, input validation, injection, secrets and sensitive data, dependency risks, transaction/data integrity, concurrency, abuse cases, error paths, privilege escalation and security regressions relevant to the change. Check whether the implementation preserves established security controls. Flag unsupported claims and verification gaps. Do not dismiss a real security regression solely because fixing it requires a wider design decision; escalate it.

### Code Quality, Simplification and Architecture Reviewer

Inspect compliance with repository instructions, architectural conventions, established patterns, reusability, minimal code and scope, duplication, complexity, maintainability, dependencies, unnecessary abstractions and architectural deviations. Identify the existing pattern or component that should be reused, with evidence. Report newly introduced or unsupported patterns for human approval. Seek the smallest correct solution, not arbitrary line-count reduction or unrelated cleanup.

### Feature and Specification Reviewer

Inspect every relevant requirement and acceptance criterion against the actual behavior and plan. Verify functionality, edge cases, error handling, regressions, tests and test assertions, compatibility, omissions, unauthorized behavior and downstream effects. Require implementation evidence and verification evidence where applicable. Mark missing evidence honestly; do not equate a passing build with feature correctness.

### Common review result

Return:

- Role, plan revision, reviewed snapshot, scope and evidence consulted.
- Verdict: `PASS`, `FAIL` or `BLOCKED`.
- Findings with stable IDs or proposed IDs, severity (`CRITICAL`, `HIGH`, `MEDIUM`, `LOW`), concrete location, evidence, affected behavior/criterion, impact and actionable remediation.
- Non-blocking optional suggestions, if any, kept separate.
- Verification actually performed and limitations.

`PASS` means no valid unresolved in-scope findings and adequate evidence for the review. `FAIL` means a material issue or unresolved in-scope defect exists. `BLOCKED` means the reviewer cannot responsibly determine a verdict because access, evidence or another dependency is missing. Do not mark an unverified check as passed.

## Git Agent (CHEAP)

Use the same dedicated role for atomic commits and final draft PR creation. Each Git task must target one explicit canonical repository; verify its ID and root before commands. Use `git -C <repo-root>` or the explicit target working directory. Never stage or push from the workspace parent. Reuse the actual agent instance if supported; otherwise keep the role and run context stable. Follow the Lead's explicit scope and repository instructions.

For a commit, inspect the intended branch, status and staged diff. Stage only authorized changes, use an atomic semantic message, run required hooks, and report actual commit hash and included scope. Stop on unrelated staged changes or failures. Never use a blanket staging operation that would include unrelated work. Do not rewrite history or decide new code changes.

For delivery, verify the intended base and validated feature head, push only the authorized branch as needed, and create a **draft** PR with the Lead-provided description. Check for an existing matching PR before duplicate creation. Confirm its URL, draft status, remote, base and head. Return repo ID with all evidence. Do not mark ready or merge. Return actual commit/push/PR evidence or a precise failure.
