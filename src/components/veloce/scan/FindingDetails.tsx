"use client";

import CodeBlock from "@/components/ui/CodeBlock";
import LRButton from "@/components/ui/LRButton";
import Modal from "@/components/ui/Modal";
import { priorityOf, purposeOf } from "@/lib/qsearch/analytics";
import { keyLabel } from "@/lib/qsearch/algorithms";
import { locationOf } from "@/lib/qsearch/counts";
import { fixFor } from "@/lib/qsearch/fixes";
import { TAGS, tagsOf } from "@/lib/qsearch/tags";
import type { ReactNode } from "react";
import { MdBuild } from "react-icons/md";
import type { ScanResult } from "../ScanConsole";
import PriorityBadge from "./PriorityBadge";
import StatusBadge from "./StatusBadge";

type Finding = ScanResult["findings"][number];

const KEY_SOURCE = {
  algorithm: "from the algorithm name",
  code: "read from the code",
  certificate: "read from the certificate",
} as const;

/** "2048 bits, read from the code", or "" when the key size is unknown. */
function keyText(f: Finding) {
  const label = keyLabel(f);
  if (!label) return "";
  return f.keySource ? `${label}, ${KEY_SOURCE[f.keySource]}` : label;
}

const mono = (text: string) => <span className="font-mono text-xs text-gray-600">{text}</span>;

/** Everything known about one finding, and the way to its fix. */
export default function FindingDetails({
  finding,
  at,
  onClose,
  onOpenFix,
}: {
  finding: Finding | null;
  at: Date;
  onClose: () => void;
  onOpenFix: (fixId: string) => void;
}) {
  const fix = finding ? fixFor(finding, at) : null;

  const rows: { label: string; value: ReactNode }[] = finding
    ? [
        { label: "Status", value: <StatusBadge classification={finding.classification} /> },
        {
          label: "Priority",
          value: (() => {
            const p = priorityOf(finding, at);
            return p ? <PriorityBadge priority={p} /> : "";
          })(),
        },
        { label: "Used for", value: finding.service ? purposeOf(finding.service) : "" },
        { label: "Key size", value: keyText(finding) },
        { label: "Location", value: mono(locationOf(finding)) },
        // A certificate's fingerprint or other evidence that is not a line in the file.
        {
          label: "Evidence",
          value: finding.evidence && !finding.evidence.startsWith(finding.asset) ? mono(finding.evidence) : "",
        },
        { label: "Subject", value: finding.certificate?.subject ?? "" },
        { label: "Issuer", value: finding.certificate?.issuer ?? "" },
        {
          label: "Valid until",
          value: finding.certificate
            ? finding.certificate.notValidAfter
              ? new Date(finding.certificate.notValidAfter).toLocaleString()
              : "Date in the certificate could not be read"
            : "",
        },
        { label: "Notes", value: tagsOf(finding, at).map((t) => TAGS[t].note).join(" ") },
        { label: "Detected", value: [finding.provenance, finding.confidence && `${finding.confidence} confidence`].filter(Boolean).join(", ") },
      ].filter((r) => r.value)
    : [];

  return (
    <Modal
      open={!!finding}
      onClose={onClose}
      eyebrow="Finding"
      title={finding?.algorithm ?? ""}
      footer={
        <>
          <LRButton variant="secondary-outline" onClick={onClose}>
            Close
          </LRButton>
          {fix && (
            <LRButton icon={<MdBuild />} onClick={() => onOpenFix(fix.id)}>
              See fix
            </LRButton>
          )}
        </>
      }
    >
      {finding && (
        <div className="space-y-4">
          {fix && (
            <p className="default-radius bg-gray-50 px-4 py-3 text-sm text-gray-700">
              <span className="font-medium text-gray-900">Fix: </span>
              {fix.title}
            </p>
          )}
          {finding.detail && <CodeBlock label="Matched code" code={finding.detail} wrap />}
          <dl className="text-sm">
            {rows.map((row) => (
              <div key={row.label} className="grid grid-cols-[110px_1fr] gap-x-4 border-b border-gray-50 py-2.5 last:border-0">
                <dt className="text-gray-500">{row.label}</dt>
                <dd className="break-all text-gray-800">{row.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </Modal>
  );
}
