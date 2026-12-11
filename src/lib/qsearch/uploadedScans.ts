// Server-only. Never import this from a client component: it reads and writes
// scans with the Supabase service role key and forwards API keys to cloud.
//
// Scans uploaded by Veloce Desktop or the SDK, shown on the Dashboard. The
// online qSearch page is separate and stores nothing; only scans a user sends
// with their own Light Rider API key are kept, under their Logto id.

import type { ScanData, ScanResult } from "@/app/qsearch/actions";
import { redactDetail } from "@/lib/qsearch/redact";
import { supabase } from "@/lib/supabase/client";
import { randomUUID } from "crypto";
import { readFile, writeFile } from "fs/promises";
import { join } from "path";

/** The upload body, version 1. */
export const UPLOAD_FORMAT = "lightrider-qsearch-upload/1";

/** Light Rider API keys, as cloud issues them (cloud's API_KEY_RE). */
export const API_KEY_RE = /^lr_(live|test)_[0-9a-f]{48}$/;

/** Findings kept per scan. A whole computer can have tens of thousands. */
export const MAX_FINDINGS = 25_000;
const MAX_DETAIL = 400;

const TABLE = "qsearch_scans";

/**
 * Local test mode, for `npm run dev` without Light Rider Cloud or Supabase:
 * QSEARCH_LOCAL_UPLOADS=1 in .env.local. Any well-formed key is accepted and
 * scans are kept in .local-uploads.json in the project folder, shown to
 * whoever is signed in. Never on in production.
 */
const LOCAL = process.env.NODE_ENV !== "production" && process.env.QSEARCH_LOCAL_UPLOADS === "1";
const LOCAL_FILE = join(process.cwd(), ".local-uploads.json");
const LOCAL_OWNER = "local-test";

async function localRows(): Promise<Row[]> {
  try {
    return JSON.parse(await readFile(LOCAL_FILE, "utf8")) as Row[];
  } catch {
    return [];
  }
}

const saveLocalRows = (rows: Row[]) => writeFile(LOCAL_FILE, JSON.stringify(rows));

/** One uploaded scan in the Dashboard list (no findings). */
export type UploadedScanSummary = {
  id: string;
  project: string;
  host: string | null;
  source: string;
  client: string | null;
  scanner: string | null;
  scannedAt: string;
  uploadedAt: string;
  filesScanned: number;
  quantumVulnerable: number;
  highRisk: number;
  pqcReady: number;
};

export type UploadedScan = UploadedScanSummary & { result: ScanResult };

export class UploadError extends Error {
  constructor(
    message: string,
    readonly status: number = 400,
  ) {
    super(message);
  }
}

// ---------------------------------------------------------------- key owner

/**
 * The Logto id of the user who owns a Light Rider API key, from cloud
 * (POST /api/internal/pqc/api-key/resolve). That is the id the user signs in
 * here with, so the scan lands on their Dashboard. Null for an unknown or
 * revoked key. Throws UploadError(503) when cloud cannot be asked.
 */
