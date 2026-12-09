import { handleSignIn } from "@/app/actions/auth";
import { BiSolidCoin } from "react-icons/bi";
import { MdAccountCircle, MdGroupAdd, MdHistory } from "react-icons/md";
import { RiLockPasswordFill } from "react-icons/ri";
import SidebarNavGroup from "./SidebarNavGroup";
import SidebarNavItem from "./SidebarNavItem";

// Secondary-sidebar navigation for /settings routes (also reused inside the
// header's account dropdown and the mobile drawer).
export default function SidebarGroupSettings({
  onNavigate,
  isAuthenticated,
}: {
  onNavigate?: () => void;
  isAuthenticated: boolean;
}) {
  return (
    <>
      <SidebarNavGroup label="Settings">
        {isAuthenticated ? (
          <>
            <SidebarNavItem
              name="Account"
              href="/settings/account"
              icon={MdAccountCircle}
              onNavigate={onNavigate}
            />
            <SidebarNavItem
              name="API Keys"
              href="https://cloud.lightriderinc.com/settings/api-keys"
              icon={RiLockPasswordFill}
              external
              onNavigate={onNavigate}
            />
          </>
        ) : (
          <p className="mt-3 text-sm text-gray-600 px-2">
            <button
              type="button"
              onClick={() => handleSignIn()}
              className="brand-link cursor-pointer"
            >
              Log in
            </button>{" "}
            to access account settings.
          </p>
        )}
      </SidebarNavGroup>
      {isAuthenticated && (
        <SidebarNavGroup label="Billing & Credits">
          <SidebarNavItem
            name="Manage Credits"
            href="https://cloud.lightriderinc.com/settings/manage-credits"
            icon={BiSolidCoin}
            external
            onNavigate={onNavigate}
          />
          <SidebarNavItem
            name="Payment & History"
            href="https://cloud.lightriderinc.com/settings/payment-and-history"
            icon={MdHistory}
            external
            onNavigate={onNavigate}
          />
          <SidebarNavItem
            name="Rewards"
            external
            href="https://cloud.lightriderinc.com/settings/rewards"
            icon={MdGroupAdd}
            onNavigate={onNavigate}
          />
        </SidebarNavGroup>
      )}
    </>
  );
}
