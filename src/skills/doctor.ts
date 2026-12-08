import { existsSync, lstatSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { builtinOwner } from "./builtins.js";
import { isSymlink, pathPresent, symlinkTarget } from "./fsx.js";
import { compileInstruction, hashInstruction } from "./instructions.js";
import { loadManifest } from "./manifest.js";
import { loadOverlays } from "./overlays.js";
import { resolveRemoteSkills, selectorName } from "./remotes.js";
import { lockedSkillNames } from "./skill-lock.js";
import { GeneratedIgnoreEntries, listCommandNames, listSkillNames } from "./sync.js";
import { surfaceForInstructionFile } from "./paths.js";
import { antigravityInstalled } from "../providers/antigravity.js";
import { AllSurfaces } from "./types.js";
import type { Surface } from "./types.js";
import type { SkillPaths } from "./paths.js";

export interface DoctorEntry {
  label: string;
  detail: string;
  hint?: string;
}

export interface DoctorReport {
  sourceSkillCount: number;
  sourceCommandCount: number;
  issues: DoctorEntry[];
  notes: DoctorEntry[];
}

const hasRealSkillFile = (dir: string): boolean => {
  const skillFile = join(dir, "SKILL.md");
  return existsSync(skillFile) && !isSymlink(skillFile);
};

// Apply only writes the opencode and cursor surfaces when a skill needs a directory that
// only that client reads, so anything else living there belongs to someone else and is worth
// a note rather than a complaint.
const scanSurfaceLinks = (
  paths: SkillPaths,
  surface: Surface,
  report: DoctorReport,
): void => {
  const dir = paths.surfaceDirs[surface];
  if (dir === paths.sourceSkills || !existsSync(dir)) return;
  const vendored = lockedSkillNames(paths.skillLockPath);
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isSymbolicLink()) {
      if (!existsSync(path)) {
        report.issues.push({ label: "broken link", detail: path });
        continue;
      }
      const target = symlinkTarget(path) ?? "";
      const resolved = resolve(dirname(path), target);
      // The skills installer that writes the lock mirrors each skill into other clients with a
      // link to its own copy. That skill is reported once, as externally managed.
      if (vendored.has(entry.name) && resolved === join(paths.surfaceDirs.agents, entry.name)) {
        continue;
      }
      const expected = join(paths.buildDir, surface, entry.name);
      const managed = resolved === paths.buildDir || resolved.startsWith(paths.buildDir + sep);
      if (resolved !== expected && (managed || surface === "claude")) {
        report.issues.push({
          label: "drift",
          detail: path,
          hint: `expected -> ${relative(dirname(path), expected)}`,
        });
      } else if (!managed) {
        report.notes.push({ label: "unmanaged", detail: path, hint: `${surface} surface` });
      }
    } else if (entry.isDirectory()) {
      if (surface === "claude") {
        report.issues.push({
          label: "drift",
          detail: path,
          hint: "real directory, expected a link into .build/",
        });
      } else {
        report.notes.push({ label: "unmanaged", detail: path, hint: `${surface} surface` });
      }
    }
  }
};

