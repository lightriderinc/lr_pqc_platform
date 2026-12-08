import type { ReactNode } from "react";
import { MdErrorOutline } from "react-icons/md";

/** A tool's error, shown under its input. */
export default function ToolError({ children }: { children: ReactNode }) {
  return (
    <div role="alert" className="default-radius flex items-start gap-2 border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-700">
      <MdErrorOutline aria-hidden="true" className="mt-0.5 shrink-0" />
      <div className="min-w-0">{children}</div>
    </div>
  );
}
