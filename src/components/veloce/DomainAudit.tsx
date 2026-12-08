"use client";

import { runDomainAudit } from "@/app/qsearch/actions";
import Badge from "@/components/ui/Badge";
import CodeBlock from "@/components/ui/CodeBlock";
import LRButton from "@/components/ui/LRButton";
import SectionPanel from "@/components/ui/SectionPanel";
import TableShell from "@/components/ui/TableShell";
import { auditFindings } from "@/lib/qsearch/auditFindings";
import type { Challenge, DomainAudit as Audit, HostResult } from "@/lib/qsearch/domainAudit";
import type { SignedResult } from "@/lib/qsearch/attestation";
import DownloadButton from "@/components/ui/DownloadButton";
import { useMemo, useState } from "react";
import { MdPublic } from "react-icons/md";
import FixPlan from "./FixPlan";
import HostField from "./HostField";
import ToolError from "./ToolError";
import ToolNote from "./ToolNote";
import { ToolBox } from "./ToolPanel";

const cell = "border-b border-gray-100 px-4 py-3 text-sm text-gray-700";

function KeyExchange({ host }: { host: HostResult }) {
  if (!host.check) return <span className="text-gray-500">{host.error}</span>;
  const { pqSupport, keyExchange } = host.check;
  const variant = pqSupport === "default" ? "ready" : pqSupport === "available" ? "warn" : "vulnerable";
  const label =
    pqSupport === "default" ? "Post-quantum" : pqSupport === "available" ? "Supported, not chosen" : "Classical only";
  return (
    <span className="flex flex-wrap items-center gap-2">
      <Badge variant={variant}>{label}</Badge>
      <span className="text-xs text-gray-500">{keyExchange}</span>
    </span>
  );
}

