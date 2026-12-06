import React, { useMemo, useState } from 'react';
import { GRADE_POINTS } from '../../data/cseData';
import { ChevronDown, Target } from '../Icons';

// Ascending list of distinct grade steps (A+ and A are both 4.0, so skip A+)
const GRADE_STEPS = Object.entries(GRADE_POINTS)
    .filter(([g]) => g !== 'A+')
    .reverse();

const WHAT_IF_GRADES = Object.keys(GRADE_POINTS);

export default function CgpaPlanner({ gpaCredits, qualityPoints, semesters, completed }) {
    const [target, setTarget] = useState('3.50');
    const [semChoice, setSemChoice] = useState('all');
    const [whatIfGrade, setWhatIfGrade] = useState('A-');

    // Credits that have no grade yet, per semester
    const { perSemester, remaining } = useMemo(() => {
        const rows = semesters
            .map((s) => ({
                id: String(s.id),
                label: s.label,
                credits: s.courses
                    .filter((c) => c.credits > 0 && !completed[c.code])
                    .reduce((sum, c) => sum + c.credits, 0),
            }))
            .filter((r) => r.credits > 0);
        return { perSemester: rows, remaining: rows.reduce((sum, r) => sum + r.credits, 0) };
    }, [semesters, completed]);

    const current = gpaCredits > 0 ? qualityPoints / gpaCredits : 0;
    const totalAfter = gpaCredits + remaining;

    const targetNum = parseFloat(target);
    const targetValid = !Number.isNaN(targetNum) && targetNum >= 0 && targetNum <= 4;

    let goalMessage = null;
    let requiredAvg = null;
    let neededLetter = null;
    if (remaining === 0) {
        goalMessage = 'You have no ungraded credit courses left, so your CGPA is final.';
    } else if (!targetValid) {
        goalMessage = 'Enter a target between 0.00 and 4.00.';
    } else {
        requiredAvg = (targetNum * totalAfter - qualityPoints) / remaining;
        if (requiredAvg > 4 + 1e-9) {
            goalMessage = 'Not reachable, even with straight A grades in every remaining course.';
        } else if (requiredAvg <= 0) {
            goalMessage = 'Already secured. Even failing everything left would not drop you below this target.';
        } else {
            neededLetter = (GRADE_STEPS.find(([, pts]) => pts >= requiredAvg - 1e-9) || ['A'])[0];
        }
    }

    const maxCgpa = totalAfter > 0 ? (qualityPoints + 4 * remaining) / totalAfter : 0;
    const minCgpa = totalAfter > 0 ? qualityPoints / totalAfter : 0;

    // What-if
    const whatIfCredits =
        semChoice === 'all'
            ? remaining
            : perSemester.find((r) => r.id === semChoice)?.credits || 0;
    const projected =
        gpaCredits + whatIfCredits > 0
            ? (qualityPoints + GRADE_POINTS[whatIfGrade] * whatIfCredits) / (gpaCredits + whatIfCredits)
            : 0;
    const delta = projected - current;

    return (
        <details className="group bg-base-100/90 border border-base-300 rounded-2xl shadow-xs print:hidden fade-up">
            <summary className="flex items-center justify-between gap-3 px-5 py-4 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                <span className="flex items-center gap-3">
                    <span className="flex items-center justify-center w-9 h-9 rounded-xl bg-primary/15 text-primary">
                        <Target className="w-5 h-5" />
                    </span>
                    <span>
                        <span className="block font-bold leading-tight">CGPA Planner</span>
                        <span className="block text-xs text-base-content/60">
                            Find the grades you need for a target CGPA, or try a what-if.
                        </span>
                    </span>
                </span>
                <ChevronDown className="w-5 h-5 text-base-content/60 transition-transform group-open:rotate-180" />
            </summary>

            <div className="px-5 pb-5 grid gap-4 lg:grid-cols-2">
                {/* Goal */}
                <div className="rounded-xl border border-base-300 bg-base-200/40 p-4 space-y-3">
                    <h3 className="text-sm font-semibold">Reach a target CGPA</h3>
                    <label className="flex items-center gap-3 text-sm">
                        <span className="text-base-content/70">Target</span>
                        <input
                            type="number"
                            min="0"
                            max="4"
                            step="0.05"
                            value={target}
                            onChange={(e) => setTarget(e.target.value)}
                            className="input input-sm w-28 font-mono"
                            aria-label="Target CGPA"
                        />
                    </label>

                    {neededLetter ? (
                        <div className="space-y-1">
                            <p className="text-sm text-base-content/70">
                                You need an average of
                            </p>
                            <p className="font-mono text-3xl font-bold text-primary">
                                {requiredAvg.toFixed(2)}{' '}
                                <span className="text-lg text-base-content/70">(about {neededLetter})</span>
                            </p>
                            <p className="text-xs text-base-content/60">
                                across your remaining {remaining} credits.
                            </p>
                        </div>
                    ) : (
                        <p className="text-sm text-base-content/75">{goalMessage}</p>
                    )}

                    <div className="text-xs text-base-content/60 pt-2 border-t border-base-300">
                        Possible final CGPA range:{' '}
                        <span className="font-mono font-semibold text-base-content">
                            {minCgpa.toFixed(2)} – {maxCgpa.toFixed(2)}
                        </span>
                    </div>
                </div>

                {/* What-if */}
                <div className="rounded-xl border border-base-300 bg-base-200/40 p-4 space-y-3">
                    <h3 className="text-sm font-semibold">What if I get…</h3>
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                        <select
                            value={whatIfGrade}
                            onChange={(e) => setWhatIfGrade(e.target.value)}
                            className="select select-sm w-24 font-mono"
                            aria-label="Hypothetical grade"
                        >
                            {WHAT_IF_GRADES.map((g) => (
                                <option key={g} value={g}>{g}</option>
                            ))}
                        </select>
                        <span className="text-base-content/70">in</span>
                        <select
                            value={semChoice}
                            onChange={(e) => setSemChoice(e.target.value)}
                            className="select select-sm w-auto"
                            aria-label="Which courses"
                        >
                            <option value="all">all remaining courses</option>
                            {perSemester.map((r) => (
                                <option key={r.id} value={r.id}>
                                    {r.label} ({r.credits} Cr)
                                </option>
                            ))}
                        </select>
                    </div>

                    {whatIfCredits > 0 ? (
                        <div className="space-y-1">
                            <p className="text-sm text-base-content/70">Your CGPA would become</p>
                            <p className="font-mono text-3xl font-bold">
                                {projected.toFixed(2)}{' '}
                                <span
                                    className={`text-base font-semibold ${delta >= 0 ? 'text-success' : 'text-error'}`}
                                >
                                    {delta >= 0 ? '▲' : '▼'} {Math.abs(delta).toFixed(2)}
                                </span>
                            </p>
                            <p className="text-xs text-base-content/60">
                                Currently {current.toFixed(2)} · counts {whatIfCredits} ungraded credits.
                            </p>
                        </div>
                    ) : (
                        <p className="text-sm text-base-content/75">
                            Nothing left to grade in that selection.
                        </p>
                    )}
                </div>
            </div>
        </details>
    );
}