const scanAgentsSkills = (paths: SkillPaths, report: DoctorReport): void => {
  const agentsSkills = paths.surfaceDirs.agents;
  if (!existsSync(agentsSkills)) return;
  const vendored = lockedSkillNames(paths.skillLockPath);
  const { ejected } = loadManifest(paths.manifestPath);
  for (const entry of readdirSync(agentsSkills, { withFileTypes: true })) {
    const path = join(agentsSkills, entry.name);
    if (entry.isSymbolicLink()) {
      if (!existsSync(path)) {
        report.issues.push({ label: "broken link", detail: path });
        continue;
      }
      const target = symlinkTarget(path) ?? "";
      const resolved = resolve(dirname(path), target);
      const managed = resolved === paths.buildDir || resolved.startsWith(paths.buildDir + sep);
      const expected = join(paths.buildDir, "agents", entry.name);
      if (managed && resolved !== expected) {
        report.issues.push({
          label: "drift",
          detail: path,
          hint: `expected -> ${relative(dirname(path), expected)}`,
        });
      } else if (!managed) {
        report.notes.push({ label: "legacy link", detail: entry.name, hint: `-> ${target}` });
      }
    } else if (entry.isDirectory() && vendored.has(entry.name)) {
      report.notes.push({
        label: "externally managed",
        detail: entry.name,
        hint: "skill-lock",
      });
    } else if (entry.isDirectory() && ejected.includes(entry.name)) {
      report.notes.push({
        label: "ejected",
        detail: entry.name,
        hint: "`skctl import --adopt` manages it again",
      });
    } else if (entry.isDirectory() && hasRealSkillFile(path)) {
      const owner = builtinOwner(paths, entry.name, path);
      report.notes.push(
        owner === undefined
          ? { label: "untracked", detail: entry.name, hint: "run `skctl import`" }
          : { label: "host built-in copy", detail: entry.name, hint: owner.reason },
      );
    } else if (
      entry.isDirectory() &&
      existsSync(join(path, "SKILL.md")) &&
      lstatSync(join(path, "SKILL.md")).isSymbolicLink()
    ) {
      report.notes.push({
        label: "vendored",
        detail: entry.name,
        hint: "SKILL.md links outside the source repo",
      });
    }
  }
};

const scanOrphans = (paths: SkillPaths, report: DoctorReport): void => {
  const manifest = loadManifest(paths.manifestPath);
  const remotes = resolveRemoteSkills(paths, manifest);
  for (const problem of remotes.problems) {
    report.issues.push({ label: "remote", detail: problem.detail, hint: problem.note });
  }
  const skills = new Set([
    ...listSkillNames(paths.sourceSkills),
    ...remotes.skills.map((skill) => skill.name),
    // A remote selection may be path-qualified, so compare on the name a client would see.
    ...Object.values(manifest.remotes).flatMap((remote) => remote.skills.map(selectorName)),
  ]);
  const commands = new Set(listCommandNames(paths.sourceCommands));
  for (const name of Object.keys(manifest.skills)) {
    if (!skills.has(name)) report.issues.push({ label: "orphan skill entry", detail: name });
  }
  for (const name of Object.keys(manifest.commands)) {
    if (!commands.has(name)) {
      report.issues.push({ label: "orphan command entry", detail: name });
    }
  }
  for (const [alias, remote] of Object.entries(manifest.remotes)) {
    if (remote.skills.length === 0) {
      report.notes.push({
        label: "nothing selected",
        detail: alias,
        hint: "run `skctl browse` or `skctl remote remove`",
      });
    }
  }
  const { overlays, problems } = loadOverlays(paths);
  for (const problem of problems) {
    report.issues.push({ label: "overlay", detail: problem.detail, hint: problem.note });
  }
  for (const [name, overlay] of overlays) {
    if (!skills.has(name)) {
      report.issues.push({ label: "orphan overlay", detail: overlay.path, hint: `no skill '${name}'` });
    }
  }
};

const scanEjected = (paths: SkillPaths, report: DoctorReport): void => {
  const { ejected, skills } = loadManifest(paths.manifestPath);
  for (const name of listSkillNames(paths.sourceSkills)) {
    if (skills[name]?.adopted === true) continue;
    if (ejected.includes(name)) {
      report.issues.push({
        label: "ejected skill in source",
        detail: name,
        hint: `drop it from \`ejected\` to keep it, or run \`skctl eject ${name}\``,
      });
      continue;
    }
    const owner = builtinOwner(paths, name, join(paths.sourceSkills, name));
    if (owner !== undefined) {
      report.issues.push({
        label: "shadows host built-in",
        detail: name,
        hint: `${owner.reason}; run \`skctl eject ${name}\` or \`skctl eject --builtins\``,
      });
    }
  }
};

const scanGeneratedIgnores = (paths: SkillPaths, report: DoctorReport): void => {
  const ignored = new Set(
    existsSync(paths.gitignorePath)
      ? readFileSync(paths.gitignorePath, "utf-8")
          .split(/\r?\n/)
          .map((line) => line.trim())
      : [],
  );
  const missing = GeneratedIgnoreEntries.filter((entry) => !ignored.has(entry));
  if (missing.length > 0) {
    report.issues.push({
      label: "generated state not ignored",
      detail: paths.gitignorePath,
      hint: `run \`skctl apply\` to add ${missing.join(", ")}`,
    });
  }
};

