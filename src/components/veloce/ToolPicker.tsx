"use client";

import { useRef, type ComponentType, type KeyboardEvent } from "react";

export type Tool<Id extends string> = {
  id: Id;
  title: string;
  description: string;
  icon: ComponentType<{ className?: string }>;
};

export const tabId = (id: string) => `qsearch-tab-${id}`;
export const panelId = (id: string) => `qsearch-panel-${id}`;

/** A row of cards, one per tool; the selected card shows its tool below. */
export default function ToolPicker<Id extends string>({
  tools,
  active,
  onSelect,
}: {
  tools: Tool<Id>[];
  active: Id;
  onSelect: (id: Id) => void;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  // Arrow keys move between tools, as in any tab list.
  function handleKeyDown(e: KeyboardEvent, index: number) {
    const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = (index + step + tools.length) % tools.length;
    onSelect(tools[next].id);
    refs.current[next]?.focus();
  }

  return (
    <div role="tablist" aria-label="qSearch tools" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      {tools.map((tool, i) => {
        const selected = tool.id === active;
        const Icon = tool.icon;
        return (
          <button
            key={tool.id}
            ref={(el) => {
              refs.current[i] = el;
            }}
            id={tabId(tool.id)}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={panelId(tool.id)}
            tabIndex={selected ? 0 : -1}
            onClick={() => onSelect(tool.id)}
            onKeyDown={(e) => handleKeyDown(e, i)}
            className={`default-radius flex cursor-pointer items-start gap-3 border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] ${
              selected
                ? "border-[var(--brand-primary)] bg-[var(--brand-primary)]/5"
                : "border-gray-100 bg-gray-50 hover:border-gray-200 hover:bg-gray-100"
            }`}
          >
            <Icon
              className={`mt-0.5 shrink-0 text-2xl transition-colors ${
                selected ? "text-[var(--brand-primary)]" : "text-gray-400"
              }`}
            />
            <span className="min-w-0">
              <span className={`block font-semibold ${selected ? "text-gray-900" : "text-gray-700"}`}>
                {tool.title}
              </span>
              <span className="block text-sm text-gray-500">{tool.description}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
