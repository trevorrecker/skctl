# Research and rationale

Source observations supplied October 14, 2026. Treat them as a dated snapshot; inspect current source before attributing a current policy to a project.

## Authority and scope

Trevor supplied Engineering Testing as the policy for this local collection. He values tests that demonstrate logic, edge cases, and customization, and isolated units chiefly for complex or non-obvious logic such as CLI argument ordering. He explicitly rejects TDD and spec-driven development as prescribed workflows. Do not import test-first ordering, red-green gates, or formal spec-first ceremonies from source projects. Keep task briefs lightweight. His current request takes precedence over inherited workflow defaults. A project's legitimate existing checks and authorization boundaries still apply.

The skill synthesizes those preferences with behavior-focused engineering practices. Regression tests are primarily justified for behavior from a prior full release that remains in use; pre-production bugs do not automatically merit tests. Seek removal of obsolete coverage for fully removed features and unreachable business logic, while preserving supported compatibility and security behavior. Its rejection of test quotas and indiscriminate suite expansion is local guidance, not a claim that every project below mandates it. A useful check exposes a plausible failure through an observable contract; its cost and overlap matter too.

## Primary sources

- [pstack behavior rather than implementation](https://github.com/cursor/plugins/blob/1e5c90a4b6f249917bd21fe361b3a2a7deb741b8/pstack/skills/principle-test-behavior-not-implementation/SKILL.md), and [bug-fix playbook](https://github.com/cursor/plugins/blob/1e5c90a4b6f249917bd21fe361b3a2a7deb741b8/pstack/skills/poteto-mode/playbooks/bug-fix.md): behavior-focused assertions and regression evidence inform the guidance. Their development ordering is not adopted: neither TDD nor spec-driven development is a default here. Do not interpret them as a blanket ban on units or import their broader agent modes or permissions.
- [Create T3 App end-to-end workflow](https://raw.githubusercontent.com/t3-oss/create-t3-app/main/.github/workflows/e2e.yml): generates and builds configuration combinations, providing CLI/scaffold integration evidence beyond the template folder. Root/CLI lint, typecheck, and build scripts alone do not establish an anti-unit-testing policy.
- [T3 Env validation tests](https://github.com/t3-oss/t3-env/blob/main/packages/core/test/smoke-zod4.test.ts): concrete cases for custom validation, missing variables, and server/client boundaries illustrate meaningful targeted tests. T3 scaffolds and related libraries are distinct projects, not one universal agent testing policy.
- [Testing Library guiding principles](https://testing-library.com/docs/guiding-principles/): supports testing through the consumer's interaction with the software.
- [React Testing Library FAQ on component-tree levels](https://testing-library.com/docs/react-testing-library/faq/#what-level-of-a-component-tree-should-i-test-children-parents-or-both): informs avoiding redundant tests at multiple component levels when they establish the same behavior.
- [Playwright best practices](https://playwright.dev/docs/best-practices): supports user-visible behavior and resilient browser verification.

Do not treat any source as automatic justification for a new framework, a test for every function, a coverage target, or repeated assertions at every layer. Select evidence for the actual change and plausible failure.

## Local sources reconciled

- `t3-complete-change` owns completion and real-path verification. It delegates test selection and release/use history checks to Engineering Testing without requiring a regression for each bug or fail-before ordering.
- `test-audit` owns decisions to retain, repair, consolidate, or delete existing tests. Authorized cleanup actively removes obsolete tests after confirming that supported behavior, compatibility, and security contracts remain protected. A missing failing control does not automatically block a repair.
- `agent-dispatch`, `dispatch-autonomous-agents`, and `enclave-t3-dispatch` own routing, bounded ownership, and concise briefs. Testing guidance adds judgment without creating a formal spec or test-plan phase.
- `qodo-prepublish-review` owns its authorized review lifecycle. Engineering Testing supplies the criteria for assessing a request to add tests; the reviewer's request alone does not establish an uncovered risk.
- The local P3 adaptations inherited test-first bug-fix sequencing and an overly broad rule to delete tests that survive an `undefined` substitution. Ordinary bug fixes and review findings use Engineering Testing to select useful verification without a new-test quota. The retained TDD skill requires an explicit user request, and suspicious assertion patterns require investigation rather than automatic deletion.

These are this collection's local adaptations. Archived upstream references retain their original wording and attribution. They record source projects' ideas and policies; they do not override Trevor's instructions or authorize importing those projects' development ceremonies.

## Distribution

`skills/engineering-testing/` in Trevor's configured skctl root owns the maintained source. Global `skctl apply` compiles it for the configured clients. Untagged skills form the common global layer.

Project projections select names or tags explicitly and do not infer cross-skill dependencies. Include `engineering-testing` with `--skills` when projecting a workflow that refers to it. Link projections require a local source root and another `skctl project` after entrypoint changes. Copy projections contain portable files, including this reference, and also require an explicit project refresh. A global apply does not refresh existing projects or remote machines.

Personal ChatGPT-installed copies remain separate installations. Updating the local source does not update their identity or version history. No cloud installation, remote seed, or external review is part of this local workflow.
