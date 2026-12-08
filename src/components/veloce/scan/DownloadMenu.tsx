"use client";

import LRButton from "@/components/ui/LRButton";
import { downloadFile } from "@/lib/download";
import { useEffect, useRef, useState } from "react";
import { MdExpandMore, MdFileDownload } from "react-icons/md";

export type DownloadItem = {
  label: string;
  format: string;
  filename: string;
  mimeType: string;
  /** Built only when chosen. */
  build: () => string;
};

/** One button that opens every download for a result. */
export default function DownloadMenu({ items }: { items: DownloadItem[] }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={root} className="relative">
      <LRButton
        ref={button}
        variant="secondary-outline"
        icon={<MdFileDownload className="text-lg" />}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <span className="flex items-center gap-1">
          Download
          <MdExpandMore aria-hidden="true" className={`text-lg transition-transform ${open ? "rotate-180" : ""}`} />
        </span>
      </LRButton>
      {open && (
        <div
          role="menu"
          className="default-radius absolute left-0 z-20 sm:right-0 sm:left-auto mt-1 w-64 border border-gray-100 bg-white py-1 shadow-lg"
        >
          {items.map((item) => (
            <button
              key={item.filename}
              type="button"
              role="menuitem"
              onClick={() => {
                downloadFile(item.build(), item.filename, item.mimeType);
                setOpen(false);
              }}
              className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 focus-visible:bg-gray-50 focus-visible:outline-none"
            >
              {item.label}
              <span className="text-xs text-gray-500">{item.format}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
