import type { ReactNode } from "react";
import { MdCheck } from "react-icons/md";

/** One numbered part of the inventory, with its progress at the right. */
export default function Step({
  number,
  title,
  hint,
  done,
  status,
  children,
}: {
  number: number;
  title: string;
  hint?: string;
  /** Shows a check in place of the number. */
  done: boolean;
  /** Short progress text, such as "4 of 6 complete". */
  status?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={`inventory-step-${number}`} className="default-radius border-2 border-gray-50 bg-white p-4 sm:p-6">
      <div className="flex flex-wrap items-start gap-x-3 gap-y-2">
        <span
          aria-hidden="true"
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
            done ? "bg-green-500 text-white" : "bg-gray-100 text-gray-700"
          }`}
        >
          {done ? <MdCheck /> : number}
        </span>
        <div className="min-w-0 flex-1">
          <h3 id={`inventory-step-${number}`} className="font-semibold text-gray-800">
            {title}
          </h3>
          {hint && <p className="text-sm text-gray-500">{hint}</p>}
        </div>
        {status && <div className="text-sm text-gray-500">{status}</div>}
      </div>
      <div className="mt-5 sm:pl-10">{children}</div>
    </section>
  );
}
