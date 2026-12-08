"use client";

import { useState, type ComponentType } from "react";
import { MdEdit, MdFactCheck, MdGroups, MdLock, MdSpeed, MdVpnKey, MdWifiTethering } from "react-icons/md";
import ApplicationCard from "./ApplicationCard";
import HarvestModal from "./HarvestModal";
import InteropModal from "./InteropModal";
import JwtInspectorModal from "./JwtInspectorModal";
import KeySplitModal from "./KeySplitModal";
import QuantumSignerModal from "./QuantumSignerModal";
import QuantumVaultModal from "./QuantumVaultModal";
import SpeedTestModal from "./SpeedTestModal";

type AppId = "vault" | "signer" | "keysplit" | "jwt" | "speed" | "harvest" | "vectors";

type App = {
  id: AppId;
  title: string;
  description: string;
  icon: ComponentType<{ className?: string }>;
  Modal: ComponentType<{ onClose: () => void }>;
};

type Section = {
  title: string;
  description: string;
  apps: App[];
};

const SECTIONS: Section[] = [
  {
    title: "Demos",
    description: "See post-quantum cryptography in action.",
    apps: [
      {
        id: "vault",
        title: "Quantum Vault",
        description: "Encrypts a secret using ML-KEM-768 and AES-256-GCM.",
        icon: MdLock,
        Modal: QuantumVaultModal,
      },
      {
        id: "signer",
        title: "Quantum-Safe Signer",
        description: "Signs any text with ML-DSA-65.",
        icon: MdEdit,
        Modal: QuantumSignerModal,
      },
      {
        id: "harvest",
        title: "Harvest Now, Decrypt Later",
        description: "Record a key exchange. Attack the recording. Check what breaks.",
        icon: MdWifiTethering,
        Modal: HarvestModal,
      },
    ],
  },
  {
    title: "Tools",
    description: "Put post-quantum cryptography to work.",
    apps: [
      {
        id: "keysplit",
        title: "Secret Split",
        description: "Lock a secret so that several people must work together to open it.",
        icon: MdGroups,
        Modal: KeySplitModal,
      },
      {
        id: "jwt",
        title: "Quantum-Aware JWT Inspector",
        description: "Paste a login token. See if a quantum computer could forge it.",
        icon: MdVpnKey,
        Modal: JwtInspectorModal,
      },
      {
        id: "speed",
        title: "PQC Speed Test",
        description: "Benchmark post-quantum algorithms on this device.",
        icon: MdSpeed,
        Modal: SpeedTestModal,
      },
      {
        id: "vectors",
        title: "PQC Compatibility Check",
        description: "Run NIST's official test vectors.",
        icon: MdFactCheck,
        Modal: InteropModal,
      },
    ],
  },
];

export default function ApplicationsGrid() {
  const [openModal, setOpenModal] = useState<AppId | null>(null);

  const OpenModal = SECTIONS.flatMap((s) => s.apps).find((a) => a.id === openModal)?.Modal;

  return (
    <>
      <div className="mt-12 flex flex-col gap-10">
        {SECTIONS.map((section) => (
          <section key={section.title} aria-labelledby={`apps-${section.title}`}>
            <div className="mb-4">
              <h2 id={`apps-${section.title}`} className="text-xl font-semibold text-gray-600">
                {section.title}
              </h2>
              <p className="text-sm text-gray-600">{section.description}</p>
            </div>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {section.apps.map((app) => (
                <ApplicationCard
                  key={app.id}
                  title={app.title}
                  description={app.description}
                  icon={app.icon}
                  onClick={() => setOpenModal(app.id)}
                />
              ))}
            </div>
          </section>
        ))}
      </div>

      {OpenModal && <OpenModal onClose={() => setOpenModal(null)} />}
    </>
  );
}