const scanInstructions = (
  paths: SkillPaths,
  hashes: Record<string, string>,
  report: DoctorReport,
): void => {
  if (
    paths.instructionImports.length === 0 &&
    paths.instructionLinks.length === 0
  ) {
    return;
  }
  const importPaths = paths.instructionImports.filter(pathPresent);
  if (!existsSync(paths.instructionsSource)) {
    if (importPaths.length > 0) {
      report.notes.push({
        label: "untracked instructions",
        detail: paths.instructionsSource,
        hint: "run `skctl import instructions`",
      });
    }
    return;
  }
  const source = readFileSync(paths.instructionsSource, "utf-8");
  for (const path of importPaths) {
    if (!existsSync(path) || lstatSync(path).isDirectory()) {
      report.issues.push({ label: "unreadable home instructions", detail: path });
    } else if (
      readFileSync(path, "utf-8") === compileInstruction(source, surfaceForInstructionFile(path))
    ) {
      report.issues.push({
        label: "duplicate home instructions",
        detail: path,
        hint: "run `skctl import instructions`",
      });
    } else {
      report.issues.push({ label: "conflicting home instructions", detail: path });
    }
  }
  for (const target of paths.instructionLinks) {
    if (!existsSync(target.path)) {
      report.issues.push({ label: "missing instruction", detail: target.path });
      continue;
    }
    const current = readFileSync(target.path, "utf-8");
    if (current === compileInstruction(source, target.surface)) continue;
    if (hashes[target.path] !== undefined && hashInstruction(current) === hashes[target.path]) {
      report.issues.push({
        label: "instruction drift",
        detail: target.path,
        hint: "run `skctl apply`",
      });
    } else {
      report.issues.push({ label: "hand-edited instruction", detail: target.path });
    }
  }
};

// Antigravity loads every global instruction file it finds rather than picking one, so a
// GEMINI.md beside the managed AGENTS.md puts both in front of the model.
const scanAntigravity = (paths: SkillPaths, report: DoctorReport): void => {
  const { geminiDir } = paths;
  if (geminiDir === undefined || !antigravityInstalled(geminiDir)) return;
  const managed = paths.instructionLinks.some((target) => target.surface === "antigravity");
  const gemini = join(geminiDir, "GEMINI.md");
  if (managed && pathPresent(gemini)) {
    report.issues.push({
      label: "duplicate antigravity instructions",
      detail: gemini,
      hint: "Antigravity also loads the managed AGENTS.md; fold it into the source and remove it",
    });
  }
  if (!managed) {
    report.notes.push({
      label: "antigravity instructions unmanaged",
      detail: geminiDir,
      hint: `run \`skctl dest add ${geminiDir}\``,
    });
  }
  const manifest = loadManifest(paths.manifestPath);
  const served =
    manifest.defaultHosts.includes("antigravity") ||
    Object.values(manifest.skills).some((entry) => entry.hosts?.includes("antigravity"));
  if (!served) {
    report.notes.push({
      label: "antigravity not a default host",
      detail: paths.manifestPath,
      hint: "add antigravity to defaultHosts to install skills for it",
    });
  }
};

export const doctor = (
  paths: SkillPaths,
  instructionHashes: Record<string, string> = {},
): DoctorReport => {
  const report: DoctorReport = {
    sourceSkillCount: listSkillNames(paths.sourceSkills).length,
    sourceCommandCount: listCommandNames(paths.sourceCommands).length,
    issues: [],
    notes: [],
  };
  if (!existsSync(paths.sourceRepo)) {
    report.issues.push({ label: "source repo missing", detail: paths.sourceRepo });
    return report;
  }
  for (const surface of AllSurfaces) {
    if (surface !== "agents" || paths.scope !== "global") scanSurfaceLinks(paths, surface, report);
  }
  if (paths.scope === "global") {
    scanAgentsSkills(paths, report);
    scanEjected(paths, report);
    scanAntigravity(paths, report);
  }
  scanInstructions(paths, instructionHashes, report);
  scanOrphans(paths, report);
  scanGeneratedIgnores(paths, report);
  return report;
};