function Result({
  audit,
  challenge,
  signed,
}: {
  audit: Audit;
  challenge: Challenge | null;
  signed: SignedResult<Audit> | null;
}) {
  const s = audit.summary;
  const at = useMemo(() => new Date(audit.checkedAt), [audit.checkedAt]);
  const findings = useMemo(() => auditFindings(audit), [audit]);
  return (
    <div className="space-y-6">
      <div className="default-radius space-y-2 border-2 border-gray-50 bg-white p-4 text-sm text-gray-700">
        <p className="font-mono text-lg font-semibold text-gray-900">{audit.domain}</p>
        <p>
          {s.hostsFound} public {s.hostsFound === 1 ? "host" : "hosts"} found, {s.hostsChecked} checked:{" "}
          <span className="font-medium text-green-700">{s.postQuantum} post-quantum</span>
          {s.postQuantumNotChosen > 0 && <>, {s.postQuantumNotChosen} supported but not chosen</>},{" "}
          <span className="font-medium text-red-700">{s.classical} classical only</span>
          {s.unreachable > 0 && <>, {s.unreachable} not checked</>}.
        </p>
        <p>
          Email signing (DKIM): {s.dkimKeys} {s.dkimKeys === 1 ? "key" : "keys"} found. DNSSEC: {s.dnssec ? "signed" : "not signed"}.
        </p>
        {audit.notes.map((n) => (
          <p key={n} className="text-xs text-gray-500">
            {n}
          </p>
        ))}
      </div>

      {!audit.verified && (
        <div className="default-radius space-y-3 border border-amber-200 bg-amber-50 p-4 text-sm text-gray-800">
          <p>
            <span className="font-medium">Verify that you own {audit.domain}</span> to see each host, its keys and a fix
            plan. Until then only counts are shown.
          </p>
          {challenge && audit.verifyHint && (
            <p className="default-radius border border-amber-300 bg-white px-3 py-2 text-gray-800">
              <span className="font-medium">Ownership check: </span>
              {audit.verifyHint}
            </p>
          )}
          {challenge ? (
            <>
              <p>Add this DNS TXT record at your DNS provider, then run the audit again:</p>
              <CodeBlock label="Name" code={challenge.name} wrap />
              <CodeBlock label="Value" code={challenge.value} wrap />
              <p className="text-xs text-gray-500">
                DNS changes can take a few minutes. The record covers all subdomains and can be removed afterwards.
              </p>
            </>
          ) : (
            <p>Domain verification is not set up on this server.</p>
          )}
        </div>
      )}

      {audit.verified && audit.hosts && (
        <TableShell columns={["Host", "Key exchange", "Certificate", "Expires"]}>
          {audit.hosts.map((h) => {
            const leaf = h.check?.chain[0];
            const expired = leaf ? new Date(leaf.notValidAfter) < at : false;
            return (
              <tr key={h.host}>
                <td className={`${cell} font-mono text-xs`}>{h.host}</td>
                <td className={cell}>
                  <KeyExchange host={h} />
                </td>
                <td className={cell}>{leaf?.keyAlgorithm ?? "—"}</td>
                <td className={`${cell} whitespace-nowrap ${expired ? "text-red-700" : ""}`}>
                  {leaf?.notValidAfter ? new Date(leaf.notValidAfter).toLocaleDateString() : leaf ? "Unreadable" : "—"}
                  {expired && " (expired)"}
                </td>
              </tr>
            );
          })}
        </TableShell>
      )}

      {audit.verified && (
        <div className="default-radius space-y-1 border-2 border-gray-50 bg-white p-4 text-sm text-gray-700">
          <p className="font-medium">Email signing (DKIM)</p>
          {audit.dkim && audit.dkim.length > 0 ? (
            audit.dkim.map((k) => (
              <p key={k.selector}>
                <span className="font-mono text-xs">{k.selector}._domainkey</span>: {k.algorithm}
              </p>
            ))
          ) : (
            <p className="text-gray-500">
              No DKIM keys found under common selectors.
            </p>
          )}
          <p className="pt-2 font-medium">DNSSEC</p>
          {audit.dnssec?.signed ? (
            <p>
              Signed with{" "}
              {audit.dnssec.keys.map((k) => (k.bits ? `${k.algorithm} (${k.bits} bits)` : k.algorithm)).join(", ")}
            </p>
          ) : (
            <p className="text-gray-500">The zone is not signed with DNSSEC.</p>
          )}
        </div>
      )}

      {audit.verified && (
        <SectionPanel title="Fix plan">
          <FixPlan findings={findings} at={at} />
        </SectionPanel>
      )}

      {signed && (
        <div className="flex justify-end">
          <DownloadButton
            label="Signed audit (JSON)"
            value={JSON.stringify(signed, null, 2)}
            filename={`domain-audit-signed-${audit.domain}-${audit.checkedAt.slice(0, 10)}.json`}
            mimeType="application/json"
          />
        </div>
      )}
    </div>
  );
}

/** A domain's public cryptography, seen from outside: hosts, email signing and DNSSEC. */
export default function DomainAudit() {
  const [domain, setDomain] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    audit: Audit;
    challenge: Challenge | null;
    signed: SignedResult<Audit> | null;
  } | null>(null);

  async function audit() {
    if (!domain.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      const r = await runDomainAudit(domain);
      if (r.ok) setResult(r.data);
      else {
        setResult(null);
        setError(r.error);
      }
    } catch {
      setResult(null);
      setError("The audit did not complete. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <ToolBox>
        <form
          className="flex flex-col gap-3 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault();
            audit();
          }}
        >
          <HostField
            value={domain}
            onChange={(e) => setDomain(e.target.value)}
            aria-label="Domain"
            maxLength={260}
          />
          <LRButton type="submit" disabled={!domain.trim() || busy} icon={<MdPublic className="text-lg" />}>
            {busy ? "Auditing…" : "Audit"}
          </LRButton>
        </form>
        <ToolNote>
          Reads public DNS records and briefly connects to each site. Takes up to a minute.
        </ToolNote>
        {error && <ToolError>{error}</ToolError>}
      </ToolBox>
      {result && (
        <Result
          key={`${result.audit.domain}:${result.audit.checkedAt}`}
          audit={result.audit}
          challenge={result.challenge}
          signed={result.signed}
        />
      )}
    </>
  );
}