export async function resolveKeyOwner(key: string): Promise<string | null> {
  if (LOCAL) return API_KEY_RE.test(key) ? LOCAL_OWNER : null;
  const base = process.env.LR_CLOUD_URL ?? "";
  const secret = process.env.PQC_SERVICE_SECRET ?? "";
  if (!/^https?:\/\//.test(base) || !secret) {
    console.error("[uploads] LR_CLOUD_URL and PQC_SERVICE_SECRET must be set to accept uploads.");
    throw new UploadError("Uploads are not set up on this server.", 503);
  }
  const headers: Record<string, string> = {
    "X-PQC-Service-Secret": secret,
    "X-LR-Api-Key": key,
  };
  // Cloud preview deployments behind Vercel Deployment Protection.
  const bypass = process.env.CLOUD_VERCEL_PROTECTION_BYPASS;
  if (bypass) headers["x-vercel-protection-bypass"] = bypass;
  let res: Response;
  try {
    res = await fetch(`${base.replace(/\/$/, "")}/api/internal/pqc/api-key/resolve`, {
      method: "POST",
      headers,
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
  } catch (err) {
    console.error("[uploads] cloud key lookup failed:", err instanceof Error ? err.message : String(err));
    throw new UploadError("Could not check the API key. Try again later.", 503);
  }
  if (res.status === 401) return null;
  if (!res.ok) {
    console.error(`[uploads] cloud key lookup answered HTTP ${res.status}`);
    throw new UploadError("Could not check the API key. Try again later.", 503);
  }
  const body = (await res.json().catch(() => null)) as { logtoUserId?: unknown } | null;
  return typeof body?.logtoUserId === "string" && body.logtoUserId ? body.logtoUserId : null;
}

// ------------------------------------------------------------------ parsing

type RawFinding = {
  algorithm?: unknown;
  classification?: unknown;
  risk?: unknown;
  asset?: unknown;
  source_of_evidence?: unknown;
  detail?: unknown;
  cryptographic_service?: unknown;
  provenance?: unknown;
  confidence?: unknown;
};

const text = (v: unknown, max = 500) => (typeof v === "string" ? v.slice(0, max) : "");
const count = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);

export type ParsedUpload = {
  project: string;
  host: string | null;
  source: string;
  client: string | null;
  scanner: string | null;
  scannedAt: string;
  data: ScanData;
};

/**
 * Checks an upload and turns qSearch's findings into the shape the online
 * qSearch shows, with the same rules (src/app/qsearch/actions.ts): matches
 * with confidence "low" (comments, documentation, messages) are listed but
 * not counted, and likely secrets on the matched line are hidden.
 */
export function parseUpload(body: unknown): ParsedUpload {
  if (!body || typeof body !== "object") throw new UploadError("The body must be a JSON object.");
  const b = body as Record<string, unknown>;
  if (b.format !== UPLOAD_FORMAT) throw new UploadError(`Unknown format; expected "${UPLOAD_FORMAT}".`);
  if (!Array.isArray(b.findings)) throw new UploadError("findings must be a list.");
  if (b.findings.length > MAX_FINDINGS) {
    throw new UploadError(`At most ${MAX_FINDINGS} findings per scan; send the counted findings first.`, 413);
  }
  const project = text(b.project, 120).trim();
  if (!project) throw new UploadError("project is required.");
  const scannedMs = Date.parse(text(b.scanned_at, 40));
  const scannedAt = Number.isFinite(scannedMs) && scannedMs <= Date.now() + 5 * 60_000
    ? new Date(scannedMs).toISOString()
    : new Date().toISOString();

  const findings = (b.findings as RawFinding[]).map((f) => ({
    algorithm: text(f?.algorithm, 200),
    classification: text(f?.classification, 40),
    risk: text(f?.risk, 20),
    asset: text(f?.asset, 1000),
    evidence: text(f?.source_of_evidence, 1100),
    detail: redactDetail(text(f?.detail, MAX_DETAIL)),
    service: text(f?.cryptographic_service, 120),
    provenance: text(f?.provenance, 120),
    confidence: text(f?.confidence, 20),
  }));
  const counted = findings.filter((f) => f.confidence !== "low");
  const data: ScanData = {
    files_scanned: count(b.files_scanned),
    quantum_vulnerable: counted.filter((f) => f.classification === "quantum-vulnerable").length,
    high_risk: counted.filter((f) => f.risk === "high").length,
    pqc_ready: counted.filter((f) => f.classification === "pqc-ready").length,
    // Key sizes and certificate details are read from the files on the
    // online page; an uploaded scan carries only what qSearch reported.
    findings: findings.map((f) => ({ ...f, keyBits: null, parameterSet: null, keySource: null, certificate: null })),
  };
  return {
    project,
    host: text(b.host, 120) || null,
    source: text(b.source, 40) || "sdk",
    client: text(b.client, 120) || null,
    scanner: text(b.scanner, 120) || null,
    scannedAt,
    data,
  };
}

// ------------------------------------------------------------------ storage

type Row = {
  id: string;
  project: string;
  file_name: string;
  created_at: string;
  files_scanned: number;
  quantum_vulnerable: number;
  high_risk: number;
  pqc_ready: number;
  findings?: ScanData["findings"];
  reports: { source?: string; host?: string | null; client?: string | null; scanner?: string | null; scanned_at?: string } | null;
};

const SUMMARY_COLUMNS = "id, project, file_name, created_at, files_scanned, quantum_vulnerable, high_risk, pqc_ready, reports";

function summaryOf(row: Row): UploadedScanSummary {
  const meta = row.reports ?? {};
  return {
    id: row.id,
    project: row.project,
    host: meta.host ?? null,
    source: meta.source ?? "sdk",
    client: meta.client ?? null,
    scanner: meta.scanner ?? null,
    scannedAt: meta.scanned_at ?? row.created_at,
    uploadedAt: row.created_at,
    filesScanned: row.files_scanned,
    quantumVulnerable: row.quantum_vulnerable,
    highRisk: row.high_risk,
    pqcReady: row.pqc_ready,
  };
}

/** Stores an upload for its owner; returns its id. */
export async function saveUpload(owner: string, upload: ParsedUpload): Promise<string> {
  if (LOCAL) {
    const id = randomUUID();
    const rows = await localRows();
    rows.push({
      id,
      project: upload.project,
      file_name: upload.host ?? upload.project,
      created_at: new Date().toISOString(),
      files_scanned: upload.data.files_scanned,
      quantum_vulnerable: upload.data.quantum_vulnerable,
      high_risk: upload.data.high_risk,
      pqc_ready: upload.data.pqc_ready,
      findings: upload.data.findings,
      reports: { source: upload.source, host: upload.host, client: upload.client, scanner: upload.scanner, scanned_at: upload.scannedAt },
    });
    await saveLocalRows(rows);
    return id;
  }
  const { data, error } = await supabase
    .from(TABLE)
    .insert({
      owner_id: owner,
      project: upload.project,
      // The list shows where a scan came from; there is no uploaded file.
      file_name: upload.host ?? upload.project,
      files_scanned: upload.data.files_scanned,
      quantum_vulnerable: upload.data.quantum_vulnerable,
      high_risk: upload.data.high_risk,
      pqc_ready: upload.data.pqc_ready,
      findings: upload.data.findings,
      reports: {
        source: upload.source,
        host: upload.host,
        client: upload.client,
        scanner: upload.scanner,
        scanned_at: upload.scannedAt,
      },
    })
    .select("id")
    .single();
  if (error || !data) {
    console.error("[uploads] could not store a scan:", error?.message);
    throw new UploadError("The scan could not be stored.", 500);
  }
  return data.id as string;
}

/** The owner's uploaded scans, newest first (no findings). */
export async function listUploads(owner: string, limit = 100): Promise<UploadedScanSummary[]> {
  if (LOCAL) return (await localRows()).reverse().slice(0, limit).map(summaryOf);
  const { data, error } = await supabase
    .from(TABLE)
    .select(SUMMARY_COLUMNS)
    .eq("owner_id", owner)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) {
    console.error("[uploads] could not list scans:", error.message);
    throw new Error("Could not load your scans.");
  }
  return (data as Row[]).map(summaryOf);
}

