"use client";

import { FIPS_199, HOSTING, SOFTWARE_TYPES, type SystemDetails } from "@/lib/qsearch/inventory";
import type { ChangeEvent, ReactNode } from "react";
import Field, { inputClass } from "./Field";

/** The DOM id of a field, so the download bar can take the user to it. */
export const fieldId = (key: keyof SystemDetails) => `inventory-${key}`;

/** Required fields in form order, to find the first one still empty. */
export const REQUIRED_FIELDS: (keyof SystemDetails)[] = [
  "fismaId",
  "fips199",
  "softwareType",
  "vendor",
  "operatingSystems",
  "hosting",
  "hostingProvider",
  "dataTypes",
  "protectYears",
];

/** Form values as typed; cleaned with cleanSystem before use. */
export type SystemForm = Record<keyof SystemDetails, string>;

type Change = (key: keyof SystemDetails) => (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void;

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="space-y-4">
      <legend className="mb-3 text-xs font-semibold tracking-wide text-gray-500 uppercase">{title}</legend>
      <div className="grid gap-4 md:grid-cols-3">{children}</div>
    </fieldset>
  );
}

/** The system details only its owner knows: M-23-02 items 1 to 3 and 5 to 9. */
export default function SystemDetailsForm({ form, onChange }: { form: SystemForm; onChange: Change }) {
  return (
    <div className="space-y-8">
      <p className="text-xs text-gray-500">
        <span className="text-red-600" aria-hidden="true">
          *
        </span>{" "}
        Required for a complete inventory
      </p>
      <Group title="Identification">
        <Field label="FISMA system identifier" item="1" required hint="An identifier, not a name that reveals what the system does.">
          <input className={inputClass} id={fieldId("fismaId")} value={form.fismaId} onChange={onChange("fismaId")} maxLength={64} />
        </Field>
        <Field label="FIPS 199 categorization" item="2" required>
          <select className={inputClass} id={fieldId("fips199")} value={form.fips199} onChange={onChange("fips199")}>
            <option value="">Choose</option>
            {FIPS_199.map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </Field>
        <Field label="HVA identifier" item="3" optional hint="Only for a High Value Asset.">
          <input className={inputClass} value={form.hvaId} onChange={onChange("hvaId")} maxLength={64} />
        </Field>
      </Group>

      <Group title="Software and hosting">
        <Field label="Software package" item="5" required>
          <div className="flex gap-2">
            <select
              className={`${inputClass} max-w-28`}
              id={fieldId("softwareType")}
              value={form.softwareType}
              onChange={onChange("softwareType")}
              aria-label="Software type"
            >
              <option value="">Type</option>
              {SOFTWARE_TYPES.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
            <input
              className={inputClass}
              id={fieldId("vendor")}
              value={form.vendor}
              onChange={onChange("vendor")}
              placeholder="Vendor or developer"
              aria-label="Vendor or developer"
              maxLength={120}
            />
          </div>
        </Field>
        <Field label="Operating systems" item="6" required hint="With versions, such as Ubuntu 22.04.">
          <input className={inputClass} id={fieldId("operatingSystems")} value={form.operatingSystems} onChange={onChange("operatingSystems")} maxLength={200} />
        </Field>
        <Field label="Hosting" item="7" required>
          <div className="flex gap-2">
            <select
              className={`${inputClass} max-w-40`}
              id={fieldId("hosting")}
              value={form.hosting}
              onChange={onChange("hosting")}
              aria-label="Hosting type"
            >
              <option value="">Choose</option>
              {HOSTING.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
            <input
              className={inputClass}
              id={fieldId("hostingProvider")}
              value={form.hostingProvider}
              onChange={onChange("hostingProvider")}
              placeholder="Provider"
              aria-label="Hosting provider"
              disabled={form.hosting === "On premise"}
              maxLength={120}
            />
          </div>
        </Field>
      </Group>

      <Group title="Data">
        <Field label="Data types" item="8" required hint="The kinds of records the system holds.">
          <input className={inputClass} id={fieldId("dataTypes")} value={form.dataTypes} onChange={onChange("dataTypes")} maxLength={300} />
        </Field>
        <Field label="Years the data must stay secret" item="8" required hint="Still sensitive in 2030 or later makes this a priority system.">
          <input
            className={inputClass}
            type="number"
            min={0}
            max={100}
            id={fieldId("protectYears")}
            value={form.protectYears}
            onChange={onChange("protectYears")}
          />
        </Field>
        <Field label="Notes" item="9" optional>
          <input className={inputClass} value={form.notes} onChange={onChange("notes")} maxLength={1000} />
        </Field>
      </Group>
    </div>
  );
}
