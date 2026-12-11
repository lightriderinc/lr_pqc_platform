// Uploaded scans can hold many findings; allow their pages time to load.
export const maxDuration = 30;

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return children;
}