/** One of the owner's scans with its findings, ready for the results view. */
export async function getUpload(owner: string, id: string): Promise<UploadedScan | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  if (LOCAL) {
    const row = (await localRows()).find((r) => r.id === id);
    return row ? withResult(row) : null;
  }
  const { data, error } = await supabase
    .from(TABLE)
    .select(`${SUMMARY_COLUMNS}, findings`)
    .eq("owner_id", owner)
    .eq("id", id)
    .maybeSingle();
  if (error) {
    console.error("[uploads] could not load a scan:", error.message);
    throw new Error("Could not load this scan.");
  }
  if (!data) return null;
  return withResult(data as Row);
}

function withResult(row: Row): UploadedScan {
  const summary = summaryOf(row);
  return {
    ...summary,
    result: {
      project: row.project,
      files_scanned: row.files_scanned,
      quantum_vulnerable: row.quantum_vulnerable,
      high_risk: row.high_risk,
      pqc_ready: row.pqc_ready,
      findings: row.findings ?? [],
      signed: null,
    },
  };
}

/** Deletes one of the owner's scans. */
export async function deleteUpload(owner: string, id: string): Promise<void> {
  if (LOCAL) {
    await saveLocalRows((await localRows()).filter((r) => r.id !== id));
    return;
  }
  const { error } = await supabase.from(TABLE).delete().eq("owner_id", owner).eq("id", id);
  if (error) {
    console.error("[uploads] could not delete a scan:", error.message);
    throw new Error("Could not delete this scan.");
  }
}
