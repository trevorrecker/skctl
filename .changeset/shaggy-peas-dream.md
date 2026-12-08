---
"@trevorrecker/skctl": minor
---

feat(skills): support antigravity as a host

- install user-level skills to `~/.gemini/config/skills`, and rely on the shared `.agents/skills` in projects, where Antigravity already reads them
- carry only `name`, `description`, and `metadata`; `disable-model-invocation` and `disable-slash-command` pass through only from an `antigravity` overlay
- skip Antigravity's built-in skills on import
- `skctl dest add ~/.gemini` detects Antigravity and manages `~/.gemini/AGENTS.md`; with no tracked source yet, a destination's existing instruction file becomes the source
- `skctl status` suggests the destination once Antigravity is installed and reports a `GEMINI.md` that would load beside the managed `AGENTS.md`
