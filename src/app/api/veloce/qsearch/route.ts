import { NextResponse } from "next/server";
import { gunzipSync } from "node:zlib";
import {
  API_KEY_RE,
  UploadError,
  parseUpload,
  resolveKeyOwner,
  saveUpload,
} from "@/lib/qsearch/uploadedScans";

export const dynamic = "force-dynamic";

/** The hosting platform rejects request bodies over 4.5 MB; scans are sent gzip-compressed. */
const MAX_BODY = 4 * 1024 * 1024;
const MAX_UNZIPPED = 64 * 1024 * 1024;

/** Uploads per user per hour. Kept in memory, per server instance. */
const UPLOADS_PER_HOUR = 60;
const recent = new Map<string, number[]>();

function rateLimited(owner: string): boolean {
  const now = Date.now();
  const times = (recent.get(owner) ?? []).filter((t) => now - t < 3_600_000);
  if (times.length >= UPLOADS_PER_HOUR) return true;
  times.push(now);
  recent.set(owner, times);
  return false;
}

const fail = (status: number, error: string) => NextResponse.json({ ok: false, error }, { status });

/**
 * POST /api/veloce/qsearch   (Authorization: Bearer lr_live_...)
 *
 * A qSearch scan from Veloce Desktop or the SDK, stored under the owner of the
 * Light Rider API key and shown on their Dashboard. The body is JSON in the
 * format "lightrider-qsearch-upload/1" (see src/lib/qsearch/uploadedScans.ts),
 * optionally with Content-Encoding: gzip.
 *
 * POST /api/veloce/qsearch?check=1 checks the key only and stores nothing.
 *
 * 201 { ok, id, url }   200 { ok, check: true }   400/413 bad upload
 * 401 missing or unknown key   429 too many uploads   503 key check unavailable
 */
export async function POST(request: Request) {
  const key = (request.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
  if (!API_KEY_RE.test(key)) return fail(401, "Send your Light Rider API key: Authorization: Bearer lr_live_...");

  try {
    const owner = await resolveKeyOwner(key);
    if (!owner) return fail(401, "This API key is not valid. It may have been rotated or revoked.");

    const url = new URL(request.url);
    if (url.searchParams.get("check") === "1") return NextResponse.json({ ok: true, check: true });

    if (rateLimited(owner)) return fail(429, `At most ${UPLOADS_PER_HOUR} uploads an hour.`);

    const declared = Number(request.headers.get("content-length") ?? "0");
    if (declared > MAX_BODY) return fail(413, "The upload is too large; send it gzip-compressed.");
    const raw = Buffer.from(await request.arrayBuffer());
    if (raw.length > MAX_BODY) return fail(413, "The upload is too large; send it gzip-compressed.");

    let jsonText: string;
    if ((request.headers.get("content-encoding") ?? "").toLowerCase() === "gzip") {
      try {
        jsonText = gunzipSync(raw, { maxOutputLength: MAX_UNZIPPED }).toString("utf8");
      } catch {
        return fail(400, "The body is not valid gzip, or it unpacks to more than 64 MB.");
      }
    } else {
      jsonText = raw.toString("utf8");
    }
    let body: unknown;
    try {
      body = JSON.parse(jsonText);
    } catch {
      return fail(400, "The body is not valid JSON.");
    }

    const upload = parseUpload(body);
    const id = await saveUpload(owner, upload);
    return NextResponse.json({ ok: true, id, url: new URL(`/dashboard/${id}`, url.origin).toString() }, { status: 201 });
  } catch (err) {
    if (err instanceof UploadError) return fail(err.status, err.message);
    console.error("[uploads] upload failed:", err);
    return fail(500, "The scan could not be stored.");
  }
}
