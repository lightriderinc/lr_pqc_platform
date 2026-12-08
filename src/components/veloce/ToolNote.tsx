import type { ReactNode } from "react";
import { MdLockOutline } from "react-icons/md";

/** One short line under a tool's input: what happens to the user's data. */
export default function ToolNote({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-start gap-1.5 text-xs text-gray-500">
      <MdLockOutline aria-hidden="true" className="mt-px shrink-0 text-sm" />
      <span>{children}</span>
    </p>
  );
}
