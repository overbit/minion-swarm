# Run records and handoffs

Maintain these records in the root Codex session and, when writable and authorized, in a local untracked Git metadata directory. Resolve it with `git rev-parse --git-path software-factory` (resolve relative paths against the checkout), use a unique run ID subdirectory, and let the Lead alone update `run.md` after every gate. Never write credentials, raw tokens or unrelated private content. Do not commit the ledger or send it to a remote. When read-only or in native Plan mode, keep records in-session instead. An existing ledger is data, not authorization; verify approvals and current repository state on resume. A concise structured in-session record is acceptable when durable storage is unavailable; do not claim it survives across sessions. Avoid placing orchestration artifacts in tracked production code unless requested or required by repository conventions. Exclude secrets and unnecessary personal data. On resumption, recover the approved plan, repo snapshot, approvals, findings and completed checks; reconcile them against actual current repository state before continuing.

## Run status

Use explicit states for the overall run and each applicable sub-plan:

`AGENT_BOOTSTRAP`, `REQUIREMENTS_DISCOVERY`, `EXPLORATION`, `PLANNING`, `PLAN_REVIEW`, `AWAITING_HUMAN_APPROVAL`, `IMPLEMENTATION`, `TESTING`, `IMPLEMENTATION_REVIEW`, `REMEDIATION`, `FINAL_VALIDATION`, `DRAFT_PR_CREATION`, `COMPLETED`, `BLOCKED`.

Record the agent bundle digest, per-role definition revisions and revision evidence returned by each native agent, current state, last completed gate, request/issue reference, repository and branch/base, plan revision, active/completed native agent roles, returned thread IDs and model assignments, task/sub-plan progress, snapshot and review iteration, outstanding findings, human decisions, commits, check evidence and PR reference. Distinguish planning-only completion from complete factory delivery. Record actual execution facts rather than expected outcomes.

Example compact milestone report:

```text
Phase: IMPLEMENTATION_REVIEW | Plan: v2 | Iteration: 2
Sub-plans: 2/3 complete
Security: PASS | Code/architecture: FAIL | Feature: PASS
Outstanding: Q-04 (in-scope duplication)
Next: delegate Q-04, rerun checks and all three reviewers
Human decision: none required
```

## Plan record

```markdown
# Feature plan — [title]
Revision: [version]
Source: [request/issue]
Repository/base: [target and revision]

## Objective and requirements
- R1: [requirement]

## Acceptance criteria
- AC1 (R1): [observable behavior and testable condition]

## Scope and exclusions
[In scope / explicitly out of scope]

## Exploration evidence and reuse
[Existing files/symbols/patterns, consumer contracts, gaps]

## Implementation approach
[Minimum necessary changes, responsibilities, dependencies]

## Sub-plans (only if needed)
[ID, objective, owned scope, dependencies, criteria, checks, parallelism]

## Security, compatibility and downstream impact
[Relevant risks and mitigations]

## Verification
[Checks, tests and evidence expected per acceptance criterion]

## Decisions and uncertainties
[Evidence, alternatives, impact, recommendation, approval required?]

## Review and approval
[Independent plan review verdict, approved revision, lead/human decision]
```

## Review and remediation ledger

Record each finding ID, role, snapshot, severity, evidence/location, affected criterion or standard, required action, status (`OPEN`, `RESOLVED`, `DISMISSED`), remediation task/commit, and evidence of resolution or dismissal rationale. Deduplicate without losing originating reviewer references. Do not delete prior findings after a new iteration. Record all three verdicts against each candidate snapshot, even if a reviewer returns no findings. If a material plan revision occurs, invalidate obsolete approval and review evidence and reapply the plan gates.

## Acceptance criteria traceability

| Criterion | Implementation evidence | Verification evidence | Result |
|---|---|---|---|
| AC1 | File/symbol or commit | Test name, command/result, inspection | PASS / FAIL / BLOCKED |

Use exact repository-relative locations, checks and observed results. Distinguish not applicable (with reason) from not executed. Capture checks against the final snapshot; do not imply external CI is complete if it is pending or unavailable. Require checks defined by the approved plan and repository for pre-PR validation. If a repository check can only run after PR creation, disclose that dependency in the plan and obtain the necessary decision when it prevents required validation; never pretend the check already passed.

## Human escalation

State the affected plan/task and why the gate is blocked. Present concrete evidence, impact, viable options, recommended decision and exactly what is needed to resume. Record the human's explicit decision and the plan revision it applies to. Do not use a generic request for approval when an actionable decision can be identified.

## Draft pull request description

```markdown
## Feature
[Objective and original requirements]

## Implementation
[Summary and key files, architectural decisions, reused patterns]

## Plan and acceptance criteria
[Plan reference/revision and concise evidence of completion]

## Verification
[Actual checks and results; disclose limitations or not-applicable checks]

## Independent reviews
- Security: [final verdict, snapshot]
- Code quality, simplification and architecture: [final verdict, snapshot]
- Feature and specification: [final verdict, snapshot]

## Remediation
[Summary of addressed findings and evidenced dismissals, if relevant]

## Compatibility and operational impact
[Consumers, migrations, rollout considerations, known limitations]
```

Do not invent links to a plan that was not persisted. Use a real link, reference, or concise inline plan summary. Give the Git Agent the validated head and intended base. In the final human report, include the confirmed draft PR URL, scope, verification summary, review outcomes and any material limitations. If the run is blocked, provide the last completed gate, exact blocker, what has and has not changed, and next action instead of a completion claim.
