import DashboardFooterLinks from "@/components/dashboard/DashboadFooterLinks";
import WelcomePage from "@/components/WelcomePage";
import Image from "next/image";

// Signed-out landing: background grid, welcome content and footer links.
export default function WelcomeScreen() {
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
