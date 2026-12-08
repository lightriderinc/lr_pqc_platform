"use client";

import { useState } from "react";
import { MdCheck, MdContentCopy } from "react-icons/md";

/**
 * Dark code panel with a copy button, matching the code panels of the
 * Entropy and Quantum platforms. `label` names the language or format.
 */
export default function CodeBlock({
  code,
  label,
  wrap = false,
  className = "",
}: {
  code: string;
  label?: string;
  /** Wrap long lines instead of scrolling, for one-line values. */
  wrap?: boolean;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard not available: the text can still be selected.
    }
  }

  return (
    <div className={`default-radius relative bg-gray-900 ${className}`}>
      {label && <p className="px-4 pt-3 text-xs text-gray-200">{label}</p>}
      <button
        type="button"
        onClick={copy}
        aria-label={copied ? "Copied" : `Copy${label ? ` ${label}` : ""}`}
        className="default-radius absolute top-2 right-2 flex cursor-pointer items-center gap-1.5 border border-gray-700 bg-gray-800 px-2.5 py-1 text-xs text-gray-200 transition-colors hover:bg-gray-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-400"
      >
        {copied ? <MdCheck className="text-green-400" /> : <MdContentCopy />}
        {copied ? "Copied" : "Copy"}
      </button>
      <pre
        className={`p-4 pr-24 font-mono text-xs leading-relaxed text-gray-100 ${label ? "pt-2" : ""} ${
          wrap ? "break-all whitespace-pre-wrap" : "overflow-x-auto"
        }`}
      >
        <code>{code}</code>
      </pre>
    </div>
  );
}
