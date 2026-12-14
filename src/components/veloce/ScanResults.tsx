"use client";

import Tabs, { TabPanel, type TabItem } from "@/components/ui/Tabs";
import { buildCbom } from "@/lib/qsearch/cbom";
import { findingsCsv } from "@/lib/qsearch/findingsCsv";
import { executiveSummary } from "@/lib/qsearch/summary";
import { isComment } from "@/lib/qsearch/tags";
import { useState } from "react";
import { MdBuild, MdInsertChartOutlined, MdListAlt, MdTableRows } from "react-icons/md";
import FixPlan from "./FixPlan";
import InventoryExport from "./InventoryExport";
import type { ScanResult } from "./ScanConsole";
import DownloadMenu, { type DownloadItem } from "./scan/DownloadMenu";
import FindingDetails from "./scan/FindingDetails";
import FindingsTable from "./scan/FindingsTable";
import ScanAnalytics from "./scan/ScanAnalytics";
import ScanOverview from "./scan/ScanOverview";
import type { FindingFilter } from "./scan/findingFilter";

type TabId = "analytics" | "fix" | "inventory" | "findings";

const TABS: TabItem<TabId>[] = [
  { id: "analytics", label: "Analytics", icon: <MdInsertChartOutlined /> },
  { id: "findings", label: "Findings", icon: <MdTableRows /> },
  { id: "fix", label: "Fix plan", icon: <MdBuild /> },
  { id: "inventory", label: "Inventory", icon: <MdListAlt /> },
];

const PREFIX = "scan-results";

function downloadsFor(result: ScanResult, at: Date): DownloadItem[] {
  const stamp = at.toISOString().slice(0, 10);
  const { signed, ...scan } = result;
  // The first is the default download; the rest are under the arrow.
  return [
    {
      label: "CBOM",
      format: "CycloneDX 1.6",
      filename: `qsearch-cbom-${stamp}.cdx.json`,
      mimeType: "application/json",
      // The CBOM lists cryptography in code and files, not mentions in comments.
      // A new serial number each time, as CycloneDX requires per BOM.
      build: () =>
        JSON.stringify(
          buildCbom(result.findings.filter((f) => !isComment(f)), {
            project: result.project,
            timestamp: at.toISOString(),
            serial: crypto.randomUUID(),
          }),
          null,
          2,
        ),
    },
    {
      label: "Summary",
      format: "TXT",
      filename: `qsearch-summary-${stamp}.txt`,
      mimeType: "text/plain",
      build: () => executiveSummary(result, at),
    },
    {
      label: "Findings",
      format: "CSV",
      filename: `qsearch-findings-${stamp}.csv`,
      mimeType: "text/csv",
      build: () => findingsCsv(result.findings),
    },
    {
      label: signed ? "Findings, signed" : "Findings",
      format: "JSON",
      filename: `qsearch-findings-${stamp}.json`,
      mimeType: "application/json",
      build: () => JSON.stringify(signed ?? scan, null, 2),
    },
  ];
}

/** A finished scan: the overview first, then analytics, findings, fix plan and inventory as tabs. */
export default function ScanResults({ result, scannedAt }: { result: ScanResult | null; scannedAt?: string }) {
  // Online scans are not stored, so the time this result is first shown is the
  // scan's time; the page remounts this panel for every new result. A scan
  // uploaded to the Dashboard brings its own time.
  const [at] = useState(() => (scannedAt ? new Date(scannedAt) : new Date()));
  const [tab, setTab] = useState<TabId>("analytics");
  const [filter, setFilter] = useState<FindingFilter | null>(null);
  const [open, setOpen] = useState<ScanResult["findings"][number] | null>(null);
  const [fixFocus, setFixFocus] = useState<{ id: string; key: number } | null>(null);

  if (!result) return null;

  function showFindings(next: FindingFilter) {
    setFilter(next);
    setTab("findings");
  }

  return (
    <div className="space-y-6">
      <ScanOverview
        result={result}
        at={at}
        actions={<DownloadMenu items={downloadsFor(result, at)} />}
        onSelect={showFindings}
      />

      {result.findings.length > 0 && (
        <div className="space-y-5">
          <Tabs idPrefix={PREFIX} label="Scan results" tabs={TABS} active={tab} onSelect={setTab} />

          <TabPanel idPrefix={PREFIX} id="analytics" active={tab === "analytics"}>
            <ScanAnalytics findings={result.findings} at={at} onSelect={showFindings} />
          </TabPanel>
          <TabPanel idPrefix={PREFIX} id="findings" active={tab === "findings"}>
            <FindingsTable
              findings={result.findings}
              at={at}
              filter={filter}
              onClearFilter={() => setFilter(null)}
              onOpen={setOpen}
            />
          </TabPanel>
          <TabPanel idPrefix={PREFIX} id="fix" active={tab === "fix"}>
            <FixPlan findings={result.findings} at={at} focus={fixFocus} />
          </TabPanel>
          <TabPanel idPrefix={PREFIX} id="inventory" active={tab === "inventory"}>
            <InventoryExport result={result} at={at} />
          </TabPanel>
        </div>
      )}

      <FindingDetails
        finding={open}
        at={at}
        onClose={() => setOpen(null)}
        onOpenFix={(id) => {
          setOpen(null);
          setFixFocus({ id, key: Date.now() });
          setTab("fix");
        }}
      />
    </div>
  );
}
