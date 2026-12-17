#!/usr/bin/env node
/**
 * Guards the BFF allow-list against drift.
 *
 * The browser can only reach Django through `/api/proxy/<path>`, and that route
 * rejects anything missing from `ALLOWED_PATHS` in `src/lib/api/proxy.ts` with a
 * 403 ("This API path is not available through the app proxy."). That failure
 * only appears at runtime, on one console page, so this check fails first:
 * every `apiFetch("/...")` call site must match one of the allow-list patterns.
 *
 * Run with `npm run lint:proxy` (part of `make frontend-check`).
 */
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const PROXY_FILE = join(root, "src/lib/api/proxy.ts");
const SOURCE_DIR = join(root, "src");
const SOURCE_FILE = /\.(ts|tsx)$/;
/** Stand-in for a `${...}` interpolation so the pattern can be matched. */
const PLACEHOLDER = "11111111-1111-1111-1111-111111111111";

function allowedPatterns() {
  const source = readFileSync(PROXY_FILE, "utf8");
  const block = source.split("const ALLOWED_PATHS: RegExp[] = [")[1]?.split("];")[0];
  if (!block) {
    throw new Error("Could not find ALLOWED_PATHS in src/lib/api/proxy.ts");
  }
  return [...block.matchAll(/\/(.+)\/,\s*$/gm)].map((match) => new RegExp(match[1]));
}

function sourceFiles(directory, found = []) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const full = join(directory, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "node_modules" || entry.name.startsWith(".")) continue;
      sourceFiles(full, found);
    } else if (SOURCE_FILE.test(entry.name)) {
      found.push(full);
    }
  }
  return found;
}

/** Every `apiFetch<T>("/path")` (including nested generics) in a source file. */
function apiPaths(source) {
  const paths = [];
  const call = /apiFetch<[^(]*>\(\s*/g;
  let match;
  while ((match = call.exec(source)) !== null) {
    const rest = source.slice(match.index + match[0].length);
    const quote = rest[0];
    if (quote !== '"' && quote !== "'" && quote !== "`") continue;
    const end = rest.indexOf(quote, 1);
    const literal = end === -1 ? rest.slice(1) : rest.slice(1, end);
    if (literal.startsWith("/")) paths.push(literal);
  }
  return paths;
}

/** Normalises a call site the way the proxy does: no query string, trailing slash. */
function normalize(literal) {
  const path = expand(literal).split("?")[0];
  if (!path) return null;
  return path.endsWith("/") ? path : `${path}/`;
}

/**
 * Replaces `${...}` interpolations with a placeholder, dropping the ones that
 * only carry the query string (`toQueryString(...)`), so `/levels/${id}/update/`
 * and `/activity/${toQueryString(params)}` both normalise correctly.
 */
function expand(literal) {
  let expanded = "";
  let index = 0;
  while (index < literal.length) {
    if (literal[index] === "$" && literal[index + 1] === "{") {
      let depth = 1;
      let cursor = index + 2;
      while (cursor < literal.length && depth > 0) {
        if (literal[cursor] === "{") depth += 1;
        else if (literal[cursor] === "}") depth -= 1;
        cursor += 1;
      }
      const expression = literal.slice(index + 2, cursor - 1);
      expanded += expression.includes("toQueryString") ? "" : PLACEHOLDER;
      index = cursor;
    } else {
      expanded += literal[index];
      index += 1;
    }
  }
  return expanded;
}

const patterns = allowedPatterns();
const missing = new Map();
let checked = 0;

for (const file of sourceFiles(SOURCE_DIR)) {
  for (const literal of apiPaths(readFileSync(file, "utf8"))) {
    const path = normalize(literal);
    if (!path) continue;
    checked += 1;
    if (!patterns.some((pattern) => pattern.test(path))) {
      missing.set(path, relative(root, file));
    }
  }
}

if (missing.size > 0) {
  console.error("✖ These browser API paths are missing from ALLOWED_PATHS:");
  for (const [path, file] of [...missing].sort(([a], [b]) => a.localeCompare(b))) {
    console.error(`    ${path}  <- ${file}`);
  }
  console.error("\nAdd the matching pattern to src/lib/api/proxy.ts, then re-run.");
  process.exit(1);
}

console.log(`✔ ${checked} browser API call(s) all match the BFF allow-list.`);
