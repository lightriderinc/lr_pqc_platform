"use client";

import Badge from "@/components/ui/Badge";
import LRButton from "@/components/ui/LRButton";
import {
  EMPTY_REVIEW,
  EMPTY_SYSTEM,
  cleanReview,
  cleanSystem,
  inventoryCsv,
  inventoryJson,
  inventoryRows,
  isPriority,
  missingItems,
  type AddedRow,
  type Exclusion,
  type InventoryRow,
  type Review,
  type SystemDetails,
} from "@/lib/qsearch/inventory";
import { useMemo, useState } from "react";
import { MdAdd } from "react-icons/md";
import AddCryptography from "./inventory/AddCryptography";
import CryptoTable from "./inventory/CryptoTable";
import ExcludeDialog, { type Pending } from "./inventory/ExcludeDialog";
import ExcludedList from "./inventory/ExcludedList";
import InventoryActions from "./inventory/InventoryActions";
import Step from "./inventory/Step";
import SystemDetailsForm, { REQUIRED_FIELDS, fieldId, type SystemForm } from "./inventory/SystemDetailsForm";
import type { ScanResult } from "./ScanConsole";

const toForm = (s: SystemDetails): SystemForm =>
  Object.fromEntries(Object.entries(s).map(([k, v]) => [k, v === null ? "" : String(v)])) as SystemForm;

/** The details checked by missingItems, for the progress count. */
const REQUIRED_DETAILS = 6;

/**
 * The scan as a federal cryptographic inventory (OMB M-23-02): the system
 * details only its owner knows, then each quantum-vulnerable cryptographic
 * system found, reviewed by the owner, then the download.
 */
export default function InventoryExport({ result, at }: { result: ScanResult; at: Date }) {
  const [form, setForm] = useState<SystemForm>(() => toForm(EMPTY_SYSTEM));
  const [review, setReview] = useState<Review>(EMPTY_REVIEW);
  const [includeTests, setIncludeTests] = useState(false);
  const [pending, setPending] = useState<Pending | null>(null);
  const [adding, setAdding] = useState(false);

  const system = useMemo(() => cleanSystem(form), [form]);
  const inv = useMemo(
    () => inventoryRows(result.findings, system, { includeTests, asOf: at, review }),
    [result, system, includeTests, at, review],
  );
  const priority = isPriority(system, at);
  const missing = missingItems(system);
  const stamp = at.toISOString().slice(0, 10);
  const source = `qSearch scan of ${result.project}, ${stamp}`;

  /** Every change goes through cleanReview, so the same limits hold as in the downloads. */
  const changeReview = (next: Review) => setReview(cleanReview(next));

  const onChange = (key: keyof SystemDetails) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  function exclude(reason: Exclusion["reason"], note: string) {
    if (!pending) return;
    changeReview({ ...review, exclusions: [...review.exclusions, { kind: pending.kind, target: pending.target, reason, note }] });
    setPending(null);
  }

  function restore(kind: Exclusion["kind"], target: string) {
    changeReview({ ...review, exclusions: review.exclusions.filter((e) => !(e.kind === kind && e.target === target)) });
  }

  function removeAdded(row: InventoryRow) {
    const index = Number(row.key.slice("added:".length));
    changeReview({ ...review, additions: review.additions.filter((_, i) => i !== index) });
  }

  /** Moves to the first required field still empty. A provider is not needed on premise. */
  function fillIn() {
    const key = REQUIRED_FIELDS.find(
      (k) => !form[k].trim() && !(k === "hostingProvider" && (form.hosting === "On premise" || !form.hosting)),
    );
    const el = key && document.getElementById(fieldId(key));
    if (!el) return;
    el.scrollIntoView({ block: "center", behavior: "smooth" });
    el.focus({ preventScroll: true });
  }

  function add(rows: AddedRow[]) {
    // Rows already in the inventory are not added twice.
    const id = (r: AddedRow) => JSON.stringify([r.algorithm, r.service, r.keyLength, r.source]);
    const have = new Set(review.additions.map(id));
    changeReview({ ...review, additions: [...review.additions, ...rows.filter((r) => !have.has(id(r)))] });
  }

  return (
    <div className="space-y-4">
      <div>
        <p className="text-sm text-gray-600">
          A cryptographic inventory for federal systems, as OMB M-23-02 asks for. The scan fills in the cryptography;
          you add what only you know.
        </p>
        <p className="text-xs text-gray-500">Not an official form. Nothing is stored, so download before you leave.</p>
      </div>

      <Step
        number={1}
        title="About the system"
        hint="M-23-02 items 1 to 3 and 5 to 9."
        done={missing.length === 0}
        status={`${REQUIRED_DETAILS - missing.length} of ${REQUIRED_DETAILS} complete`}
      >
        <SystemDetailsForm form={form} onChange={onChange} />
        <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-gray-100 pt-4 text-sm text-gray-700">
          {priority ? (
            <>
              <Badge variant="high">Priority system</Badge>
              Move key exchange to post-quantum by the end of 2030, and signatures by 2031 (OMB M-26-15).
            </>
          ) : (
            <>
              <Badge variant="context">Standard timeline</Badge>
              Full migration is due by 2035 (OMB M-26-15).
            </>
          )}
        </div>
      </Step>

      <Step
        number={2}
        title="Cryptography to report"
        hint="M-23-02 item 4. Found by the scan; exclude what is not real use, add what the scan cannot see."
        done={false}
        status={`${inv.rows.length} ${inv.rows.length === 1 ? "system" : "systems"}`}
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-700">
              <input type="checkbox" checked={includeTests} onChange={(e) => setIncludeTests(e.target.checked)} />
              Include test files
            </label>
            {!adding && (
              <LRButton variant="secondary-outline" icon={<MdAdd className="text-lg" />} onClick={() => setAdding(true)}>
                Add cryptography
              </LRButton>
            )}
          </div>

          {adding && <AddCryptography onAdd={add} onClose={() => setAdding(false)} />}

          <CryptoTable
            rows={inv.rows}
            onExcludeRow={(r) => setPending({ kind: "row", target: r.key, label: `${r.algorithm}, ${r.service}` })}
            onExcludeFile={(file) => setPending({ kind: "file", target: file, label: `Every finding in ${file}` })}
            onRemove={removeAdded}
          />

          <ExcludedList rows={inv.excluded} onRestore={restore} />
        </div>
      </Step>

      <InventoryActions
        missing={missing}
        fileStem={`inventory-${result.project}-${stamp}`}
        csv={() => inventoryCsv(inv, system, at, source)}
        json={() => inventoryJson(inv, system, at, source)}
        onFill={fillIn}
      />

      <ExcludeDialog pending={pending} onCancel={() => setPending(null)} onConfirm={exclude} />
    </div>
  );
}
