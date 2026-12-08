import type { ReactNode } from "react";
import { panelId, tabId } from "./ToolPicker";

/**
 * One tool's area. Hidden tools stay mounted, so switching tools keeps a
 * running check and its results.
 */
export default function ToolPanel({ id, active, children }: { id: string; active: boolean; children: ReactNode }) {
  return (
    <div id={panelId(id)} role="tabpanel" aria-labelledby={tabId(id)} hidden={!active} className="space-y-8">
      {children}
    </div>
  );
}

/** The shaded box holding a tool's input. */
export function ToolBox({ children }: { children: ReactNode }) {
  return <div className="default-radius space-y-4 bg-gray-50 p-4 sm:p-6">{children}</div>;
}
