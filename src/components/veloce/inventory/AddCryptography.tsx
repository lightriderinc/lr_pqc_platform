"use client";

import LRButton from "@/components/ui/LRButton";
import { ADDABLE_ALGORITHMS, SERVICES, type AddedRow } from "@/lib/qsearch/inventory";
import { useState } from "react";
import { MdAdd, MdClose } from "react-icons/md";
import AutoFill from "../AutoFill";
import Field, { inputClass } from "./Field";

const EMPTY: AddedRow = { algorithm: "RSA", service: "digital signatures", keyLength: "", source: "", note: "" };

/**
 * Cryptography a code scan cannot see, such as sign-in provider keys and
 * server TLS: looked up automatically, or typed in.
 */
export default function AddCryptography({ onAdd, onClose }: { onAdd: (rows: AddedRow[]) => void; onClose: () => void }) {
  const [row, setRow] = useState<AddedRow>(EMPTY);
  const set = (key: keyof AddedRow) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setRow((r) => ({ ...r, [key]: e.target.value }));

  return (
    <div className="default-radius space-y-6 bg-gray-50 p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-medium text-gray-800">Add cryptography the scan cannot see</p>
          <p className="text-sm text-gray-500">Such as your sign-in provider&apos;s keys and your servers&apos; TLS.</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="default-radius cursor-pointer p-1 text-gray-500 hover:bg-gray-100 hover:text-gray-800"
        >
          <MdClose className="text-lg" />
        </button>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-semibold tracking-wide text-gray-500 uppercase">Look it up</p>
        <AutoFill onAdd={onAdd} />
      </div>

      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!row.source.trim()) return;
          onAdd([row]);
          setRow(EMPTY);
        }}
      >
        <p className="text-xs font-semibold tracking-wide text-gray-500 uppercase">Or add by hand</p>
        <div className="grid gap-3 md:grid-cols-3">
          <Field label="Algorithm">
            <select className={inputClass} value={row.algorithm} onChange={set("algorithm")}>
              {ADDABLE_ALGORITHMS.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </Field>
          <Field label="Used for">
            <select className={inputClass} value={row.service} onChange={set("service")}>
              {SERVICES.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </Field>
          <Field label="Key length" optional>
            <input className={inputClass} value={row.keyLength} onChange={set("keyLength")} placeholder="2048 bits, P-256…" maxLength={40} />
          </Field>
          <Field label="Where it is used" className="md:col-span-2" hint="For example: Logto sign-in tokens, or tls://api.example.com:443.">
            <input className={inputClass} value={row.source} onChange={set("source")} maxLength={200} required />
          </Field>
          <Field label="Note" optional>
            <input className={inputClass} value={row.note} onChange={set("note")} maxLength={300} />
          </Field>
        </div>
        <LRButton type="submit" variant="secondary-outline" icon={<MdAdd className="text-lg" />} disabled={!row.source.trim()}>
          Add
        </LRButton>
      </form>
    </div>
  );
}
