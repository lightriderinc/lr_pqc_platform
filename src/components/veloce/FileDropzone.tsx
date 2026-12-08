"use client";

import { ACCEPT_TEXT } from "@/lib/qsearch/uploads";
import type { DragEvent } from "react";
import { useRef, useState } from "react";
import { ImUpload3 } from "react-icons/im";

function isFileAccepted(file: File, accept: string): boolean {
  const rules = accept
    .split(",")
    .map((rule) => rule.trim().toLowerCase())
    .filter(Boolean);

  if (rules.length === 0) return true;

  const fileName = file.name.toLowerCase();
  const mimeType = file.type.toLowerCase();

  return rules.some((rule) => {
    if (rule.startsWith(".")) return fileName.endsWith(rule);
    if (rule.endsWith("/*")) return mimeType.startsWith(rule.slice(0, -1));
    return mimeType === rule;
  });
}

export default function FileDropzone({
  accept,
  onFileSelected,
  onFileRejected,
}: {
  accept: string;
  onFileSelected: (file: File) => void;
  onFileRejected?: (message: string) => void;
}) {
  const [dragActive, setDragActive] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  function selectFile(candidate: File) {
    if (isFileAccepted(candidate, accept)) {
      onFileSelected(candidate);
    } else {
      onFileRejected?.(`"${candidate.name}" is not a supported file type.`);
    }
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragActive(false);
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) selectFile(dropped);
  }

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        // The drop area below is the control; this input is only opened by it.
        aria-hidden="true"
        tabIndex={-1}
        onChange={(e) => {
          const selected = e.target.files?.[0];
          if (selected) selectFile(selected);
          e.target.value = "";
        }}
      />
      <div
        role="button"
        tabIndex={0}
        aria-label={`Choose a file to scan. ${ACCEPT_TEXT}`}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragEnter={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          setDragActive(false);
        }}
        onDrop={handleDrop}
        className={`default-radius cursor-pointer border border-dashed px-4 py-12 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] ${
          dragActive
            ? "border-[var(--brand-primary)] bg-[var(--brand-primary)]/5"
            : "border-gray-300 bg-white hover:border-[var(--brand-primary-light)] hover:bg-[var(--brand-primary)]/5"
        }`}
      >
        <ImUpload3
          aria-hidden="true"
          className={`mx-auto mb-3 text-3xl transition-colors ${
            dragActive ? "text-[var(--brand-primary)]" : "text-gray-300"
          }`}
        />
        <p className="text-sm text-gray-700">
          <span className="color-brand-primary font-medium">Choose a file</span> or drop it here
        </p>
        <p className="mt-1 text-xs text-gray-500">{ACCEPT_TEXT}</p>
      </div>
    </>
  );
}
