"use client";

import Badge from "@/components/ui/Badge";
import { formatCount } from "@/lib/qsearch/analytics";
import type { InventoryRow } from "@/lib/qsearch/inventory";
import { Fragment, useState } from "react";
import { MdBlock, MdDeleteOutline, MdExpandMore } from "react-icons/md";

/** Files listed when a row is opened; the rest are counted. */
const MAX_SHOWN = 20;

/** The file part of a location such as "./src/app.py:12". */
const fileOf = (location: string) => location.replace(/:\d+$/, "");

const cell = "border-b border-gray-100 px-4 py-3 text-sm text-gray-700";

const action =
  "default-radius flex cursor-pointer items-center gap-1 px-2 py-1 text-xs font-medium text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]";

/** Each cryptographic system to report. A row opens to show where it was found. */
export default function CryptoTable({
  rows,
  onExcludeRow,
  onExcludeFile,
  onRemove,
}: {
  rows: InventoryRow[];
  onExcludeRow: (row: InventoryRow) => void;
  onExcludeFile: (file: string) => void;
  onRemove: (row: InventoryRow) => void;
}) {
  const [open, setOpen] = useState<string | null>(null);

  if (rows.length === 0) {
    return (
      <p className="default-radius border-2 border-gray-50 py-8 text-center text-sm text-gray-500">
        No quantum-vulnerable cryptography to report.
      </p>
    );
  }

  return (
    <div className="default-radius overflow-x-auto border-2 border-gray-50">
      <table className="w-full min-w-[680px] border-collapse">
        <thead>
          <tr className="bg-gray-50 text-left text-xs text-gray-600">
            <th scope="col" className="px-4 py-2 font-medium">Algorithm</th>
            <th scope="col" className="px-4 py-2 font-medium">Used for</th>
            <th scope="col" className="px-4 py-2 font-medium">Key length</th>
            <th scope="col" className="px-4 py-2 text-right font-medium">Found</th>
            <th scope="col" className="px-4 py-2 font-medium">Migrate by</th>
            <th scope="col" className="px-4 py-2">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const isOpen = open === row.key;
            const files = [...new Set(row.locations.map(fileOf))];
            return (
              <Fragment key={row.key}>
                <tr className="group transition-colors hover:bg-gray-50">
                  <td className={`${cell} font-medium text-gray-800`}>
                    <button
                      type="button"
                      onClick={() => setOpen(isOpen ? null : row.key)}
                      aria-expanded={isOpen}
                      className="flex cursor-pointer items-center gap-1.5 text-left focus-visible:underline focus-visible:outline-none"
                    >
                      <MdExpandMore
                        aria-hidden="true"
                        className={`shrink-0 text-gray-400 transition-transform ${isOpen ? "rotate-180" : ""}`}
                      />
                      {row.algorithm}
                    </button>
                    {row.origin === "added" && (
                      <Badge variant="context" hoverBorder className="ml-6">
                        Added
                      </Badge>
                    )}
                  </td>
                  <td className={cell}>{row.service}</td>
                  <td className={cell}>{row.keyLength}</td>
                  <td className={`${cell} text-right tabular-nums`}>{formatCount(row.occurrences)}</td>
                  <td className={`${cell} whitespace-nowrap`}>{row.target}</td>
                  <td className={cell}>
                    <div className="flex justify-end">
                      {row.origin === "added" ? (
                        <button type="button" className={action} onClick={() => onRemove(row)} aria-label={`Remove ${row.algorithm}`}>
                          <MdDeleteOutline aria-hidden="true" className="text-sm" />
                          Remove
                        </button>
                      ) : (
                        <button type="button" className={action} onClick={() => onExcludeRow(row)} aria-label={`Exclude ${row.algorithm}, ${row.service}`}>
                          <MdBlock aria-hidden="true" className="text-sm" />
                          Exclude
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
                {isOpen && (
                  <tr>
                    <td colSpan={6} className="border-b border-gray-100 bg-gray-50 px-4 py-3 sm:pl-10">
                      {row.origin === "added" ? (
                        <p className="text-sm text-gray-700">{row.locations[0]}</p>
                      ) : (
                        <ul className="space-y-1">
                          {files.slice(0, MAX_SHOWN).map((file) => (
                            <li key={file} className="flex flex-wrap items-center justify-between gap-2">
                              <span className="min-w-0 font-mono text-xs break-all text-gray-600">
                                {row.locations.filter((l) => fileOf(l) === file).join(", ")}
                              </span>
                              <button type="button" className={action} onClick={() => onExcludeFile(file)}>
                                <MdBlock aria-hidden="true" className="text-sm" />
                                Exclude file
                              </button>
                            </li>
                          ))}
                          {files.length > MAX_SHOWN && (
                            <li className="text-xs text-gray-500">and {files.length - MAX_SHOWN} more files</li>
                          )}
                        </ul>
                      )}
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

