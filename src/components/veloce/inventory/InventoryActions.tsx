"use client";

import LRButton from "@/components/ui/LRButton";
import { downloadFile } from "@/lib/download";
import { MdCheckCircle, MdFileDownload, MdWarningAmber } from "react-icons/md";

/** "operating systems" as "Operating systems". */
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * Stays at the bottom of the screen while the inventory is open: what is
 * still missing, and the downloads. A download is allowed at any time.
 */
export default function InventoryActions({
  missing,
  fileStem,
  csv,
  json,
  onFill,
}: {
  missing: string[];
  fileStem: string;
  /** Built only when chosen. */
  csv: () => string;
  json: () => string;
  /** Takes the user to the first required field still empty. */
  onFill: () => void;
}) {
  const incomplete = missing.length > 0;

  return (
    <div
      className={`default-radius sticky bottom-0 z-10 flex flex-col gap-4 border-2 p-4 shadow-[0_-4px_12px_rgba(0,0,0,0.06)] lg:flex-row lg:items-center lg:justify-between ${
        incomplete ? "border-amber-300 bg-amber-50" : "border-gray-50 bg-white"
      }`}
    >
      <div aria-live="polite" className="flex min-w-0 items-start gap-3">
        {incomplete ? (
          <>
            <MdWarningAmber aria-hidden="true" className="mt-0.5 shrink-0 text-2xl text-amber-600" />
            <div className="min-w-0 space-y-1 text-sm">
              <p className="font-semibold text-gray-900">
                {missing.length} required {missing.length === 1 ? "detail is" : "details are"} missing
              </p>
              <p className="text-gray-700">{missing.map(capital).join(" · ")}</p>
              <p className="text-xs text-gray-600">
                You can still download the files, but the inventory is not complete until these are filled in.
              </p>
            </div>
          </>
        ) : (
          <>
            <MdCheckCircle aria-hidden="true" className="mt-0.5 shrink-0 text-2xl text-green-500" />
            <p className="text-sm font-semibold text-gray-900">All required details are filled in.</p>
          </>
        )}
      </div>

      <div className="flex shrink-0 flex-wrap gap-2">
        {incomplete && (
          <LRButton variant="secondary-outline" onClick={onFill}>
            Fill in
          </LRButton>
        )}
        <LRButton
          variant="secondary-outline"
          icon={<MdFileDownload className="text-lg" />}
          onClick={() => downloadFile(json(), `${fileStem}.json`, "application/json")}
        >
          JSON
        </LRButton>
        <LRButton icon={<MdFileDownload className="text-lg" />} onClick={() => downloadFile(csv(), `${fileStem}.csv`, "text/csv")}>
          Download CSV
        </LRButton>
      </div>
    </div>
  );
}
