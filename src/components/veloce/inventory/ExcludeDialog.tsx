"use client";

import LRButton from "@/components/ui/LRButton";
import Modal from "@/components/ui/Modal";
import { EXCLUDE_REASONS, type Exclusion } from "@/lib/qsearch/inventory";
import { useState } from "react";
import Field, { inputClass } from "./Field";

/** A row or file to set aside, waiting for its reason. */
export type Pending = { kind: Exclusion["kind"]; target: string; label: string };

/** Asks why something is left out of the inventory. The reason goes into the download. */
export default function ExcludeDialog({
  pending,
  onCancel,
  onConfirm,
}: {
  pending: Pending | null;
  onCancel: () => void;
  onConfirm: (reason: Exclusion["reason"], note: string) => void;
}) {
  return (
    <Modal
      open={!!pending}
      onClose={onCancel}
      eyebrow="Exclude from the inventory"
      title={pending?.label ?? ""}
    >
      {/* Keyed so each request starts with a fresh reason. */}
      {pending && <Form key={`${pending.kind}:${pending.target}`} onCancel={onCancel} onConfirm={onConfirm} />}
    </Modal>
  );
}

function Form({
  onCancel,
  onConfirm,
}: {
  onCancel: () => void;
  onConfirm: (reason: Exclusion["reason"], note: string) => void;
}) {
  const [reason, setReason] = useState<Exclusion["reason"]>(EXCLUDE_REASONS[0]);
  const [note, setNote] = useState("");

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        onConfirm(reason, note);
      }}
    >
      <Field label="Reason">
        <select className={inputClass} value={reason} onChange={(e) => setReason(e.target.value as Exclusion["reason"])}>
          {EXCLUDE_REASONS.map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </Field>
      <Field label="Note" optional>
        <input className={inputClass} value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} />
      </Field>
      <p className="text-xs text-gray-500">Excluded rows stay in the download with this reason, and can be restored.</p>
      <div className="flex justify-end gap-2">
        <LRButton type="button" variant="secondary-outline" onClick={onCancel}>
          Cancel
        </LRButton>
        <LRButton type="submit">Exclude</LRButton>
      </div>
    </form>
  );
}
