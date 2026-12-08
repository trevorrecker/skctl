import {
  cpSync,
  lstatSync,
  mkdirSync,
  readlinkSync,
  rmSync,
  symlinkSync,
} from "node:fs";
import { dirname, relative, resolve, sep } from "node:path";
import type { Action } from "./types.js";

// Finder drops .DS_Store into any directory it shows. It is never part of a skill, so it is
// neither mirrored nor copied, and a stray one in a build is deleted without a report.
export const isOsMetadata = (name: string): boolean => name === ".DS_Store";

export const pathPresent = (path: string): boolean => {
  try {
    lstatSync(path);
    return true;
  } catch {
    return false;
  }
};

export const isSymlink = (path: string): boolean => {
  try {
    return lstatSync(path).isSymbolicLink();
  } catch {
    return false;
  }
};

export const symlinkTarget = (path: string): string | undefined => {
  try {
    return readlinkSync(path);
  } catch {
    return undefined;
  }
};

export const linksInto = (linkPath: string, roots: readonly string[]): boolean => {
  const target = symlinkTarget(linkPath);
  if (target === undefined) return false;
  const resolved = resolve(dirname(linkPath), target);
  return roots.some((root) => resolved === root || resolved.startsWith(root + sep));
};

const relativeLink = (linkPath: string, target: string): string =>
  relative(dirname(linkPath), target);

export const ensureSymlink = (
  linkPath: string,
  target: string,
  dryRun: boolean,
): Action => {
  const desired = relativeLink(linkPath, target);
  if (isSymlink(linkPath)) {
    if (symlinkTarget(linkPath) === desired) {
      return { kind: "ok", detail: linkPath };
    }
    if (!dryRun) {
      rmSync(linkPath);
      symlinkSync(desired, linkPath);
    }
    return { kind: "replaced", detail: linkPath };
  }
  if (pathPresent(linkPath)) {
    return { kind: "conflict", detail: linkPath, note: "exists and is not a symlink" };
  }
  if (!dryRun) {
    mkdirSync(dirname(linkPath), { recursive: true });
    symlinkSync(desired, linkPath);
  }
  return { kind: "created", detail: linkPath };
};

export const removeIfSymlink = (linkPath: string, dryRun: boolean): Action => {
  if (!pathPresent(linkPath)) return { kind: "ok", detail: linkPath };
  if (!isSymlink(linkPath)) {
    return { kind: "conflict", detail: linkPath, note: "is a real path, left untouched" };
  }
  if (!dryRun) rmSync(linkPath);
  return { kind: "removed", detail: linkPath };
};

export const moveDir = (from: string, to: string): void => {
  mkdirSync(dirname(to), { recursive: true });
  cpSync(from, to, { recursive: true });
  rmSync(from, { recursive: true, force: true });
};
