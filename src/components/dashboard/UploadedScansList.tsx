"use client";

import EmptyState from "@/components/ui/EmptyState";
import ToolError from "@/components/veloce/ToolError";
import ToolNote from "@/components/veloce/ToolNote";
import type { UploadedScanSummary } from "@/lib/qsearch/uploadedScans";
import Link from "next/link";
import { MdComputer } from "react-icons/md";
import { formatWhen, sourceLabel } from "./sourceLabel";

/** Readiness as the online qSearch shows it: post-quantum share of the counted findings. */
function readiness(s: UploadedScanSummary): string {
  const classified = s.pqcReady + s.quantumVulnerable;
  return classified ? `${Math.round((100 * s.pqcReady) / classified)}%` : "—";
}

/** The signed-in user's uploaded scans, newest first. Each opens in the full results view. */
export default function UploadedScansList({ scans, error }: { scans: UploadedScanSummary[]; error: string | null }) {
  if (error) return <ToolError>{error}</ToolError>;

  if (scans.length === 0) {
    return (
      <EmptyState
        icon={<MdComputer />}
        title="No scans yet"
        description="In Veloce Desktop, open qSearch, go to Migrate and turn on Light Rider PQC platform. Your scan results and analytics will be accessible here."
      />
    );
  }

  return (
    <div className="space-y-3">
      <div className="default-radius overflow-x-auto border border-gray-50 bg-white">
        <table className="w-full min-w-[720px] border-collapse text-sm">
          <thead>
            <tr className="text-left text-gray-700">
              {["Scan", "From", "Scanned", "Vulnerable", "High risk", "PQC-ready", "Readiness"].map((h) => (
                <th key={h} className="border-b border-gray-100 bg-gray-50 px-4 py-2 font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {scans.map((s) => (
              <tr key={s.id} className="border-b border-gray-50 hover:bg-gray-50">
                <td className="px-4 py-2">
                  <Link href={`/dashboard/${s.id}`} className="font-medium text-gray-800 underline-offset-2 hover:underline">
                    {s.project}
                  </Link>
                  {s.host && s.host !== s.project && <div className="text-xs text-gray-500">{s.host}</div>}
                </td>
                <td className="px-4 py-2 text-gray-600">
                  {sourceLabel(s.source, s.client)}
                  {s.scanner && <div className="text-xs text-gray-500">{s.scanner}</div>}
                </td>
                <td className="px-4 py-2 text-gray-600">
                  <time dateTime={s.scannedAt} suppressHydrationWarning>
                    {formatWhen(s.scannedAt)}
                  </time>
                </td>
                <td className="px-4 py-2 font-semibold text-red-600">{s.quantumVulnerable.toLocaleString()}</td>
                <td className="px-4 py-2 text-orange-600">{s.highRisk.toLocaleString()}</td>
                <td className="px-4 py-2 text-green-700">{s.pqcReady.toLocaleString()}</td>
                <td className="px-4 py-2 text-gray-800">{readiness(s)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ToolNote>Only scans you send with your API key are kept here. Delete any of them from its page.</ToolNote>
    </div>
  );
}
