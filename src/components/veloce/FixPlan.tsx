"use client";

import CodeBlock from "@/components/ui/CodeBlock";
import DownloadButton from "@/components/ui/DownloadButton";
import {
    FORMATS,
    buildFixPlan,
    fixPlanMarkdown,
    hybridNote,
    needFix,
    places,
    type FixFinding,
    type PlanItem,
} from "@/lib/qsearch/fixes";
import { useEffect, useMemo, useRef, useState } from "react";

/** Locations listed per fix; the rest are counted. */
const MAX_SHOWN = 10;

function Item({ item, focus }: { item: PlanItem; focus?: number }) {
    const { fix, count, locations } = item;
    const ref = useRef<HTMLDetailsElement>(null);

    // Opened from a finding: show this fix.
    useEffect(() => {
        const el = ref.current;
        if (!focus || !el) return;
        el.open = true;
        el.scrollIntoView({ block: "center", behavior: "smooth" });
        el.querySelector("summary")?.focus({ preventScroll: true });
    }, [focus]);

    return (
        <details ref={ref} className="default-radius group border-2 border-gray-50 bg-white">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--brand-primary)]">
                <span className="text-sm font-medium text-gray-800">{fix.title}</span>
                <span className="flex shrink-0 items-center gap-2 text-xs text-gray-500">
                    {places(count, locations)}
                    <span className="transition group-open:rotate-90">›</span>
                </span>
            </summary>
            <div className="space-y-3 border-t border-gray-100 px-4 py-3 text-sm text-gray-700">
                <p>{fix.why}</p>
                {fix.requires && (
                    <p>
                        <span className="font-medium">Requires: </span>
                        {fix.requires}
                    </p>
                )}
                <ol className="list-decimal space-y-1 pl-5">
                    {fix.steps.map((s) => (
                        <li key={s}>{s}</li>
                    ))}
                </ol>
                {fix.code && <CodeBlock label={FORMATS[fix.code.language]?.label ?? fix.code.language} code={fix.code.text} />}
                {fix.verify && (
                    <p>
                        <span className="font-medium">Check it worked: </span>
                        {fix.verify}
                    </p>
                )}
                <div>
                    <p className="font-medium">Where</p>
                    <ul className="mt-1 space-y-0.5 font-mono text-xs text-gray-500">
                        {locations.slice(0, MAX_SHOWN).map((l) => (
                            <li key={l} className="break-all">
                                {l}
                            </li>
                        ))}
                        {locations.length > MAX_SHOWN && <li>and {locations.length - MAX_SHOWN} more</li>}
                    </ul>
                </div>
            </div>
        </details>
    );
}

/**
 * How to fix every finding, in priority order, grouped by the kind of work: fix now,
 * change configuration, migrate code, or plan with vendors and standards.
 */
export default function FixPlan({
    findings,
    at,
    focus,
}: {
    findings: FixFinding[];
    at: Date;
    /** A fix to open and scroll to; `key` changes on every request. */
    focus?: { id: string; key: number } | null;
}) {
    const [testsChosen, setTestsChosen] = useState(false);
    // The request the user last answered with the checkbox; a newer one may turn tests on again.
    const [answered, setAnswered] = useState<number | null>(null);

    // A fix asked for from a test file is only in the plan with test files included.
    const needsTests = useMemo(
        () =>
            !!focus &&
            !buildFixPlan(findings, { includeTests: false, now: at }).groups.some((g) => g.items.some((i) => i.fix.id === focus.id)),
        [findings, at, focus],
    );
    const includeTests = testsChosen || (needsTests && answered !== focus?.key);
    const plan = useMemo(() => buildFixPlan(findings, { includeTests, now: at }), [findings, includeTests, at]);
    const stamp = at.toISOString().slice(0, 10);

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                    <p className="font-medium text-gray-800">{needFix(plan.total)}</p>
                    <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-700">
                        <input
                            type="checkbox"
                            checked={includeTests}
                            onChange={(e) => {
                                setTestsChosen(e.target.checked);
                                setAnswered(focus?.key ?? null);
                            }}
                        />
                        Include test files
                    </label>
                </div>
                {plan.total > 0 && (
                    <DownloadButton
                        label="Fix plan (Markdown)"
                        value={fixPlanMarkdown(plan, `qSearch scan, ${stamp}`)}
                        filename={`fix-plan-${stamp}.md`}
                        mimeType="text/markdown"
                    />
                )}
            </div>
            {plan.hybridParts > 0 && <p className="text-xs text-gray-500">{hybridNote(plan.hybridParts)}</p>}

            {plan.groups.length === 0 ? (
                <p className="text-sm text-gray-500">Nothing to fix: no quantum-vulnerable or broken cryptography in use was found.</p>
            ) : (
                plan.groups.map((g) => (
                    <div key={g.group} className="space-y-2">
                        <h3 className="text-sm font-semibold text-gray-800">{g.label}</h3>
                        <p className="text-sm text-gray-600">{g.intro}</p>
                        {g.items.map((item) => (
                            <Item key={item.fix.id} item={item} focus={focus?.id === item.fix.id ? focus.key : undefined} />
                        ))}
                    </div>
                ))
            )}

            <p className="text-xs text-gray-500">
                Private keys are always listed. Test code examples against your setup before deploying.
            </p>
        </div>
    );
}