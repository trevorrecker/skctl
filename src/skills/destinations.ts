import { basename, join } from "node:path";
import { existsSync } from "node:fs";
import { surfaceForInstructionFile } from "./paths.js";
import type { InstructionTarget } from "./paths.js";
import type { Surface } from "./types.js";

// A destination is an additional place skctl materializes content: another client home or
// config directory beyond the primary one. It always knows its client type, which decides
// the instruction filename and (later) the skills and command layout. This first cut manages
// instructions only; skills and commands land in a follow-up.
export type DestinationKind = "instructions";

export interface Destination {
  path: string;
  type: Surface;
  kinds: DestinationKind[];
}

// A client reads a distinctly named instruction file. Only Claude uses CLAUDE.md; every other
// client follows the AGENTS convention. Antigravity also reads GEMINI.md beside it, which
// `skctl status` reports rather than writing both and loading the instructions twice.
export const destinationInstructionFile = (destination: Destination): string =>
  join(destination.path, destination.type === "claude" ? "CLAUDE.md" : "AGENTS.md");

// The file name alone cannot tell Antigravity's AGENTS.md from Codex's, so a destination
// carries its type through to the guards its instructions resolve.
export const destinationInstructionTarget = (destination: Destination): InstructionTarget => ({
  path: destinationInstructionFile(destination),
  surface: destination.type,
});

// Detection claims a type outright when it recognizes a config, so `--as` is only ever an
// override. A directory that holds a CLAUDE.md, or is named for Claude, is Claude; an
// AGENTS.md or a codex/opencode/cursor name resolves the same way, and Antigravity's home is
// ~/.gemini. Undetected paths return undefined so the caller can ask for `--as`.
export const detectType = (path: string): Surface | undefined => {
  const name = basename(path).toLowerCase();
  if (existsSync(join(path, "CLAUDE.md")) || name.includes("claude")) return "claude";
  if (name === ".gemini" || name.includes("antigravity")) return "antigravity";
  if (name.includes("codex")) return "agents";
  if (name.includes("opencode")) return "opencode";
  if (name.includes("cursor")) return "cursor";
  if (existsSync(join(path, "AGENTS.md"))) return "agents";
  return undefined;
};

// `--as` takes a client name, not a surface, and Codex writes into the shared agents surface.
export const surfaceForClient = (name: string): Surface | undefined => {
  switch (name) {
    case "claude":
      return "claude";
    case "codex":
    case "agents":
      return "agents";
    case "opencode":
      return "opencode";
    case "cursor":
      return "cursor";
    case "antigravity":
    case "agy":
      return "antigravity";
    default:
      return undefined;
  }
};

// Machine-local instruction targets used to be bare file paths. Each becomes a destination
// whose directory holds the file and whose type is read from the filename, so an upgrade
// keeps materializing the exact same files.
export const destinationFromInstructionTarget = (target: string): Destination => ({
  path: join(target, ".."),
  type: surfaceForInstructionFile(target),
  kinds: ["instructions"],
});
