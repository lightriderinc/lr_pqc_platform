"use client";

import { useRef, type KeyboardEvent, type ReactNode } from "react";

export type TabItem<Id extends string> = { id: Id; label: string; icon?: ReactNode };

export const tabDomId = (prefix: string, id: string) => `${prefix}-tab-${id}`;
export const panelDomId = (prefix: string, id: string) => `${prefix}-panel-${id}`;

/** A row of underlined tabs. Arrow keys move between them. */
export default function Tabs<Id extends string>({
  idPrefix,
  label,
  tabs,
  active,
  onSelect,
}: {
  idPrefix: string;
  label: string;
  tabs: TabItem<Id>[];
  active: Id;
  onSelect: (id: Id) => void;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  function handleKeyDown(e: KeyboardEvent, index: number) {
    const keys: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1, Home: -index, End: tabs.length - 1 - index };
    const step = keys[e.key];
    if (step === undefined) return;
    e.preventDefault();
    const next = (index + step + tabs.length) % tabs.length;
    onSelect(tabs[next].id);
    refs.current[next]?.focus();
  }

  return (
    <div role="tablist" aria-label={label} className="flex border-b border-gray-100">
      {tabs.map((tab, i) => {
        const selected = tab.id === active;
        return (
          <button
            key={tab.id}
            ref={(el) => {
              refs.current[i] = el;
            }}
            id={tabDomId(idPrefix, tab.id)}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={panelDomId(idPrefix, tab.id)}
            tabIndex={selected ? 0 : -1}
            onClick={() => onSelect(tab.id)}
            onKeyDown={(e) => handleKeyDown(e, i)}
            // Same look as the Light Rider Cloud header navigation (HeaderNav).
            className={`-mb-px flex h-12 shrink-0 cursor-pointer items-center gap-1.5 border-b-2 px-3 pt-2 text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--brand-primary)] ${
              selected
                ? "border-[var(--brand-primary)] text-[var(--brand-primary)]"
                : "border-transparent text-gray-400 hover:text-gray-800"
            }`}
          >
            {tab.icon && <span aria-hidden="true" className="text-base">{tab.icon}</span>}
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}

/** A tab's content. Hidden panels stay mounted, so their state survives a switch. */
export function TabPanel({
  idPrefix,
  id,
  active,
  children,
}: {
  idPrefix: string;
  id: string;
  active: boolean;
  children: ReactNode;
}) {
  return (
    <div id={panelDomId(idPrefix, id)} role="tabpanel" aria-labelledby={tabDomId(idPrefix, id)} hidden={!active} tabIndex={0} className="focus-visible:outline-none">
      {children}
    </div>
  );
}
