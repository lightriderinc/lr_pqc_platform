"use server";

import { getSession } from "@/lib/auth/session";
import { deleteUpload } from "@/lib/qsearch/uploadedScans";
import { revalidatePath } from "next/cache";

/** Deletes one of the signed-in user's uploaded scans. */
export async function deleteUploadedScan(id: string): Promise<{ ok: boolean; error?: string }> {
  const { isAuthenticated, claims } = await getSession();
  const owner = isAuthenticated && claims?.sub ? claims.sub : null;
  if (!owner) return { ok: false, error: "Your session has ended. Sign in again." };
  try {
    await deleteUpload(owner, id);
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Could not delete this scan." };
  }
  revalidatePath("/dashboard");
  return { ok: true };
}
