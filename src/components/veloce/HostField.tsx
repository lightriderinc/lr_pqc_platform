import type { InputHTMLAttributes } from "react";

/** Text box for a hostname or domain. */
export default function HostField({ className = "", ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      type="text"
      placeholder="example.com"
      autoComplete="off"
      autoCapitalize="none"
      spellCheck={false}
      {...props}
      className={`default-radius min-w-0 flex-1 border border-gray-200 bg-white px-3 py-2 font-mono text-sm text-gray-800 focus:border-[var(--brand-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--brand-primary)] ${className}`}
    />
  );
}
