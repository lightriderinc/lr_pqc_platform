import Link from "next/link";
import { IconType } from "react-icons";
import { MdArrowOutward } from "react-icons/md";

interface WelcomePageCardProps {
  href: string;
  title: string;
  wide?: boolean;
  icon: IconType;
  external?: boolean;
  description?: string;
}

export default function WelcomePageCard({
  href,
  title,
  wide,
  icon: Icon,
  external,
  description,
}: WelcomePageCardProps) {
  return (
    <Link
      href={href}
      className={`flex ${wide ? "w-full" : "w-64"}`}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
    >
      <div
        className={`flex ${wide ? "flex-row items-start gap-5" : "flex-col gap-3"} h-full w-full bg-gray-100 p-5 border border-gray-100 default-radius card-hover-primary group`}
      >
        <Icon className="text-5xl shrink-0 text-gray-200 group-hover:text-[var(--brand-tertiary)] transition duration-150" />
        <div className="flex flex-col gap-3">
          <h3 className="flex items-center gap-1 text-md font-medium">
            {title} {external && <MdArrowOutward />}
          </h3>
          {description && (
            <p className="text-sm text-gray-500">{description}</p>
          )}
        </div>
      </div>
    </Link>
  );
}
