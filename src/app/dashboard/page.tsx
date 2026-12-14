import UploadedScansList from "@/components/dashboard/UploadedScansList";
import WelcomeScreen from "@/components/WelcomeScreen";
import { getSession } from "@/lib/auth/session";
import { listUploads, type UploadedScanSummary } from "@/lib/qsearch/uploadedScans";

export const metadata = {
  title: "Dashboard | Light Rider PQC",
};

export default async function DashboardPage() {
  const { isAuthenticated, claims } = await getSession();
  if (!isAuthenticated || !claims?.sub) return <WelcomeScreen />;

  let scans: UploadedScanSummary[] = [];
  let error: string | null = null;
  try {
    scans = await listUploads(claims.sub);
  } catch (err) {
    error = err instanceof Error ? err.message : "Could not load your scans.";
  }

  return (
    <div className="animate-fade-in-up">
      <h1 className="text-2xl font-semibold text-gray-700">Dashboard</h1>
      <p className="text-sm text-gray-600">Scans sent from Veloce Desktop and the SDK with your Light Rider API key.</p>
      <div className="mt-8">
        <UploadedScansList scans={scans} error={error} />
      </div>
    </div>
  );
}
