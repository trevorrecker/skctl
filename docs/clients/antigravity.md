# Antigravity

## Paths managed by skctl

| Content | Path |
|---|---|
| Skills | `~/.gemini/config/skills/<name>` |
| Skills, in a project | `.agents/skills/<name>`, shared with Codex, OpenCode, and Cursor |
| Skills, Antigravity-only project variant | `.agent/skills/<name>` |
| Instructions, once added as a destination | `~/.gemini/AGENTS.md` |

`~/.gemini/config/skills` is the one user directory the Antigravity App, IDE, and CLI all
read. The CLI also reads `~/.gemini/antigravity-cli/skills` and `~/.gemini/skills`, and the
IDE still reads the legacy `~/.gemini/antigravity/skills`; skctl writes to none of them.
`~/.gemini/skills` is shared with Gemini CLI.

Antigravity has no command directory. Every skill is already a `/skill-name` slash command,
and workflows are deprecated in favor of skills, so `skctl apply` writes no commands for it.

## Skill discovery

Antigravity does not read `~/.agents/skills`. A user-level skill reaches it only through the
`antigravity` surface. In a project it reads `.agents/skills` in the workspace folder and each
parent up to the repository root, so the `agents` surface already covers it there and no
second copy is written. It scans one level deep and never looks in subfolders below the
workspace.

For a same-named skill, a personal folder inside the repository wins, then the workspace,
then `~/.gemini/config/`, then built-ins. In the CLI, `~/.gemini/antigravity-cli/skills` and
`~/.gemini/skills` outrank all of those.

## Instructions

Antigravity loads every global instruction file it finds and combines them:
`~/.gemini/AGENTS.md`, `~/.gemini/GEMINI.md`, and in the App and CLI also
`~/.gemini/config/AGENTS.md` and `~/.gemini/config/GEMINI.md`. None take frontmatter, and all
are always on. Because nothing overrides, skctl manages only `~/.gemini/AGENTS.md` and
`skctl status` reports a `GEMINI.md` beside it, which would put both in front of the model.

```bash
skctl dest add ~/.gemini
```

Detection recognizes `~/.gemini`. If skctl does not track instructions yet, your existing
`~/.gemini/AGENTS.md` becomes the source in `<skills-root>/instructions/AGENTS.md`, and every
other client's file follows from it. A `<!-- host:antigravity -->` block reaches only this
file. Once Antigravity has run on the machine, `skctl status` suggests the command until the
destination exists.

In a workspace, Antigravity reads `AGENTS.md`, `GEMINI.md`, `.agents/AGENTS.md`,
`.agents/GEMINI.md`, and `.agents/rules/*.md` in the workspace folder and each parent up to
the repository root. It ignores `AGENTS.md` files in subfolders below the workspace, unlike
Codex and Claude Code.

Global and `always_on` rules share a 20,000-token budget, and each file is cut at 24 KB.

## Built-in skills

Antigravity ships its skills in `~/.gemini/antigravity/builtin/skills` and
`~/.gemini/antigravity-cli/builtin/skills`. skctl never writes to either, and `skctl import`
leaves a copy of one alone. A copy whose name Antigravity no longer lists is still recognized
by `disable-slash-command`, which only Antigravity's own skills use.

## Frontmatter

Antigravity documents only `name` and `description`. skctl also carries `metadata`, which its
own skills use for an icon:

```text
name  description  metadata
```

Its own skills also use `disable-model-invocation` and `disable-slash-command`. A source
written for Claude Code may set the first for reasons that do not hold here, so neither is
carried over from the source. Set one for this surface alone in an overlay to opt in:

```yaml
antigravity:
  set:
    disable-model-invocation: true
```

## References

- [Antigravity skills](https://antigravity.google/docs/skills)
- [Antigravity rules](https://antigravity.google/docs/rules)
- [Customization discovery](https://antigravity.google/docs/customization-discovery)
- [surfaces and overlays](../surfaces.md)
