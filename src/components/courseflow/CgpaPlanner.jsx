import React, { useMemo, useState } from 'react';
import { GRADE_POINTS } from '../../data/cseData';
import { getCourseMeta, getDifficultyLabel } from '../../data/courseMeta';
import { ChevronDown, Target } from '../Icons';

const GRADE_STEPS = Object.entries(GRADE_POINTS)
    .filter(([g]) => g !== 'A+')
    .reverse();

const WHAT_IF_GRADES = Object.keys(GRADE_POINTS);

const TABS = [
    { id: 'current', label: 'Current Sem & Probable CG' },
    { id: 'goal', label: 'Goal & What-If' },
    { id: 'predict', label: 'Final CGPA Predictor' },
    { id: 'retake', label: 'Retake Advisor' },
    { id: 'schedule', label: 'Balanced Semester' },
];

export default function CgpaPlanner({
    gpaCredits,
    qualityPoints,
    semesters,
    completed,
    currentCourses = {},
    onToggleCurrent,
    onProbableGradeChange,
    genEdSelections = {},
    electiveSelections = {},
}) {
    const [activeTab, setActiveTab] = useState('current');
    const [target, setTarget] = useState('3.50');
    const [semChoice, setSemChoice] = useState('all');
    const [whatIfGrade, setWhatIfGrade] = useState('A-');
    const [retakeTargetGrade, setRetakeTargetGrade] = useState('A');
    const [desiredCoursesCount, setDesiredCoursesCount] = useState(4);
    const [courseToAdd, setCourseToAdd] = useState('');

    // Flatten courses with resolved picked code/title + difficulty & lab metadata
    const enrichedCourses = useMemo(() => {
        const pickedMap = {};
        Object.entries(genEdSelections).forEach(([slot, v]) => {
            if (v?.code) pickedMap[v.code] = slot;
        });
        Object.entries(electiveSelections).forEach(([slot, v]) => {
            if (v?.code) pickedMap[v.code] = slot;
        });

        const isPassed = (code) => {
            const g = completed[code];
            if (g && g !== 'F') return true;
            const slot = pickedMap[code];
            return Boolean(slot && completed[slot] && completed[slot] !== 'F');
        };

        return semesters.flatMap((sem) =>
            sem.courses.map((c) => {
                const pickedCode =
                    electiveSelections[c.code]?.code || genEdSelections[c.code]?.code || '';
                const displayCode = pickedCode || c.code;
                const displayTitle = electiveSelections[c.code]?.title || c.title;
                const meta = getCourseMeta(c, pickedCode);
                const grade = completed[c.code] || '';
                const passed = Boolean(grade && grade !== 'F');
                const locked = !passed && c.hp.some((reqCode) => !isPassed(reqCode));
                const needsSlotPick = (c.isGenEdSlot || c.isElectiveSlot) && !pickedCode;

                return {
                    ...c,
                    semesterId: sem.id,
                    semesterLabel: sem.label,
                    displayCode,
                    displayTitle,
                    difficulty: meta.difficulty,
                    hasLab: meta.hasLab,
                    grade,
                    passed,
                    locked,
                    needsSlotPick,
                    isCurrent: Boolean(currentCourses[c.code]),
                    probableGrade: currentCourses[c.code] || 'A-',
                };
            })
        );
    }, [semesters, completed, currentCourses, genEdSelections, electiveSelections]);

    // --- 0. Current Semester & Probable CGPA ---
    const currentSemStats = useMemo(() => {
        const activeList = enrichedCourses.filter((c) => c.isCurrent);
        const eligibleToAdd = enrichedCourses.filter(
            (c) => !c.isCurrent && !c.grade && !c.locked && !c.isMilestone && !c.needsSlotPick
        );

        let curCredits = 0;
        let curQualityPts = 0;
        let curLabs = 0;

        activeList.forEach((c) => {
            if (c.hasLab) curLabs += 1;
            if (c.credits > 0 && GRADE_POINTS[c.probableGrade] !== undefined) {
                curCredits += c.credits;
                curQualityPts += c.credits * GRADE_POINTS[c.probableGrade];
            }
        });

        const semGpa = curCredits > 0 ? curQualityPts / curCredits : 0;
        const postGpaCredits = gpaCredits + curCredits;
        const postQualityPts = qualityPoints + curQualityPts;
        const probableCgpa = postGpaCredits > 0 ? postQualityPts / postGpaCredits : 0;

        return {
            activeList,
            eligibleToAdd,
            curCredits,
            curQualityPts,
            curLabs,
            semGpa,
            postGpaCredits,
            postQualityPts,
            probableCgpa,
        };
    }, [enrichedCourses, gpaCredits, qualityPoints]);

    // Remaining ungraded credit courses per semester
    const { perSemester, remaining, remainingCourses } = useMemo(() => {
        const rows = semesters
            .map((s) => ({
                id: String(s.id),
                label: s.label,
                credits: s.courses
                    .filter((c) => c.credits > 0 && !completed[c.code])
                    .reduce((sum, c) => sum + c.credits, 0),
            }))
            .filter((r) => r.credits > 0);

        const ungraded = enrichedCourses.filter((c) => c.credits > 0 && !c.grade);
        return {
            perSemester: rows,
            remaining: rows.reduce((sum, r) => sum + r.credits, 0),
            remainingCourses: ungraded,
        };
    }, [semesters, completed, enrichedCourses]);

    const current = gpaCredits > 0 ? qualityPoints / gpaCredits : 0;
    const totalAfter = gpaCredits + remaining;

    // --- 1. Goal & What-If ---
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

    const whatIfCredits =
        semChoice === 'all'
            ? remaining
            : perSemester.find((r) => r.id === semChoice)?.credits || 0;
    const projected =
        gpaCredits + whatIfCredits > 0
            ? (qualityPoints + GRADE_POINTS[whatIfGrade] * whatIfCredits) / (gpaCredits + whatIfCredits)
            : 0;
    const delta = projected - current;

    // --- 2. Difficulty-Based Final CGPA Prediction (incorporating Current Semester probable grades) ---
    const difficultyPrediction = useMemo(() => {
        if (remainingCourses.length === 0) {
            return {
                expected: current,
                low: current,
                high: current,
                hardRemaining: 0,
                easyRemaining: 0,
                baseline: current || 3.3,
            };
        }

        const graded = enrichedCourses.filter(
            (c) => c.credits > 0 && c.grade && GRADE_POINTS[c.grade] !== undefined
        );

        let baseline = 3.35;
        if (graded.length > 0) {
            let normSum = 0;
            let weightSum = 0;
            graded.forEach((c) => {
                const diffOffset = (c.difficulty - 3) * 0.15;
                const normalizedPts = Math.min(4.0, Math.max(0.7, GRADE_POINTS[c.grade] + diffOffset));
                normSum += normalizedPts * c.credits;
                weightSum += c.credits;
            });
            baseline = normSum / weightSum;
        }

        let predQualityPoints = qualityPoints;
        let lowQualityPoints = qualityPoints;
        let highQualityPoints = qualityPoints;
        let hardRemaining = 0;
        let easyRemaining = 0;

        remainingCourses.forEach((c) => {
            if (c.isCurrent && GRADE_POINTS[c.probableGrade] !== undefined) {
                const pts = GRADE_POINTS[c.probableGrade];
                predQualityPoints += pts * c.credits;
                lowQualityPoints += pts * c.credits;
                highQualityPoints += pts * c.credits;
                return;
            }

            if (c.difficulty >= 4) hardRemaining += 1;
            if (c.difficulty <= 2) easyRemaining += 1;

            const diffPenalty = (c.difficulty - 3) * 0.16;
            const estPts = Math.min(4.0, Math.max(1.0, baseline - diffPenalty));
            const lowPts = Math.min(4.0, Math.max(0.7, estPts - 0.3));
            const highPts = Math.min(4.0, Math.max(0.7, estPts + 0.25));

            predQualityPoints += estPts * c.credits;
            lowQualityPoints += lowPts * c.credits;
            highQualityPoints += highPts * c.credits;
        });

        return {
            expected: predQualityPoints / totalAfter,
            low: lowQualityPoints / totalAfter,
            high: highQualityPoints / totalAfter,
            hardRemaining,
            easyRemaining,
            baseline,
        };
    }, [enrichedCourses, remainingCourses, qualityPoints, totalAfter, current]);

    // --- 3. Retake Impact Analyzer ---
    const retakeCandidates = useMemo(() => {
        if (gpaCredits === 0) return [];
        const targetPts = GRADE_POINTS[retakeTargetGrade] ?? 4.0;

        return enrichedCourses
            .filter((c) => c.credits > 0 && c.grade && GRADE_POINTS[c.grade] !== undefined)
            .map((c) => {
                const oldPts = GRADE_POINTS[c.grade];
                const gainPts = Math.max(0, targetPts - oldPts) * c.credits;
                const newGpaCredits = c.grade === 'F' ? gpaCredits + c.credits : gpaCredits;
                const newCgpa = (qualityPoints + gainPts) / newGpaCredits;
                const bump = newCgpa - current;

                let verdict = { label: 'Low Impact', tone: 'badge-ghost' };
                if (c.grade === 'F') {
                    verdict = { label: 'Required (Failed)', tone: 'badge-error' };
                } else if (bump >= 0.04) {
                    verdict = { label: 'High Bump', tone: 'badge-success' };
                } else if (bump >= 0.02) {
                    verdict = { label: 'Moderate Bump', tone: 'badge-warning' };
                }

                return {
                    ...c,
                    oldPts,
                    newCgpa,
                    bump,
                    verdict,
                };
            })
            .filter((item) => item.bump > 0.0005)
            .sort((a, b) => b.bump - a.bump);
    }, [enrichedCourses, gpaCredits, qualityPoints, current, retakeTargetGrade]);

    // --- 4. Balanced Next-Semester Advisor ---
    const balancedPlan = useMemo(() => {
        const unlocked = enrichedCourses
            .filter((c) => !c.passed && !c.isCurrent && !c.locked && !c.isMilestone && c.credits > 0)
            .sort((a, b) => {
                if (a.semesterId !== b.semesterId) return a.semesterId - b.semesterId;
                return b.difficulty - a.difficulty;
            });

        const selected = [];
        let labCount = 0;
        let hardCount = 0;

        for (const c of unlocked) {
            if (selected.length >= desiredCoursesCount) break;
            if (c.difficulty >= 4 && hardCount < 2) {
                if (c.hasLab && labCount >= 2) continue;
                selected.push(c);
                hardCount += 1;
                if (c.hasLab) labCount += 1;
            }
        }

        for (const c of unlocked) {
            if (selected.length >= desiredCoursesCount) break;
            if (selected.some((s) => s.code === c.code)) continue;
            if (c.hasLab && labCount >= 2) continue;
            if (c.difficulty >= 4 && hardCount >= 2) continue;

            selected.push(c);
            if (c.difficulty >= 4) hardCount += 1;
            if (c.hasLab) labCount += 1;
        }

        for (const c of unlocked) {
            if (selected.length >= desiredCoursesCount) break;
            if (selected.some((s) => s.code === c.code)) continue;
            selected.push(c);
            if (c.difficulty >= 4) hardCount += 1;
            if (c.hasLab) labCount += 1;
        }

        const totalCredits = selected.reduce((sum, c) => sum + c.credits, 0);

        let labStatus = { text: `${labCount} Lab${labCount === 1 ? '' : 's'} (Sweet Spot)`, tone: 'text-success' };
        if (labCount === 0) {
            labStatus = { text: '0 Labs (Theory-only semester)', tone: 'text-info' };
        } else if (labCount > 2) {
            labStatus = { text: `${labCount} Labs (Heavy lab load — consider swapping 1)`, tone: 'text-error' };
        }

        let balanceNote = 'Well-balanced mix of high-risk courses and high-scoring courses.';
        if (hardCount >= 3) {
            balanceNote = 'Warning: 3+ grade-risk courses stacked together — heavy exam & lab load.';
        } else if (selected.length > 0 && hardCount === 0) {
            balanceNote = 'High-scoring semester — consider adding 1 core course so tougher courses do not pile up later.';
        }

        return {
            selected,
            labCount,
            hardCount,
            totalCredits,
            labStatus,
            balanceNote,
        };
    }, [enrichedCourses, desiredCoursesCount]);

    const probableDelta = currentSemStats.probableCgpa - current;

    return (
        <details className="group bg-base-100/70 border border-base-300 rounded-2xl shadow-xs print:hidden fade-up">
            <summary className="flex items-center justify-between gap-3 px-5 py-4 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                <span className="flex items-center gap-3">
                    <span className="flex items-center justify-center w-9 h-9 rounded-xl bg-primary/15 text-primary">
                        <Target className="w-5 h-5" />
                    </span>
                    <span>
                        <span className="block font-bold leading-tight">
                            Smart CGPA &amp; Semester Planner
                            {currentSemStats.activeList.length > 0 && (
                                <span className="ml-2 badge badge-xs badge-info badge-soft font-mono">
                                    {currentSemStats.activeList.length} Current · Probable CG {currentSemStats.probableCgpa.toFixed(2)}
                                </span>
                            )}
                        </span>
                        <span className="block text-xs text-base-content/60">
                            Current semester probable CGPA, target solver, grade-risk predictor, retake analyzer &amp; lab scheduler.
                        </span>
                    </span>
                </span>
                <ChevronDown className="w-5 h-5 text-base-content/60 transition-transform group-open:rotate-180" />
            </summary>

            <div className="px-5 pb-5 space-y-4">
                {/* Mode Tabs */}
                <div className="inline-flex flex-wrap gap-1 p-1 rounded-xl bg-base-200 border border-base-300">
                    {TABS.map((tab) => (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => setActiveTab(tab.id)}
                            className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm transition-all cursor-pointer ${activeTab === tab.id
                                    ? 'bg-base-100 text-base-content font-semibold shadow-xs'
                                    : 'text-base-content/65 hover:text-base-content'
                                }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                {/* TAB 0: Current Semester & Probable CGPA */}
                {activeTab === 'current' && (
                    <div className="rounded-xl border border-base-300 bg-base-200/40 p-4 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <h3 className="text-sm font-semibold">Current Semester Courses &amp; Probable CGPA</h3>
                                <p className="text-xs text-base-content/65">
                                    Click <span className="font-mono font-semibold">+ Current</span> on any unlocked course card or add below to simulate this semester&apos;s result.
                                </p>
                            </div>

                            {onToggleCurrent && currentSemStats.eligibleToAdd.length > 0 && (
                                <div className="flex items-center gap-1.5">
                                    <select
                                        value={courseToAdd}
                                        onChange={(e) => setCourseToAdd(e.target.value)}
                                        aria-label="Add course to current semester"
                                        className="select select-xs font-mono max-w-48"
                                    >
                                        <option value="">+ Add unlocked course...</option>
                                        {currentSemStats.eligibleToAdd.map((c) => (
                                            <option key={c.code} value={c.code}>
                                                {c.displayCode} ({c.credits} Cr)
                                            </option>
                                        ))}
                                    </select>
                                    <button
                                        type="button"
                                        disabled={!courseToAdd}
                                        onClick={() => {
                                            const found = currentSemStats.eligibleToAdd.find(
                                                (c) => c.code === courseToAdd
                                            );
                                            if (found) {
                                                onToggleCurrent(found);
                                                setCourseToAdd('');
                                            }
                                        }}
                                        className="btn btn-xs btn-primary"
                                    >
                                        Add
                                    </button>
                                </div>
                            )}
                        </div>

                        {currentSemStats.activeList.length === 0 ? (
                            <p className="text-xs text-base-content/70 py-2">
                                No courses selected for the current semester yet. Add courses above or click{' '}
                                <span className="font-mono font-semibold">+ Current</span> on any ready course card.
                            </p>
                        ) : (
                            <>
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                    <div className="rounded-xl border border-base-300 bg-base-100 p-3">
                                        <div className="text-[11px] uppercase tracking-wide text-base-content/60">
                                            Current Sem GPA
                                        </div>
                                        <div className="font-mono text-2xl font-bold text-info mt-0.5">
                                            {currentSemStats.semGpa.toFixed(2)}
                                        </div>
                                        <div className="text-[11px] text-base-content/60">
                                            {currentSemStats.curCredits} Cr · {currentSemStats.curLabs} Lab
                                            {currentSemStats.curLabs === 1 ? '' : 's'}
                                        </div>
                                    </div>

                                    <div className="rounded-xl border border-base-300 bg-base-100 p-3">
                                        <div className="text-[11px] uppercase tracking-wide text-base-content/60">
                                            Probable CGPA After Sem
                                        </div>
                                        <div className="font-mono text-2xl font-bold text-primary mt-0.5">
                                            {currentSemStats.probableCgpa.toFixed(2)}{' '}
                                            <span
                                                className={`text-xs font-semibold ${probableDelta >= 0 ? 'text-success' : 'text-error'
                                                    }`}
                                            >
                                                {probableDelta >= 0 ? '▲' : '▼'} {Math.abs(probableDelta).toFixed(2)}
                                            </span>
                                        </div>
                                        <div className="text-[11px] text-base-content/60">
                                            From {current.toFixed(2)} ({gpaCredits} → {currentSemStats.postGpaCredits} Cr)
                                        </div>
                                    </div>

                                    <div className="rounded-xl border border-base-300 bg-base-100 p-3">
                                        <div className="text-[11px] uppercase tracking-wide text-base-content/60">
                                            Updated Final Prediction
                                        </div>
                                        <div className="font-mono text-2xl font-bold mt-0.5">
                                            {difficultyPrediction.expected.toFixed(2)}
                                        </div>
                                        <div className="text-[11px] text-base-content/60">
                                            Range {difficultyPrediction.low.toFixed(2)} – {difficultyPrediction.high.toFixed(2)}
                                        </div>
                                    </div>
                                </div>

                                <div className="overflow-x-auto rounded-xl border border-base-300 bg-base-100">
                                    <table className="table table-xs w-full">
                                        <thead className="bg-base-200">
                                            <tr>
                                                <th>Course</th>
                                                <th>Score Risk</th>
                                                <th>Credits</th>
                                                <th>Probable Grade</th>
                                                <th className="text-right">Action</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {currentSemStats.activeList.map((c) => {
                                                const diff = getDifficultyLabel(c.difficulty);
                                                return (
                                                    <tr key={c.code}>
                                                        <td className="font-mono font-bold">
                                                            {c.displayCode}
                                                            {c.hasLab && (
                                                                <span className="ml-1.5 badge badge-xs badge-warning badge-soft">
                                                                    Lab
                                                                </span>
                                                            )}
                                                            <span className="block font-sans font-normal text-[11px] opacity-65">
                                                                {c.displayTitle}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <span className={`badge badge-xs badge-soft ${diff.tone}`}>
                                                                {diff.text}
                                                            </span>
                                                        </td>
                                                        <td className="font-mono">{c.credits}</td>
                                                        <td>
                                                            <select
                                                                value={c.probableGrade}
                                                                onChange={(e) =>
                                                                    onProbableGradeChange?.(c.code, e.target.value)
                                                                }
                                                                aria-label={`Probable grade for ${c.displayCode}`}
                                                                className="select select-xs font-mono font-bold w-24"
                                                            >
                                                                {WHAT_IF_GRADES.map((g) => (
                                                                    <option key={g} value={g}>
                                                                        {g} ({GRADE_POINTS[g].toFixed(1)})
                                                                    </option>
                                                                ))}
                                                            </select>
                                                        </td>
                                                        <td className="text-right">
                                                            <button
                                                                type="button"
                                                                onClick={() => onToggleCurrent?.(c)}
                                                                className="btn btn-xs btn-ghost text-error"
                                                            >
                                                                Remove
                                                            </button>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            </>
                        )}
                    </div>
                )}

                {/* TAB 1: Goal & What-If */}
                {activeTab === 'goal' && (
                    <div className="grid gap-4 lg:grid-cols-2">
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
                                    <p className="text-sm text-base-content/70">You need an average of</p>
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
                                        <option key={g} value={g}>
                                            {g}
                                        </option>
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
                                            className={`text-base font-semibold ${delta >= 0 ? 'text-success' : 'text-error'
                                                }`}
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
                )}

                {/* TAB 2: Difficulty-Based Final CGPA Predictor */}
                {activeTab === 'predict' && (
                    <div className="grid gap-4 lg:grid-cols-2">
                        <div className="rounded-xl border border-base-300 bg-base-200/40 p-4 space-y-3">
                            <h3 className="text-sm font-semibold">Predicted Final CGPA (Grade-Risk Weighted)</h3>
                            <p className="font-mono text-3xl font-bold text-primary">
                                {difficultyPrediction.expected.toFixed(2)}
                            </p>
                            <p className="text-xs text-base-content/70">
                                Projected range:{' '}
                                <span className="font-mono font-semibold text-base-content">
                                    {difficultyPrediction.low.toFixed(2)} – {difficultyPrediction.high.toFixed(2)}
                                </span>{' '}
                                across {remaining} remaining credits
                                {currentSemStats.activeList.length > 0 &&
                                    ` (includes ${currentSemStats.activeList.length} current semester probable grades)`}
                                .
                            </p>
                            <div className="text-xs text-base-content/65 pt-2 border-t border-base-300 space-y-1">
                                <div>
                                    • Your adjusted performance baseline:{' '}
                                    <strong className="font-mono">{difficultyPrediction.baseline.toFixed(2)}</strong>
                                    {gpaCredits === 0 && ' (default estimate — mark completed courses to personalize)'}
                                </div>
                                <div>
                                    • Future workload: <strong>{difficultyPrediction.hardRemaining}</strong> grade-risk courses &amp;{' '}
                                    <strong>{difficultyPrediction.easyRemaining}</strong> high-scoring GenEd/project courses.
                                </div>
                            </div>
                        </div>

                        <div className="rounded-xl border border-base-300 bg-base-200/40 p-4 space-y-2.5">
                            <h3 className="text-sm font-semibold">Remaining Courses With Highest Grade-Drop Risk</h3>
                            {remainingCourses.filter((c) => c.difficulty >= 4).length === 0 ? (
                                <p className="text-xs text-base-content/70">
                                    No high grade-drop risk courses left! Your remaining courses have solid project/lab grading buffers.
                                </p>
                            ) : (
                                <div className="flex flex-wrap gap-1.5">
                                    {remainingCourses
                                        .filter((c) => c.difficulty >= 4)
                                        .slice(0, 10)
                                        .map((c) => {
                                            const diff = getDifficultyLabel(c.difficulty);
                                            return (
                                                <span
                                                    key={c.code}
                                                    title={c.displayTitle}
                                                    className={`badge badge-sm badge-soft font-mono gap-1 ${diff.tone}`}
                                                >
                                                    {c.displayCode}
                                                    {c.hasLab ? ' · Lab' : ''}
                                                </span>
                                            );
                                        })}
                                </div>
                            )}
                            <p className="text-xs text-base-content/60 pt-1">
                                Tip: Exam-only courses like <span className="font-mono">MAT120</span>,{' '}
                                <span className="font-mono">MAT215</span>, and <span className="font-mono">CSE331</span> carry steeper grade-drop risk than project-buffered courses like <span className="font-mono">CSE370</span> or <span className="font-mono">CSE470</span>.
                            </p>
                        </div>
                    </div>
                )}

                {/* TAB 3: Retake Impact Analyzer */}
                {activeTab === 'retake' && (
                    <div className="rounded-xl border border-base-300 bg-base-200/40 p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                                <h3 className="text-sm font-semibold">Retake Impact Analyzer</h3>
                                <p className="text-xs text-base-content/65">
                                    Checks whether repeating lower-graded courses gives a meaningful CGPA boost.
                                </p>
                            </div>
                            <label className="flex items-center gap-2 text-xs">
                                <span className="text-base-content/70">If retaken to:</span>
                                <select
                                    value={retakeTargetGrade}
                                    onChange={(e) => setRetakeTargetGrade(e.target.value)}
                                    className="select select-xs font-mono"
                                >
                                    {['A', 'A-', 'B+', 'B'].map((g) => (
                                        <option key={g} value={g}>
                                            {g} ({GRADE_POINTS[g].toFixed(1)})
                                        </option>
                                    ))}
                                </select>
                            </label>
                        </div>

                        {gpaCredits === 0 ? (
                            <p className="text-xs text-base-content/70">
                                Mark your completed courses and grades first to analyze retake impact.
                            </p>
                        ) : retakeCandidates.length === 0 ? (
                            <p className="text-xs text-success font-medium">
                                All your graded courses are already at or above {retakeTargetGrade}. No retakes needed!
                            </p>
                        ) : (
                            <>
                                <div className="overflow-x-auto rounded-lg border border-base-300 bg-base-100">
                                    <table className="table table-xs w-full">
                                        <thead className="bg-base-200">
                                            <tr>
                                                <th>Course</th>
                                                <th>Current</th>
                                                <th>New CGPA</th>
                                                <th>CGPA Bump</th>
                                                <th>Recommendation</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {retakeCandidates.slice(0, 6).map((item) => (
                                                <tr key={item.code}>
                                                    <td className="font-mono font-bold">
                                                        {item.displayCode}
                                                        <span className="block font-sans font-normal text-[11px] opacity-65">
                                                            {item.displayTitle}
                                                        </span>
                                                    </td>
                                                    <td className="font-mono text-error font-semibold">{item.grade}</td>
                                                    <td className="font-mono">{item.newCgpa.toFixed(2)}</td>
                                                    <td className="font-mono font-bold text-success">
                                                        +{item.bump.toFixed(3)}
                                                    </td>
                                                    <td>
                                                        <span className={`badge badge-xs badge-soft ${item.verdict.tone}`}>
                                                            {item.verdict.label}
                                                        </span>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                                <p className="text-xs text-base-content/65">
                                    {retakeCandidates[0].bump >= 0.04
                                        ? `Repeating ${retakeCandidates[0].displayCode} (${retakeCandidates[0].grade} → ${retakeTargetGrade}) gives a strong +${retakeCandidates[0].bump.toFixed(2)} jump to ${retakeCandidates[0].newCgpa.toFixed(2)}.`
                                        : `With ${gpaCredits} credits already completed, repeating your lowest course only raises CGPA by +${retakeCandidates[0].bump.toFixed(3)} — taking new upper-level courses is usually better value.`}
                                </p>
                            </>
                        )}
                    </div>
                )}

                {/* TAB 4: Balanced Semester Builder */}
                {activeTab === 'schedule' && (
                    <div className="rounded-xl border border-base-300 bg-base-200/40 p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                                <h3 className="text-sm font-semibold">
                                    Suggested Balanced Next Semester (2-Lab Sweet Spot)
                                </h3>
                                <p className="text-xs text-base-content/65">
                                    Built from your unlocked courses (excluding current semester) so grade-risk courses &amp; weekly labs stay balanced.
                                </p>
                            </div>
                            <div className="flex items-center gap-2 text-xs">
                                <span className="text-base-content/70">Courses:</span>
                                {[4, 5].map((n) => (
                                    <button
                                        key={n}
                                        type="button"
                                        onClick={() => setDesiredCoursesCount(n)}
                                        className={`btn btn-xs font-mono ${desiredCoursesCount === n ? 'btn-primary' : 'btn-ghost'
                                            }`}
                                    >
                                        {n} Courses
                                    </button>
                                ))}
                            </div>
                        </div>

                        {balancedPlan.selected.length === 0 ? (
                            <p className="text-xs text-base-content/70">
                                No unlocked courses available right now (or all courses are completed/in progress).
                            </p>
                        ) : (
                            <>
                                <div className="flex flex-wrap items-center gap-3 text-xs bg-base-100 border border-base-300 rounded-lg px-3 py-2">
                                    <span>
                                        Total Load: <strong className="font-mono">{balancedPlan.totalCredits} Cr</strong>
                                    </span>
                                    <span>•</span>
                                    <span className={`font-semibold ${balancedPlan.labStatus.tone}`}>
                                        {balancedPlan.labStatus.text}
                                    </span>
                                    <span>•</span>
                                    <span>
                                        Grade-Risk Courses: <strong className="font-mono">{balancedPlan.hardCount}</strong>
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                                    {balancedPlan.selected.map((c) => {
                                        const diff = getDifficultyLabel(c.difficulty);
                                        return (
                                            <div
                                                key={c.code}
                                                className="rounded-lg border border-base-300 bg-base-100 p-3 flex flex-col justify-between gap-2"
                                            >
                                                <div>
                                                    <div className="flex items-center justify-between gap-1">
                                                        <span className="font-mono font-bold text-xs text-primary">
                                                            {c.displayCode}
                                                        </span>
                                                        <span className={`badge badge-xs badge-soft ${diff.tone}`}>
                                                            {diff.text}
                                                        </span>
                                                    </div>
                                                    <p className="text-xs opacity-75 line-clamp-2 mt-1">
                                                        {c.displayTitle}
                                                    </p>
                                                </div>
                                                <div className="flex items-center justify-between text-[11px] pt-1.5 border-t border-base-200">
                                                    <span className="opacity-65">{c.credits} Cr</span>
                                                    {c.hasLab ? (
                                                        <span className="badge badge-xs badge-warning badge-soft font-semibold">
                                                            Has Lab
                                                        </span>
                                                    ) : (
                                                        <span className="opacity-55">Theory</span>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>

                                <p className="text-xs text-base-content/70">{balancedPlan.balanceNote}</p>
                            </>
                        )}
                    </div>
                )}
            </div>
        </details>
    );
}