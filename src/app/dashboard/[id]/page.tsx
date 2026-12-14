import UploadedScanView from "@/components/dashboard/UploadedScanView";
import WelcomeScreen from "@/components/WelcomeScreen";
import { getSession } from "@/lib/auth/session";
import { getUpload } from "@/lib/qsearch/uploadedScans";
import { notFound } from "next/navigation";

export const metadata = {
  title: "Scan | Light Rider PQC",
};

export default async function UploadedScanPage({ params }: { params: Promise<{ id: string }> }) {
  const { isAuthenticated, claims } = await getSession();
  if (!isAuthenticated || !claims?.sub) return <WelcomeScreen />;

  const { id } = await params;
  // Only the signed-in user's own scans: another user's id is "not found".
  const scan = await getUpload(claims.sub, id);
  if (!scan) notFound();

  return (
    <div className="animate-fade-in-up">
      <UploadedScanView scan={scan} />
    </div>
  );
}
