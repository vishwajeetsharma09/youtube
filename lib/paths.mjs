// Strict project-root path containment and Windows symlink/junction validator.
import { existsSync, lstatSync, realpathSync } from "node:fs";
import { dirname, isAbsolute, join, parse, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const rawRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const ROOT = existsSync(rawRoot) ? realpathSync(rawRoot) : rawRoot;

export const DATA_DIR = join(ROOT, "data");
export const OUTPUTS_DIR = join(ROOT, "outputs");
export const LOGS_DIR = join(ROOT, "logs");
export const TEMP_DIR = join(ROOT, "temp");
export const CACHE_DIR = join(ROOT, ".cache");
export const REPORTS_DIR = join(ROOT, "reports");
export const DOCS_DIR = join(ROOT, "docs");
export const TESTS_DIR = join(ROOT, "tests");
export const PROMPTS_DIR = join(ROOT, "prompts");
export const AGENTS_DIR = join(ROOT, ".agents");
export const TECH_SHORTS_DIR = join(ROOT, "tech-shorts");

const PROTECTED_TOP_LEVEL = new Set([
  ".git",
  ".agents",
  "lib",
  "prompts",
  "assets",
  "agent.mjs",
  "agents.mjs",
  "config.json",
  "package.json",
  "package-lock.json",
]);

function normalizeCompare(p) {
  return process.platform === "win32" ? p.toLowerCase() : p;
}

/**
 * Return true when childPath is strictly equal to or inside baseDir (lexical check).
 */
export function isLexicallyInside(baseDir, childPath) {
  const rel = relative(normalizeCompare(baseDir), normalizeCompare(childPath));
  if (rel === "") return true;
  if (rel.startsWith("..") || isAbsolute(rel)) return false;
  if (process.platform === "win32" && rel.includes(":")) return false;
  return true;
}

/**
 * Check for Windows drive-relative paths (e.g. "C:foo"), UNC paths, null bytes, or URL schemes.
 */
function assertNoDangerousSyntax(targetPath) {
  if (typeof targetPath !== "string" || !targetPath.trim()) {
    throw new Error("Path containment rejected empty or non-string path.");
  }
  if (targetPath.includes("\0")) {
    throw new Error("Path containment rejected null byte in path.");
  }
  if (/^(?:file|https?|ftp):/i.test(targetPath)) {
    throw new Error(`Path containment rejected URI scheme: ${targetPath}`);
  }
  if (/^(?:\\\\|\/\/)/.test(targetPath)) {
    throw new Error(`Path containment rejected UNC/network path: ${targetPath}`);
  }
  // Reject drive-relative paths like "C:foo.txt" (no slash after colon) on all platforms
  if (/^[A-Za-z]:(?![\\/])/.test(targetPath)) {
    throw new Error(`Path containment rejected Windows drive-relative path: ${targetPath}`);
  }
  if (/^[A-Za-z]:[\\/]/.test(targetPath)) {
    if (process.platform !== "win32") {
      throw new Error(`Path containment rejected Windows drive path: ${targetPath}`);
    }
    const rootDrive = parse(ROOT).root.slice(0, 2).toLowerCase();
    const targetDrive = targetPath.slice(0, 2).toLowerCase();
    if (targetDrive !== rootDrive) {
      throw new Error(`Path containment rejected external drive path (${targetDrive} != ${rootDrive}): ${targetPath}`);
    }
  }
}

/**
 * Walk every existing path segment from baseDir down to candidate and verify
 * neither symlinks nor Windows junctions escape ROOT.
 */
function assertNoSymlinkOrJunctionEscape(candidate, allowSymlinksInsideRoot = false) {
  const rel = relative(ROOT, candidate);
  if (rel === "") return;
  const parts = rel.split(sep).filter(Boolean);
  let current = ROOT;
  for (const part of parts) {
    current = join(current, part);
    if (!existsSync(current)) break;
    const st = lstatSync(current);
    if (st.isSymbolicLink()) {
      const real = realpathSync(current);
      if (!isLexicallyInside(ROOT, real)) {
        throw new Error(`Path containment rejected symlink/junction escape: ${current} -> ${real}`);
      }
      if (!allowSymlinksInsideRoot) {
        throw new Error(`Path containment rejected symlink/junction inside project: ${current}`);
      }
    }
  }
  // If candidate already exists, also verify its resolved realpath
  if (existsSync(candidate)) {
    const real = realpathSync(candidate);
    if (!isLexicallyInside(ROOT, real)) {
      throw new Error(`Path containment rejected resolved target outside root: ${candidate} -> ${real}`);
    }
  } else {
    // Verify deepest existing ancestor realpath
    let probe = dirname(candidate);
    while (probe && probe.length >= ROOT.length && !existsSync(probe)) {
      const next = dirname(probe);
      if (next === probe) break;
      probe = next;
    }
    if (existsSync(probe)) {
      const real = realpathSync(probe);
      if (!isLexicallyInside(ROOT, real)) {
        throw new Error(`Path containment rejected ancestor symlink/junction escape: ${probe} -> ${real}`);
      }
    }
  }
}

/**
 * Resolve a relative or absolute path strictly inside ROOT (or an optional subdirectory).
 */
export function resolveInsideRoot(targetPath, {
  base = ROOT,
  requireSubdir = null,
  allowRootItself = false,
  allowSymlinksInsideRoot = false,
} = {}) {
  assertNoDangerousSyntax(targetPath);

  const resolvedBase = isAbsolute(base) ? resolve(base) : resolve(ROOT, base);
  if (!isLexicallyInside(ROOT, resolvedBase)) {
    throw new Error(`Path containment rejected base outside root: ${resolvedBase}`);
  }

  const candidate = isAbsolute(targetPath)
    ? resolve(targetPath)
    : resolve(resolvedBase, targetPath);

  if (!isLexicallyInside(ROOT, candidate)) {
    throw new Error(`Path containment rejected path outside project root: ${targetPath} -> ${candidate}`);
  }

  if (!allowRootItself && normalizeCompare(candidate) === normalizeCompare(ROOT)) {
    throw new Error("Path containment rejected operation targeting project root directly.");
  }

  if (requireSubdir) {
    const subRoot = resolve(ROOT, requireSubdir);
    if (!isLexicallyInside(subRoot, candidate)) {
      throw new Error(`Path containment rejected path outside "${requireSubdir}": ${candidate}`);
    }
  }

  assertNoSymlinkOrJunctionEscape(candidate, allowSymlinksInsideRoot);
  return candidate;
}

/**
 * Validate a path before write, copy, or move operations.
 */
export function assertSafeWritePath(targetPath, opts = {}) {
  return resolveInsideRoot(targetPath, { allowRootItself: false, ...opts });
}

/**
 * Validate a path before delete/rmdir operations, protecting core repo files and ROOT itself.
 */
export function assertSafeDeletePath(targetPath, opts = {}) {
  const resolved = resolveInsideRoot(targetPath, { allowRootItself: false, ...opts });
  const rel = relative(ROOT, resolved);
  const top = rel.split(sep)[0];
  if (!top || PROTECTED_TOP_LEVEL.has(top)) {
    throw new Error(`Path containment refused deletion of protected project path: ${rel || ROOT}`);
  }
  return resolved;
}

/**
 * Check whether an external path points only to an approved read/execute system prerequisite.
 */
export function isApprovedExternalExecutable(exePath) {
  if (!exePath || typeof exePath !== "string") return false;
  const norm = normalizeCompare(resolve(exePath));
  const execNode = normalizeCompare(resolve(process.execPath));
  if (norm === execNode) return true;
  if (process.platform === "win32") {
    const allowedPrefixes = [
      process.env.ProgramFiles && join(process.env.ProgramFiles, "Google", "Chrome"),
      process.env["ProgramFiles(x86)"] && join(process.env["ProgramFiles(x86)"], "Google", "Chrome"),
      process.env.LOCALAPPDATA && join(process.env.LOCALAPPDATA, "Google", "Chrome"),
      process.env.USERPROFILE && join(process.env.USERPROFILE, ".gemini", "bin"),
      process.env.LOCALAPPDATA && join(process.env.LOCALAPPDATA, "agy", "bin"),
      process.env.LOCALAPPDATA && join(process.env.LOCALAPPDATA, "Programs", "antigravity"),
    ].filter(Boolean).map((p) => normalizeCompare(resolve(p)));
    return allowedPrefixes.some((prefix) => isLexicallyInside(prefix, norm));
  }
  const home = process.env.HOME;
  const allowedExact = [
    home && join(home, ".local", "bin", "agy"),
    home && join(home, ".gemini", "bin", "agy"),
    home && join(home, ".gemini", "antigravity-cli", "bin", "agy"),
    "/usr/local/bin/agy",
    "/usr/bin/agy",
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/snap/bin/chromium",
  ].filter(Boolean).map((p) => normalizeCompare(resolve(p)));
  if (allowedExact.includes(norm)) return true;
  const allowedPrefixes = [
    "/opt/google/chrome",
    "/Applications/Google Chrome.app",
  ].map((p) => normalizeCompare(resolve(p)));
  return allowedPrefixes.some((prefix) => isLexicallyInside(prefix, norm));
}
