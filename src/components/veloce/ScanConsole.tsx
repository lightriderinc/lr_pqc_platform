"use client";

import { handleSignIn } from "@/app/actions/auth";
import type { ScanResult } from "@/app/qsearch/actions";
import { runQSearch } from "@/app/qsearch/actions";
import LRButton from "@/components/ui/LRButton";
import { beginProtectedWork } from "@/lib/auth/protected-work";
import { ACCEPT, MAX_UPLOAD_MB, TOO_LARGE } from "@/lib/qsearch/uploads";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { MdLogin, MdRefresh, MdSearch } from "react-icons/md";
import FileDropzone from "./FileDropzone";
import ToolError from "./ToolError";
import ToolNote from "./ToolNote";
import { ToolBox } from "./ToolPanel";
import UploadedFileCard from "./UploadedFileCard";

export type { ScanResult };

export default function ScanConsole({
  onResult,
  onReset,
}: {
  onResult: (result: ScanResult) => void;
  onReset?: () => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [authRequired, setAuthRequired] = useState(false);
  const [completed, setCompleted] = useState(false);
  const pathname = usePathname();

  // A selected file, a running scan and finished results all live only in this
  // component's state, so the silent SSO check must not reload the page out
  // from under them. Releasing on cleanup re-enables it once there is nothing
  // left to lose.
  useEffect(() => {
    if (!file && !scanning) return;
    return beginProtectedWork();
  }, [file, scanning]);

  function handleFileSelected(selected: File) {
    setAuthRequired(false);
    if (selected.size > MAX_UPLOAD_MB * 1024 * 1024) {
      setFile(null);
      setError(TOO_LARGE);
      return;
    }
    setFile(selected);
    setError(null);
  }

  async function startScan() {
    if (!file || scanning) return;
    setScanning(true);
    setError(null);

    const form = new FormData();
    form.append("file", file);

    try {
      const result = await runQSearch(form);
      if (!result.ok) {
        setError(result.error);
        setAuthRequired(result.authRequired ?? false);
      } else {
        setCompleted(true);
        onResult(result.data);
      }
    } catch {
      // The request itself failed: refused by the hosting service as too
      // large, cut off by its time limit, or a dropped connection.
      setError("The upload did not reach the scanner. Try a smaller ZIP.");
    } finally {
      setScanning(false);
    }
  }

  function startNewSession() {
    setFile(null);
    setError(null);
    setAuthRequired(false);
    setCompleted(false);
    onReset?.();
  }

  return (
    <ToolBox>
      {file ? (
        <UploadedFileCard file={file} onRemove={startNewSession} disabled={scanning} />
      ) : (
        <FileDropzone accept={ACCEPT} onFileSelected={handleFileSelected} onFileRejected={setError} />
      )}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <ToolNote>Only upload code you may share. Files are deleted after the scan and nothing is stored.</ToolNote>
        {completed ? (
          <LRButton
            variant="secondary-outline"
            icon={<MdRefresh className="text-lg" />}
            onClick={startNewSession}
            className="shrink-0"
          >
            New scan
          </LRButton>
        ) : (
          <LRButton
            icon={
              scanning ? (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              ) : (
                <MdSearch className="text-lg" />
              )
            }
            onClick={startScan}
            disabled={!file || scanning}
            className="shrink-0"
          >
            {scanning ? "Scanning…" : "Scan"}
          </LRButton>
        )}
      </div>

      <p aria-live="polite" className="sr-only">
        {scanning ? "Scanning. This can take up to a minute." : ""}
      </p>

      {error && (
        <ToolError>
          <p>{error}</p>
          {authRequired && (
            <LRButton
              className="mt-3"
              icon={<MdLogin className="text-lg" />}
              onClick={() => handleSignIn(pathname)}
            >
              Sign in to continue
            </LRButton>
          )}
        </ToolError>
      )}
    </ToolBox>
  );
}
