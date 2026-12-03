// Findings keep the matched line of code as evidence. That line can also hold
// a password, token or key, which must not be shown, saved or exported. This
// hides likely secrets in the excerpt and keeps the part that was detected.

/** Quoted text this long is hidden unless it contains what was detected. */
const MIN_QUOTED = 20;

const QUOTED = /(["'`])((?:\\.|(?!\1)[^\\])*)\1/g;
const ASSIGNED_SECRET =
  /\b(pass(?:word|wd)?|secret|token|api[_-]?key|private[_-]?key|client[_-]?secret|access[_-]?key)(\s*[:=]\s*)([^\s,;)]+)/gi;
const LONG_HEX = /\b[0-9a-fA-F]{32,}\b/g;
const LONG_BASE64 = /[A-Za-z0-9+/_-]{40,}={0,2}/g;

/** Well-known token formats: AWS access keys, GitHub, Slack, Stripe and Google API keys. */
const KNOWN_TOKEN =
  /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b|\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}|\bgithub_pat_[A-Za-z0-9_]{20,}|\bxox[abprs]-[A-Za-z0-9-]{10,}|\b[rs]k_(?:live|test)_[A-Za-z0-9]{10,}|\bAIza[0-9A-Za-z_-]{30,}/g;

/** Shorter runs (20-39 characters) are checked with `churns`: API keys such as sk_live_... are often this long. */
const MID_RUN = /[A-Za-z0-9+/_-]{20,39}/g;

/** Mixed letters, cases and digits: how keys and tokens look, unlike words and paths. */
const looksRandom = (s: string) => /\d/.test(s) && /[a-z]/.test(s) && /[A-Z]/.test(s);

/**
 * Switches between lower case, upper case and digits at least once every two
 * characters and has three or more digits, as random tokens do
 * (9aB3xY7zQ2mN8pL4...). Names such as X25519MLKEM768Hybrid,
 * PuTTY-User-Key-File-2 or getPublicKeyBytes switch far less often.
 */
function churns(s: string): boolean {
  const kind = (c: string) => (/[a-z]/.test(c) ? 1 : /[A-Z]/.test(c) ? 2 : /\d/.test(c) ? 3 : 0);
  let switches = 0;
  let last = 0;
  for (const c of s) {
    const k = kind(c);
    if (k === 0) continue;
    if (last !== 0 && k !== last) switches += 1;
    last = k;
  }
  return looksRandom(s) && (s.match(/\d/g)?.length ?? 0) >= 3 && switches * 2 >= s.length;
}

/**
 * The finding's detail with likely secrets in its code excerpt replaced by
 * [hidden]. Details that are not "pattern …: <code>" are returned unchanged.
 */
export function redactDetail(detail: string): string {
  const m = /^(pattern "(.*?)"(?: \([a-z ]+\))?: )([\s\S]*)$/.exec(detail);
  if (!m) return detail;
  const [, prefix, needle, code] = m;
  const keep = needle.toLowerCase();
  const hidden = code
    .replace(QUOTED, (all, quote: string, inner: string) =>
      inner.length >= MIN_QUOTED && !inner.toLowerCase().includes(keep) ? `${quote}[hidden]${quote}` : all,
    )
    .replace(KNOWN_TOKEN, "[hidden]")
    .replace(ASSIGNED_SECRET, (_all, name: string, sep: string) => `${name}${sep}[hidden]`)
    .replace(LONG_HEX, "[hidden]")
    .replace(LONG_BASE64, (run) => (looksRandom(run) ? "[hidden]" : run))
    .replace(MID_RUN, (run) => (churns(run) && !run.toLowerCase().includes(keep) ? "[hidden]" : run));
  return prefix + hidden;
}