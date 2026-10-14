---
name: engineering-testing
description: Choose, implement, and review focused engineering tests without test-suite proliferation. Use when planning verification, adding regression tests, reviewing requests for more tests, or deciding between unit, component, integration, and end-to-end checks. Prioritize meaningful behavior, edge cases, customization, and complex or non-obvious logic over test counts or blanket coverage targets. 0 new tests is better than 100 bad tests.
---

# Engineering Testing

## Good tests require judgement

Do not impose test-first/red-green ordering, a formal specification, or a mandatory test-plan phase. Understand the change, implement with appropriate reasoning, and use targeted verification at the point it is useful. A concise task brief supplies context and judgment, not a formal spec or testing ceremony.

## Choose checks for a plausible failure

For every proposed new or retained additional test, name the plausible failure, the externally meaningful behavior it demonstrates, and why existing checks do not already establish it. Inventory relevant scenario tests, type checking, linting, builds, and direct verification before expanding the suite. Plain structural changes may already be adequately checked without a new test.

Prefer a small number of focused public-interface, component, or integration behavior tests for business rules, meaningful edge cases, supported customization, and regressions. Choose the smallest reliable boundary that exposes the failure; do not automatically move every assertion to an expensive end-to-end suite.

Use isolated unit tests for complex or non-obvious logic: CLI argument ordering, passthrough, and precedence; parsing; transformations; state transitions; retries and idempotency. A short implementation can still deserve a focused unit test when its boundary semantics are subtle or high risk. Do not reject a valuable unit merely because it is small, and do not create one merely because a function exists.

## Add evidence, not volume

- Do not require tests per function, fixed added-test quotas, a test per discovered bug, blanket 100% coverage, or test count as a success measure. Use coverage diagnostically to investigate real risks, not as an automatic reason to add assertions. Preserve legitimate existing project requirements; this guidance does not authorize disabling their gates.
- Avoid trivial wrapper/getter tests, constant pins, tests of framework guarantees, fixture self-assertions, mock-call choreography, and source-text presence assertions unless they establish a genuine externally observable contract.
- Reuse or extend an existing scenario test or harness before adding another layer or framework. Use table-driven cases for meaningfully different boundaries, not every possible permutation.
- Avoid duplicating the same claim across unit, component, and end-to-end layers unless each addresses a separate failure mode. Mock unavoidable external boundaries deliberately; assert behavior rather than incidental call sequences unless ordering itself is the contract.
- Do not introduce a mandatory new harness for a small change. If a durable test is disproportionate, explain the missing evidence and perform the closest practical direct verification. Do not equate an absent new test with an unverified change, or a passing unit with a verified system.

## Regressions and real paths

Do not automatically promote a discovered bug into a new regression test. A regression test is primarily justified when the affected component or behavior existed in a prior full release and remains in use. First establish that release/use history and the meaningful, enduring, reachable path the test would protect. A bug in a pre-production new feature does not itself justify a regression test; add a focused behavior test only when it provides useful coverage of such a path beyond existing checks. Neither bugs found nor bugs fixed is a new-test quota. Demonstrating failure on the old behavior and success on the fix can be useful, but is not required ordering or a mandatory red-green gate. Implement the fix before the test when that is the sensible sequence; reproduce against an old revision afterward only when safe and worthwhile. Report what was actually demonstrated and any material evidence gap without treating absence of fail-before as an automatic blocker. Exercise the relevant real UI, CLI, or service path too; isolated units alone do not establish integration correctness. Use the existing harness and data boundaries whenever they can expose the bug.

Run relevant existing checks and report their actual results. After changes or rebases, rerun affected verification against the current head. Do not claim unavailable, skipped, or failed checks passed.

Actively identify obsolete tests for fully removed features, unreachable business logic, and checks that merely validate a feature's removal. Seek to remove them within authorized maintenance scope rather than preserving dead coverage or inventing new removal tests. Confirm the feature/path is truly gone: retain tests protecting supported current behavior, compatibility contracts, and security boundaries. Consolidate or remove only with evidence that no meaningful supported behavior is lost. Do not delete tests en masse, weaken legitimate coverage, or substitute superficial assertions to make the suite green; this guidance alone does not authorize a broad suite rewrite or deletion.

## Review requests critically

For a reviewer or Qodo request to “add tests,” identify the concrete missing behavior/risk and why current checks are insufficient. If the request only asks for more coverage, a test for each function or discovered bug, an obsolete/removal-only check, or an implementation-detail assertion, respond with evidence and propose a behavior-focused alternative or explain why no new test is warranted. A reviewer is not automatic authority to expand scope or impose a new testing policy. Resolve genuine uncovered risks; do not dismiss valid findings just because they require tests.

Report the behavior demonstrated, checks run, regression evidence, residual risks, and limitations. Do not substitute a boast about test counts or coverage percentages for evidence.

## Examples of choosing the boundary

- Thin wrapper forwarding an unchanged value to a framework API: inspect the contract and existing type/build/integration checks; do not invent isolated assertions unless a new behavior or plausible regression remains uncovered.
- CLI options whose ordering changes passthrough or precedence: retain focused unit cases for the non-obvious parsing/ordering semantics, plus a representative real CLI invocation.
- UI undo restoring edited state: if the supported undo behavior shipped in a prior full release and remains in use, consider extending an existing scenario for the user action and restored visible state. If it is a pre-production feature, add a test only for meaningful enduring reachable behavior with useful missing coverage, not just because a bug was found. Avoid duplicate source-text or mock choreography assertions.
- Fully removed feature: identify obsolete scenarios and remove them within authorized scope after checking for still-supported compatibility/security behavior; do not create a test that only proves removed code or UI is absent.

Read [research and rationale](references/research-and-rationale.md) when distinguishing Trevor's testing preference, this synthesis, and source projects' actual policies. These sources are examples, not permission to import their broader workflows or authority.
