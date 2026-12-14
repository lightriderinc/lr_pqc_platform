"use client";

import DomainAudit from "@/components/veloce/DomainAudit";
import ScanConsole, { type ScanResult } from "@/components/veloce/ScanConsole";
import ScanResults from "@/components/veloce/ScanResults";
import ServerCheck from "@/components/veloce/ServerCheck";
import { useState } from "react";
import { MdCode, MdDns, MdPublic } from "react-icons/md";
import InfoBox from "../ui/InfoBox";
import ToolPanel from "./ToolPanel";
import ToolPicker, { type Tool } from "./ToolPicker";

type ToolId = "code" | "domain" | "server";

const TOOLS: Tool<ToolId>[] = [
  {
    id: "code",
    title: "Scan code",
    description: "Find weak cryptography in your files.",
    icon: MdCode,
  },
  {
    id: "domain",
    title: "Audit a domain",
    description: "Check every public site of a domain.",
    icon: MdPublic,
  },
  {
    id: "server",
    title: "Check a server",
    description: "Test one server's secure connection.",
    icon: MdDns,
  },
];

export default function QSearch() {
  const [tool, setTool] = useState<ToolId>("code");
  const [result, setResult] = useState<ScanResult | null>(null);
  // Each new result gets fresh table state (page, filters).
  const [run, setRun] = useState(0);
  const show = (r: ScanResult | null) => {
    setResult(r);
    setRun((n) => n + 1);
  };

  return (
    <div className="animate-fade-in-up">
      <h1 className="text-2xl font-semibold text-gray-700">qSearch</h1>
      <p className="text-sm text-gray-600 mb-12">
        Find cryptography that a quantum computer could break.
      </p>

      <div>
        <InfoBox>
          Uploaded files and scan results are not stored on our servers.
        </InfoBox>
      </div>

      <div className="mt-6">
        <ToolPicker tools={TOOLS} active={tool} onSelect={setTool} />
      </div>

      <div className="mt-6">
        <ToolPanel id="code" active={tool === "code"}>
          <ScanConsole onResult={show} onReset={() => show(null)} />
          <ScanResults key={run} result={result} />
        </ToolPanel>
        <ToolPanel id="domain" active={tool === "domain"}>
          <DomainAudit />
        </ToolPanel>
        <ToolPanel id="server" active={tool === "server"}>
          <ServerCheck />
        </ToolPanel>
      </div>
    </div>
  );
}
