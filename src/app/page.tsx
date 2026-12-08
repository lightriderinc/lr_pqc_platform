import DashboardFooterLinks from "@/components/dashboard/DashboadFooterLinks";
import WelcomePage from "@/components/WelcomePage";
import { getSession } from "@/lib/auth/session";
import Image from "next/image";
import { redirect } from "next/navigation";

// Dashboard shell — Veloce's FIPS/PQC runtime view. Empty boxes/cards/modal
// awaiting live agent data.
export default async function Home() {
  const { isAuthenticated } = await getSession();

  if (isAuthenticated) {
    redirect("/qsearch");
  } else {
    return (
      <div className="flex flex-col h-full justify-between animate-fade-in-up">
        <Image
          src="/LR-grid-bg.svg"
          alt=""
          aria-hidden="true"
          width={3815}
          height={2770}
          className="pointer-events-none select-none hidden xl:block absolute right-0 top-14 -z-10 h-full min-h-[800px] w-auto opacity-75"
        />

        <WelcomePage />

        <div className="flex flex-row gap-3 w-full justify-end pt-6 pb-2">
          <DashboardFooterLinks />
        </div>
      </div>
    );
  }
}
