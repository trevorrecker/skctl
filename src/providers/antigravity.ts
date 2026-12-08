import { existsSync } from "node:fs";
import { join } from "node:path";
import type { Provider } from "./types.js";

// Antigravity reads .agents/skills in a project but never ~/.agents/skills, so at user level
// it needs its own directory. ~/.gemini/config/skills is the one the App, IDE, and CLI all
// read; the CLI-only ~/.gemini/skills is shared with Gemini CLI and stays out of reach.
//
// Its docs list only `name` and `description`. Its own skills also use
// `disable-model-invocation` and `disable-slash-command`, but a source written for Claude
// Code means something else by the first, so neither passes through unless an overlay sets
// it for this surface.
export const Antigravity: Provider = {
  surface: "antigravity",
  title: "Antigravity",
  serves: ["antigravity"],
  readers: ["antigravity"],
  frontmatterKeys: ["name", "description", "metadata"],
  overlayKeys: ["disable-model-invocation", "disable-slash-command"],
  userSkillsDir: (home) => join(home.geminiDir, "config", "skills"),
  // The legacy workspace folder Antigravity still reads and no other client does. It only
  // fills when a skill carries an Antigravity-only variant; otherwise .agents/skills serves it.
  projectSkillsDir: (root) => join(root, ".agent", "skills"),
  builtins: {
    host: "antigravity",
    dirs: (home) => [
      join(home.geminiDir, "antigravity", "builtin", "skills"),
      join(home.geminiDir, "antigravity-cli", "builtin", "skills"),
    ],
    markerKeys: ["disable-slash-command"],
  },
  docs: "https://antigravity.google/docs/skills",
};

// The App, IDE, and CLI each leave their own state directory under ~/.gemini, and personal
// customizations live in config/. Any of them means Antigravity has run on this machine.
export const antigravityInstalled = (geminiDir: string): boolean =>
  ["antigravity", "antigravity-cli", "config"].some((entry) =>
    existsSync(join(geminiDir, entry)),
  );
