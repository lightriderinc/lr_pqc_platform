// Notes attached to findings: where they sit (test files, comments) and what
// needs attention beyond the algorithm (committed private keys, expired
// certificates). Worked out from each finding's own fields, so they apply to
// saved scans too. Pure: runs in the browser.

export type Tag = "test" | "comment" | "privateKey" | "expired" | "nameOnly" | "message" | "testName";

interface Taggable {
  asset: string;
  confidence: string;
  service: string;
  /** qSearch's match, such as `pattern "RS256": const ALGS = ['RS256'];`. */
  detail?: string;
  certificate?: { notValidAfter: string } | null;
}

/** Folder names that hold tests or test data. */
const TEST_DIRS = new Set([
  "test",
  "tests",
  "__tests__",
  "spec",
  "specs",
  "testdata",
  "test-data",
  "fixtures",
  "__fixtures__",
  "__mocks__",
  "e2e",
]);

/** File names that are tests, by the usual convention of each language. */
const TEST_FILES = [
  /\.(test|spec)\.[cm]?[jt]sx?$/i, // app.test.js, app.spec.ts
  /_test\.(go|py|rb|c|cc|cpp)$/i, // keys_test.go
  /^test_.*\.py$/i, // test_keys.py
  /^tests?\.py$/i,
  /(Test|Tests|Spec)\.(java|kt|scala|cs)$/, // KeysTest.java
  /_spec\.rb$/i,
];

export function isTestPath(asset: string): boolean {
  const parts = asset.replace(/\\/g, "/").split("/").filter((p) => p && p !== ".");
  const file = parts.pop() ?? "";
  return parts.some((p) => TEST_DIRS.has(p.toLowerCase())) || TEST_FILES.some((r) => r.test(file));
}

/** A mention, not a use: in a comment, documentation or the text of a message, as qSearch reports it. */
export const isComment = (f: Taggable) => f.confidence === "low";

/** A private key stored in the scanned files. */
/** In the text of a message (a log line, an error, a test title), as qSearch reports it. */
export const isMessage = (f: Taggable) => isComment(f) && (f.detail ?? "").includes(" (text in a message):");

/** Only part of the name of a test being declared (func TestEd25519Verify), as qSearch reports it. */
export const isTestName = (f: Taggable) => isComment(f) && (f.detail ?? "").includes(" (name of a test):");

export const isPrivateKey = (f: Pick<Taggable, "service">) => f.service === "key material at rest";

/** Source-code files, where a bare algorithm name is not by itself a use. Config files are not listed: a name there is the setting. */
const CODE_FILE = /\.(c|h|cc|cpp|hpp|cs|go|java|kt|scala|js|jsx|mjs|cjs|ts|tsx|py|rb|php|rs|swift|sh)$/i;

/** An algorithm name alone, such as RS256, secp384r1 or RSA-PSS: no call, member access or import. */
const BARE_NAME = /^[A-Za-z][A-Za-z0-9-]*$/;

/** A quoted string of up to 64 characters: 'RS256', "secp384r1" or `ES256`. */
const QUOTED = /(["'`])([^"'`\\\n]{1,64})\1/g;

interface Quoted {
  text: string;
  /** Where the opening quote is on the line. */
  at: number;
}

function quotedStrings(line: string): Quoted[] {
  const out: Quoted[] = [];
  QUOTED.lastIndex = 0;
  for (let q = QUOTED.exec(line); q; q = QUOTED.exec(line)) out.push({ text: q[2], at: q.index });
  return out;
}

/** The last character before position `at` that is not a space, or "". */
function before(line: string, at: number): string {
  const m = /\S(?=\s*$)/.exec(line.slice(0, at));
  return m ? m[0] : "";
}

/** A list literal opens here: `[` after =, :, a comma, another `[` or the line start, not an index like a["b"]. */
const LIST_OPEN = /(^|[=:,[{]|=>)\s*\[/;

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Matched only an algorithm name in a list of names, not a call that uses it,
 * such as `const PUB_KEY_ALGS = ['RS256', 'RS384', 'RS512']`. Deliberately
 * strict, because this label tells a reviewer the line is probably not real
 * use: every condition must hold, and anything unclear is left untagged.
 * - The line has a list literal, no call at all, and was not shortened.
 * - The name is a quoted element of that list (right after [ or a comma),
 *   so settings such as { alg: 'RS256' } and lookups such as a["ssh-rsa"] are not tagged.
 * - The line has two or more quoted strings.
 * - The name does not also appear unquoted, as in {"md5": md5}.
 */
export function isNameOnly(f: Taggable): boolean {
  if (!CODE_FILE.test(f.asset) || f.confidence === "low") return false;
  const m = /^pattern "([^"]+)": ?([\s\S]*)$/.exec(f.detail ?? "");
  if (!m || !BARE_NAME.test(m[1])) return false;
  const [, name, line] = m;
  if (line.includes("(") || line.includes("[hidden]") || !LIST_OPEN.test(line)) return false;
  const quoted = quotedStrings(line);
  if (quoted.length < 2) return false;
  const asElement = quoted.some((q) => q.text.toLowerCase() === name.toLowerCase() && /^[[,]$/.test(before(line, q.at)));
  if (!asElement) return false;
  const unquoted = line.replace(QUOTED, " ");
  return !new RegExp(`(^|[^A-Za-z0-9_])${escapeRegExp(name)}($|[^A-Za-z0-9_])`, "i").test(unquoted);
}

/** A certificate already expired when the scan ran. */
export const isExpired = (f: Taggable, at: Date) =>
  !!f.certificate && new Date(f.certificate.notValidAfter).getTime() < at.getTime();

export function tagsOf(f: Taggable, at: Date): Tag[] {
  const tags: Tag[] = [];
  if (isPrivateKey(f)) tags.push("privateKey");
  if (isExpired(f, at)) tags.push("expired");
  if (isTestPath(f.asset)) tags.push("test");
  if (isComment(f)) tags.push(isMessage(f) ? "message" : isTestName(f) ? "testName" : "comment");
  if (isNameOnly(f)) tags.push("nameOnly");
  return tags;
}

export const TAGS: Record<Tag, { label: string; note: string; variant: "vulnerable" | "warn" | "neutral" }> = {
  privateKey: {
    label: "Private key",
    note: "A private key is in the scanned files. Treat it as exposed: replace it and remove it from the repository history.",
    variant: "vulnerable",
  },
  expired: {
    label: "Expired",
    note: "This certificate had expired when the scan ran.",
    variant: "vulnerable",
  },
  test: {
    label: "Test file",
    note: "In a test file or test data, which usually does not run in production.",
    variant: "neutral",
  },
  nameOnly: {
    label: "Name only",
    note: "An algorithm name in a list, not a call. The list may still set which algorithms are allowed.",
    variant: "neutral",
  },
  message: {
    label: "Message text",
    note: "Text in a message (log, error or test title), not code. Not counted.",
    variant: "warn",
  },
  testName: {
    label: "Test name",
    note: "Part of a test name, such as TestEd25519Verify. Not counted; the test's own lines are.",
    variant: "warn",
  },
  comment: {
    label: "Comment or docs",
    note: "In a comment or documentation, not in code that runs. Not counted in the totals.",
    variant: "warn",
  },
};