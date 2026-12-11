"use client";

import { deleteUploadedScan } from "@/app/dashboard/actions";
import LRButton from "@/components/ui/LRButton";
import ScanResults from "@/components/veloce/ScanResults";
import ToolError from "@/components/veloce/ToolError";
import type { UploadedScan } from "@/lib/qsearch/uploadedScans";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { MdArrowBack, MdDeleteOutline } from "react-icons/md";
import { formatWhen, sourceLabel } from "./sourceLabel";

const noSubscribe = () => () => {};

/** One uploaded scan, in the same results view as the online qSearch. */
export default function UploadedScanView({ scan }: { scan: UploadedScan }) {
  const router = useRouter();
  // Shown after the page loads: dates and analytics follow the viewer's own
  // locale and time zone, which the server does not know.
  const mounted = useSyncExternalStore(noSubscribe, () => true, () => false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    if (!window.confirm(`Delete the scan of ${scan.project}? This cannot be undone.`)) return;
    setDeleting(true);
    setError(null);
    const res = await deleteUploadedScan(scan.id);
    if (res.ok) {
      router.push("/dashboard");
      return;
    }
    setDeleting(false);
    setError(res.error ?? "Could not delete this scan.");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/dashboard" className="inline-flex items-center gap-1 text-sm text-gray-600 hover:text-gray-900">
          <MdArrowBack aria-hidden="true" /> Dashboard
        </Link>
        <LRButton variant="danger-outline" icon={<MdDeleteOutline className="text-lg" />} onClick={remove} disabled={deleting}>
          {deleting ? "Deleting…" : "Delete scan"}
        </LRButton>
      </div>
      {error && <ToolError>{error}</ToolError>}
      <p className="text-sm text-gray-600">
        Sent from {sourceLabel(scan.source, scan.client)}
        {scan.host ? ` on ${scan.host}` : ""}
        {scan.scanner ? ` · ${scan.scanner}` : ""} · uploaded{" "}
        <time dateTime={scan.uploadedAt} suppressHydrationWarning>
          {formatWhen(scan.uploadedAt)}
        </time>
      </p>
      {mounted && <ScanResults result={scan.result} scannedAt={scan.scannedAt} />}
    </div>
  );
}
