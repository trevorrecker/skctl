---
"@trevorrecker/skctl": patch
---

fix(skills): ignore finder .DS_Store files in skill sources and builds

`sync` no longer mirrors or copies `.DS_Store` into builds or client installs, removes stray
copies from the build without reporting them as stale, and adds `.DS_Store` to the generated
`.gitignore` entries.
