---
"@trevorrecker/skctl": patch
---

fix(status): stop reporting skills installer mirror links as drift

A link in a client directory that points at a skill-lock-managed copy in `~/.agents/skills` is the installer's own mirror, already reported once as externally managed.
