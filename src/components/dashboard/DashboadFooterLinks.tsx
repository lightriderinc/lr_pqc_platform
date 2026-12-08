import Link from "next/link";
import { MdArrowOutward } from "react-icons/md";

export default function DashboardFooterLinks() {
  return (
    <div className="flex flex-row gap-3 xl:bg-white xl:px-3 xl:py-2">
      <Link
        className="inline-flex items-center gap-1 text-xs text-gray-700 hover:text-gray-500"
        target="_blank"
        rel="noopener noreferrer"
        href="https://www.lightriderinc.com/platform-feedback"
      >
        Send feedback <MdArrowOutward />
      </Link>
      <Link
        className="inline-flex items-center gap-1 text-xs text-gray-700 hover:text-gray-500"
        target="_blank"
        rel="noopener noreferrer"
        href="https://cloud.lightriderinc.com/legal/privacy"
      >
        Privacy policy <MdArrowOutward />
      </Link>
      <Link
        className="inline-flex items-center gap-1 text-xs text-gray-700 hover:text-gray-500"
        target="_blank"
        rel="noopener noreferrer"
        href="https://cloud.lightriderinc.com/legal/terms"
      >
        Terms of Use <MdArrowOutward />
      </Link>
    </div>
  );
}
