"use client";

import { useEffect, useState } from "react";

type Row = {
  usage: string;
  classical: string;
  pqc: string;
  standard: string;
};

const ROWS: readonly Row[] = [
  { usage: "Key exchange", classical: "ECDH P-256", pqc: "ML-KEM-768", standard: "FIPS 203" },
  { usage: "Signatures", classical: "RSA-2048", pqc: "ML-DSA-65", standard: "FIPS 204" },
  { usage: "Code signing", classical: "ECDSA P-384", pqc: "SLH-DSA-128s", standard: "FIPS 205" },
];

const FOCUS_MS = 550;
const SETTLE_MS = 900;
const HOLD_MS = 2800;
const RESET_MS = 1200;

/**
 * A small crypto inventory: each classical algorithm is found, then replaced
 * by its NIST post-quantum counterpart, one row at a time, on a loop.
 */
export default function WelcomeMigrationAnimation() {
  const [migrated, setMigrated] = useState(0);
  const [active, setActive] = useState(-1);

  useEffect(() => {
    let cancelled = false;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const wait = (ms: number) =>
      new Promise<void>((resolve) => {
        timers.push(setTimeout(resolve, ms));
      });
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    (async () => {
      if (reducedMotion) {
        // No loop: show the finished, fully migrated state.
        await wait(0);
        if (!cancelled) setMigrated(ROWS.length);
        return;
      }
      await wait(800);
      while (!cancelled) {
        for (let i = 0; i < ROWS.length && !cancelled; i++) {
          setActive(i);
          await wait(FOCUS_MS);
          if (cancelled) return;
          setMigrated(i + 1);
          await wait(SETTLE_MS);
        }
        if (cancelled) return;
        setActive(-1);
        await wait(HOLD_MS);
        if (cancelled) return;
        setMigrated(0);
        await wait(RESET_MS);
      }
    })();

    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
    };
  }, []);

  const done = migrated === ROWS.length;

  return (
    <div className="lr-window">
      <div className="lr-titlebar">
        <span className="lr-dot lr-dot-red" />
        <span className="lr-dot lr-dot-amber" />
        <span className="lr-dot lr-dot-green" />
        <span className="lr-filename">crypto_inventory</span>
        <span className={`lr-summary ${done ? "lr-summary-done" : ""}`}>
          {migrated}/{ROWS.length} quantum-safe
        </span>
      </div>

      <div className="lr-body">
        {ROWS.map((row, i) => {
          const safe = i < migrated;
          return (
            <div
              key={row.usage}
              className={`lr-row ${active === i ? "lr-row-active" : ""}`}
            >
              <span className="lr-usage">{row.usage}</span>
              <span className="lr-algo">
                <span className={`lr-swap lr-old ${safe ? "lr-out" : "lr-in"}`}>
                  {row.classical}
                </span>
                <span className={`lr-swap lr-new ${safe ? "lr-in" : "lr-out-down"}`}>
                  {row.pqc}
                  <span className="lr-std">{row.standard}</span>
                </span>
              </span>
              <span className={`lr-status ${safe ? "lr-status-safe" : ""}`}>
                {safe ? "quantum-safe" : "vulnerable"}
              </span>
            </div>
          );
        })}
      </div>

      <style jsx>{`
        .lr-window {
          width: 100%;
          max-width: 720px;
          border-radius: 10px;
          overflow: hidden;
          background: #0d1117;
          border: 1px solid #21262d;
          font-family:
            var(--font-mono), "SF Mono", "Fira Code", Menlo, Consolas, monospace;
        }
        .lr-titlebar {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 10px 12px;
          background: #161b22;
          border-bottom: 1px solid #21262d;
        }
        .lr-dot {
          width: 10px;
          height: 10px;
          border-radius: 50%;
          display: inline-block;
        }
        .lr-dot-red {
          background: #ff5f56;
        }
        .lr-dot-amber {
          background: #ffbd2e;
        }
        .lr-dot-green {
          background: #27c93f;
        }
        .lr-filename {
          margin-left: 8px;
          font-size: 14px;
          color: #8b949e;
        }
        .lr-summary {
          margin-left: auto;
          font-size: 13px;
          color: #8b949e;
          font-variant-numeric: tabular-nums;
          transition: color 300ms ease;
        }
        .lr-summary-done {
          color: #7ee787;
        }
        .lr-body {
          padding: 18px 16px;
          font-size: 14px;
          color: #c9d1d9;
        }
        .lr-row {
          display: grid;
          grid-template-columns: 9.5em 1fr auto;
          align-items: center;
          gap: 12px;
          padding: 10px 12px;
          border-radius: 6px;
          transition: background-color 250ms ease;
        }
        .lr-row-active {
          background: #161b22;
        }
        .lr-usage {
          color: #8b949e;
        }
        .lr-algo {
          position: relative;
          display: grid;
          overflow: hidden;
        }
        .lr-swap {
          grid-area: 1 / 1;
          white-space: nowrap;
          transition:
            opacity 260ms ease,
            transform 260ms ease;
        }
        .lr-old {
          color: #ff7b72;
        }
        .lr-new {
          color: #7ee787;
        }
        .lr-in {
          opacity: 1;
          transform: translateY(0);
        }
        .lr-out {
          opacity: 0;
          transform: translateY(-6px);
        }
        .lr-out-down {
          opacity: 0;
          transform: translateY(6px);
        }
        .lr-std {
          margin-left: 10px;
          font-size: 12px;
          color: #6e7681;
        }
        .lr-status {
          font-size: 12px;
          padding: 2px 8px;
          border-radius: 999px;
          color: #ff7b72;
          background: rgba(255, 123, 114, 0.1);
          border: 1px solid rgba(255, 123, 114, 0.3);
          transition:
            color 260ms ease,
            background-color 260ms ease,
            border-color 260ms ease;
        }
        .lr-status-safe {
          color: #7ee787;
          background: rgba(126, 231, 135, 0.1);
          border-color: rgba(126, 231, 135, 0.3);
        }

        @media (min-width: 640px) {
          .lr-body {
            padding: 22px 18px;
            font-size: 16px;
          }
        }
        @media (max-width: 479px) {
          .lr-row {
            grid-template-columns: 1fr auto;
          }
          .lr-usage {
            grid-column: 1 / -1;
            font-size: 12px;
          }
          .lr-std {
            display: none;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .lr-row,
          .lr-swap,
          .lr-status,
          .lr-summary {
            transition: none;
          }
        }
      `}</style>
    </div>
  );
}
