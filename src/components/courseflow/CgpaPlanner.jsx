import React, { useMemo, useState } from 'react';
import { GRADE_POINTS } from '../../data/cseData';
import { getCourseMeta } from '../../data/courseMeta';
import { X } from '../Icons';

const GRADE_STEPS = Object.entries(GRADE_POINTS)
    .filter(([g]) => g !== 'A+')
    .reverse();

const WHAT_IF_GRADES = Object.keys(GRADE_POINTS);

const TOOLS = [
    {
        id: 'goal',
        label: 'Target CGPA',
        description: 'What grades do I need to hit my goal?',
    },
    {
        id: 'predict',
        label: 'Graduation Range',
        description: 'Best and worst final CGPA from here.',
    },
    {
        id: 'retake',
        label: 'Retake Impact',
        description: 'Which retakes boost my CGPA the most?',
    },
    {
        id: 'schedule',
        label: 'Next Semester Course Mix',
        description: 'Balanced course combos for next semester.',
    },
];

const RS_CORE_CODES = new Set(['BNG103', 'DEV/EMB101', 'HUM103']);
const RS_ALL_CODES = new Set(['BNG103', 'DEV/EMB101', 'HUM103', 'ENG102']);

function ToolIcon({ id }) {
    if (id === 'goal') {
        return (
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="10" />
                <circle cx="12" cy="12" r="6" />
                <circle cx="12" cy="12" r="2" />
            </svg>
        );
    }
    if (id === 'predict') {
        return (
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
                <polyline points="16 7 22 7 22 13" />
            </svg>
        );
    }
    if (id === 'retake') {
        return (
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                <path d="M3 3v5h5" />
                <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
                <path d="M16 16h5v5" />
            </svg>
        );
    }
    return (
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect width="7" height="7" x="3" y="3" rx="1" />
            <rect width="7" height="7" x="14" y="3" rx="1" />
            <rect width="7" height="7" x="14" y="14" rx="1" />
            <rect width="7" height="7" x="3" y="14" rx="1" />
        </svg>
    );
}

function buildCombinations(items, size, isValidCombo, maxCombos = 320) {
    if (!Array.isArray(items) || size <= 0 || items.length < size) return [];
    const results = [];
    function dfs(start, current) {
        if (results.length >= maxCombos) return;
        if (current.length === size) {
            if (!isValidCombo || isValidCombo(current)) {
                results.push([...current]);
            }
            return;
        }
        for (let i = start; i < items.length; i += 1) {
            current.push(items[i]);
            dfs(i + 1, current);
            current.pop();
            if (results.length >= maxCombos) return;
        }
    }
    dfs(0, []);
    return results;
}

function getSlotBucketKey(course) {
    if (course.isGenEdSlot) return 'SLOT_GENED';
    if (course.isElectiveSlot) return 'SLOT_ELECTIVE';
    return course.displayCode;
}

function solveTwoGradeMix(courses, baseQualityPts, totalCreditsAfter, targetCgpa, highGrade, lowGrade) {
    const highPts = GRADE_POINTS[highGrade];
    const lowPts = GRADE_POINTS[lowGrade];
    const totalCourses = courses.length;
    if (totalCourses === 0 || totalCreditsAfter <= 0 || highPts <= lowPts) return null;

    const sortedByCreditsDesc = [...courses].sort((a, b) => b.credits - a.credits);

    for (let highCount = 0; highCount <= totalCourses; highCount += 1) {
        let addedPts = 0;
        for (let i = 0; i < totalCourses; i += 1) {
            const cr = sortedByCreditsDesc[i].credits;
            addedPts += cr * (i < highCount ? highPts : lowPts);
        }
        const resultingCgpa = (baseQualityPts + addedPts) / totalCreditsAfter;
        if (resultingCgpa + 1e-9 >= targetCgpa) {
            return {
                highGrade,
                highPts,
                highCount,
                lowGrade,
                lowPts,
                lowCount: totalCourses - highCount,
                resultingCgpa,
            };
        }
    }
    return null;
}

function getDifficultyColor(difficulty) {
    if (difficulty <= 2) return 'var(--success)';
    if (difficulty >= 4) return 'var(--danger)';
    return 'var(--warning)';
}

function getDifficultyText(difficulty) {
    if (difficulty <= 2) return 'Easy';
    if (difficulty >= 4) return 'Hard';
    return 'Moderate';
}

function getGradePillClass(grade) {
    if (grade === 'A+' || grade === 'A' || grade === 'A-') {
        return 'cf-pill-grade-a';
    }
    if (grade === 'B+' || grade === 'B' || grade === 'B-') {
        return 'cf-pill-grade-b';
    }
    return 'cf-pill-grade-low';
}

export default function CgpaPlanner({
    gpaCredits = 0,
    qualityPoints = 0,
    semesters = [],
    completed = {},
    currentCourses = {},
    onToggleCurrent,
    onProbableGradeChange,
    genEdSelections = {},
    electiveSelections = {},
    program = 'CSE',
}) {
    const safeSemesters = Array.isArray(semesters) ? semesters : [];
    const safeCompleted = completed && typeof completed === 'object' ? completed : {};
    const safeCurrent = currentCourses && typeof currentCourses === 'object' ? currentCourses : {};
    const safeGenEd = genEdSelections && typeof genEdSelections === 'object' ? genEdSelections : {};
    const safeElective =
        electiveSelections && typeof electiveSelections === 'object' ? electiveSelections : {};
    const safeGpaCredits = Number.isFinite(Number(gpaCredits)) ? Number(gpaCredits) : 0;
    const safeQualityPoints = Number.isFinite(Number(qualityPoints)) ? Number(qualityPoints) : 0;

    const [activeTool, setActiveTool] = useState('goal');
    const [target, setTarget] = useState('3.50');
    const [semChoice, setSemChoice] = useState('all');
    const [whatIfGrade, setWhatIfGrade] = useState('A-');
    const [mixCounts, setMixCounts] = useState({ A: 4, 'A-': 4, 'B+': 2, B: 0 });
    const [retakeTargetGrade, setRetakeTargetGrade] = useState('A');
    const [desiredCoursesCount, setDesiredCoursesCount] = useState(4);
    const [courseSearch, setCourseSearch] = useState('');
    const [courseToAdd, setCourseToAdd] = useState('');

    const earnedCreditsTotal = useMemo(() => {
        let earned = 0;
        safeSemesters.forEach((sem) => {
            (sem.courses || []).forEach((c) => {
                const g = safeCompleted[c.code];
                const cr = Number(c.credits) || 0;
                if (g && g !== 'F' && cr > 0) earned += cr;
            });
        });
        return earned;
    }, [safeSemesters, safeCompleted]);

    const enrichedCourses = useMemo(() => {
        const pickedMap = {};
        Object.entries(safeGenEd).forEach(([slot, v]) => {
            if (v?.code) pickedMap[v.code] = slot;
        });
        Object.entries(safeElective).forEach(([slot, v]) => {
            if (v?.code) pickedMap[v.code] = slot;
        });

        const allFlat = safeSemesters.flatMap((s) => s.courses || []);

        const dependentsMap = {};
        allFlat.forEach((c) => {
            dependentsMap[c.code] = new Set();
        });
        allFlat.forEach((c) => {
            const reqs = [...(c.hp || []), ...(c.sp || [])];
            reqs.forEach((req) => {
                const targetKey = dependentsMap[req] ? req : pickedMap[req];
                if (targetKey && dependentsMap[targetKey]) {
                    dependentsMap[targetKey].add(c.code);
                }
            });
        });

        const getTransitiveUnlocks = (startCode) => {
            const visited = new Set();
            const queue = [...(dependentsMap[startCode] || [])];
            let weightedChain = 0;
            let depth = 1;

            while (queue.length > 0) {
                const levelSize = queue.length;
                for (let i = 0; i < levelSize; i += 1) {
                    const curr = queue.shift();
                    if (visited.has(curr)) continue;
                    visited.add(curr);
                    weightedChain += depth === 1 ? 1.0 : 0.75;
                    const nextSet = dependentsMap[curr];
                    if (nextSet) {
                        nextSet.forEach((nxt) => {
                            if (!visited.has(nxt)) queue.push(nxt);
                        });
                    }
                }
                depth += 1;
            }
            return {
                directCount: (dependentsMap[startCode] || new Set()).size,
                totalChainCount: visited.size,
                chainScore: weightedChain,
            };
        };

        const isPassed = (code) => {
            const g = safeCompleted[code];
            if (g && g !== 'F') return true;
            const slot = pickedMap[code];
            return Boolean(slot && safeCompleted[slot] && safeCompleted[slot] !== 'F');
        };

        return safeSemesters.flatMap((sem) =>
            (sem.courses || []).map((c) => {
                const pickedCode = safeElective[c.code]?.code || safeGenEd[c.code]?.code || '';
                const isUnpickedSlot = Boolean((c.isGenEdSlot || c.isElectiveSlot) && !pickedCode);
                const displayCode = pickedCode
                    ? pickedCode
                    : isUnpickedSlot
                        ? c.isGenEdSlot
                            ? 'GENED'
                            : 'ELECTIVE'
                        : c.code;
                const displayTitle =
                    safeElective[c.code]?.title ||
                    safeGenEd[c.code]?.title ||
                    (isUnpickedSlot
                        ? c.isGenEdSlot
                            ? 'GenEd Course'
                            : 'Elective Course'
                        : c.title || c.code);

                const rawMeta = getCourseMeta(c, pickedCode);
                const difficulty = Number.isFinite(Number(rawMeta?.difficulty))
                    ? Number(rawMeta.difficulty)
                    : 3;
                const hasLab = Boolean(rawMeta?.hasLab);
                const credits = Number.isFinite(Number(c.credits)) ? Number(c.credits) : 0;

                const grade = safeCompleted[c.code] || '';
                const passed = Boolean(grade && grade !== 'F');
                const isRetake = grade === 'F';
                const locked = !passed && (c.hp || []).some((reqCode) => !isPassed(reqCode));
                const isGenEdItem = Boolean(c.isGenEdSlot || c.category === 'gened');
                const isElectiveItem = Boolean(c.isElectiveSlot || c.category === 'elective');
                const unlockStats = getTransitiveUnlocks(c.code);

                return {
                    ...c,
                    credits,
                    semesterId: sem.id,
                    semesterLabel: sem.label,
                    displayCode,
                    displayTitle,
                    isUnpickedSlot,
                    isGenEdItem,
                    isElectiveItem,
                    difficulty,
                    hasLab,
                    directUnlockCount: unlockStats.directCount,
                    totalChainCount: unlockStats.totalChainCount,
                    chainScore: unlockStats.chainScore,
                    grade,
                    passed,
                    isRetake,
                    locked,
                    needsSlotPick: isUnpickedSlot,
                    isCurrent: Boolean(safeCurrent[c.code]),
                    probableGrade: safeCurrent[c.code] || 'A-',
                };
            })
        );
    }, [safeSemesters, safeCompleted, safeCurrent, safeGenEd, safeElective]);

    const currentSemStats = useMemo(() => {
        const activeList = enrichedCourses.filter((c) => c.isCurrent);
        const eligibleAll = enrichedCourses.filter(
            (c) => !c.isCurrent && !c.grade && !c.locked && !c.isMilestone && !c.needsSlotPick
        );
        const q = courseSearch.trim().toLowerCase();
        const eligibleFiltered = q
            ? eligibleAll.filter(
                (c) =>
                    c.displayCode.toLowerCase().includes(q) ||
                    c.displayTitle.toLowerCase().includes(q)
            )
            : eligibleAll;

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
        const postGpaCredits = safeGpaCredits + curCredits;
        const postQualityPts = safeQualityPoints + curQualityPts;
        const probableCgpa = postGpaCredits > 0 ? postQualityPts / postGpaCredits : 0;

        return {
            activeList,
            eligibleAll,
            eligibleFiltered,
            curCredits,
            curLabs,
            semGpa,
            probableCgpa,
        };
    }, [enrichedCourses, courseSearch, safeGpaCredits, safeQualityPoints]);

    const current = safeGpaCredits > 0 ? safeQualityPoints / safeGpaCredits : 0;
    const probableDelta = currentSemStats.probableCgpa - current;

    const takeaway = useMemo(() => {
        if (currentSemStats.activeList.length === 0) {
            return 'Add courses for this semester to see your projected semester GPA and CGPA.';
        }
        return `${currentSemStats.curCredits} credits planned · ${currentSemStats.activeList.length} course${currentSemStats.activeList.length === 1 ? '' : 's'
            }`;
    }, [currentSemStats.activeList.length, currentSemStats.curCredits]);

    const preThesisAdvice = useMemo(() => {
        if (earnedCreditsTotal < 75) return null;
        const pre1 = enrichedCourses.find((c) => c.code === 'PRE-THESIS-1');
        const pre2 = enrichedCourses.find((c) => c.code === 'PRE-THESIS-2');
        if (pre1 && !pre1.passed) {
            return {
                code: 'PRE-THESIS-1',
                message: `75+ credits earned (${earnedCreditsTotal} cr): PRE-THESIS-1 is eligible.`,
            };
        }
        if (pre1?.passed && pre2 && !pre2.passed && !pre2.locked) {
            return {
                code: 'PRE-THESIS-2',
                message: `PRE-THESIS-1 completed (${earnedCreditsTotal} cr): PRE-THESIS-2 is eligible.`,
            };
        }
        return null;
    }, [earnedCreditsTotal, enrichedCourses]);

    const rsStatus = useMemo(() => {
        const rsCoreCourses = enrichedCourses.filter((c) => RS_CORE_CODES.has(c.code));
        const rsDone =
            rsCoreCourses.length > 0 && rsCoreCourses.every((c) => c.passed || c.isCurrent);
        if (rsDone) return { isUpcoming: false };

        const eng101 = enrichedCourses.find((c) => c.code === 'ENG101');
        const eng102 = enrichedCourses.find((c) => c.code === 'ENG102');
        return {
            isUpcoming: true,
            isNextLikely: earnedCreditsTotal >= 15,
            eng101ReadyOrDone: Boolean(eng101?.passed || eng101?.isCurrent),
            eng102Done: Boolean(eng102?.passed || eng102?.isCurrent),
            rsCourseList: ['BNG103', 'DEV/EMB101', 'HUM103', 'ENG102 / BU201'],
        };
    }, [enrichedCourses, earnedCreditsTotal]);

    const { perSemester, remaining, remainingCourses } = useMemo(() => {
        const rows = safeSemesters
            .map((s) => ({
                id: String(s.id),
                label: s.label,
                credits: (s.courses || [])
                    .filter((c) => (Number(c.credits) || 0) > 0 && !safeCompleted[c.code])
                    .reduce((sum, c) => sum + (Number(c.credits) || 0), 0),
            }))
            .filter((r) => r.credits > 0);

        const ungraded = enrichedCourses.filter((c) => c.credits > 0 && !c.grade);
        return {
            perSemester: rows,
            remaining: rows.reduce((sum, r) => sum + r.credits, 0),
            remainingCourses: ungraded,
        };
    }, [safeSemesters, safeCompleted, enrichedCourses]);

    const totalAfter = safeGpaCredits + remaining;
    const targetNum = parseFloat(target);
    const targetValid = !Number.isNaN(targetNum) && targetNum >= 0 && targetNum <= 4;

    const goalBreakdown = useMemo(() => {
        if (remaining === 0 || remainingCourses.length === 0) {
            return { status: 'done', message: 'No remaining ungraded credits.' };
        }
        if (!targetValid) {
            return { status: 'invalid', message: 'Enter a target CGPA between 0.00 and 4.00.' };
        }
        const requiredAvg = (targetNum * totalAfter - safeQualityPoints) / remaining;
        if (requiredAvg > 4 + 1e-9) {
            return {
                status: 'unreachable',
                message: `Max possible CGPA is ${((safeQualityPoints + 4 * remaining) / totalAfter).toFixed(2)}.`,
            };
        }
        if (requiredAvg <= 0) {
            return {
                status: 'secured',
                message: `Target ${targetNum.toFixed(2)} is already secured.`,
            };
        }
        const neededLetter = (GRADE_STEPS.find(([, pts]) => pts >= requiredAvg - 1e-9) || ['A'])[0];
        const candidatePairs = [
            ['A', 'A-'],
            ['A', 'B+'],
            ['A-', 'B+'],
            ['A-', 'B'],
        ];
        const mixes = [];
        const seen = new Set();
        candidatePairs.forEach(([hi, lo]) => {
            const solved = solveTwoGradeMix(
                remainingCourses,
                safeQualityPoints,
                totalAfter,
                targetNum,
                hi,
                lo
            );
            if (!solved) return;
            const key = `${solved.highGrade}:${solved.highCount}|${solved.lowGrade}:${solved.lowCount}`;
            if (seen.has(key)) return;
            seen.add(key);
            mixes.push(solved);
        });
        return {
            status: 'active',
            requiredAvg,
            neededLetter,
            mixes: mixes.slice(0, 3),
        };
    }, [remaining, remainingCourses, targetValid, targetNum, totalAfter, safeQualityPoints]);

    const whatIfCredits =
        semChoice === 'all'
            ? remaining
            : perSemester.find((r) => r.id === semChoice)?.credits || 0;
    const projected =
        safeGpaCredits + whatIfCredits > 0
            ? (safeQualityPoints + (GRADE_POINTS[whatIfGrade] || 0) * whatIfCredits) /
            (safeGpaCredits + whatIfCredits)
            : 0;
    const delta = projected - current;

    const customMixResult = useMemo(() => {
        const totalRem = remainingCourses.length;
        if (totalRem === 0) return null;
        const sortedDesc = [...remainingCourses].sort((a, b) => b.credits - a.credits);
        const countA = Math.max(0, Math.min(totalRem, Number(mixCounts.A) || 0));
        const countAMinus = Math.max(0, Math.min(totalRem - countA, Number(mixCounts['A-']) || 0));
        const countBPlus = Math.max(
            0,
            Math.min(totalRem - countA - countAMinus, Number(mixCounts['B+']) || 0)
        );
        const countB = Math.max(
            0,
            Math.min(totalRem - countA - countAMinus - countBPlus, Number(mixCounts.B) || 0)
        );
        const countRest = Math.max(0, totalRem - (countA + countAMinus + countBPlus + countB));

        let addedPts = 0;
        let idx = 0;
        const assignCount = (cnt, pts) => {
            for (let i = 0; i < cnt && idx < sortedDesc.length; i += 1, idx += 1) {
                addedPts += sortedDesc[idx].credits * pts;
            }
        };
        assignCount(countA, 4.0);
        assignCount(countAMinus, 3.7);
        assignCount(countBPlus, 3.3);
        assignCount(countB, 3.0);
        assignCount(countRest, 2.7);

        return {
            totalRem,
            countA,
            countAMinus,
            countBPlus,
            countB,
            countRest,
            finalCgpa: totalAfter > 0 ? (safeQualityPoints + addedPts) / totalAfter : 0,
        };
    }, [remainingCourses, mixCounts, totalAfter, safeQualityPoints]);

    const difficultyPrediction = useMemo(() => {
        if (remainingCourses.length === 0 || totalAfter <= 0) {
            return { expected: current, low: current, high: current };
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
            if (weightSum > 0) baseline = normSum / weightSum;
        }

        let predPts = safeQualityPoints;
        let lowPtsTotal = safeQualityPoints;
        let highPtsTotal = safeQualityPoints;

        remainingCourses.forEach((c) => {
            if (c.isCurrent && GRADE_POINTS[c.probableGrade] !== undefined) {
                const pts = GRADE_POINTS[c.probableGrade];
                predPts += pts * c.credits;
                lowPtsTotal += pts * c.credits;
                highPtsTotal += pts * c.credits;
                return;
            }
            const estPts = Math.min(4.0, Math.max(1.0, baseline - (c.difficulty - 3) * 0.16));
            predPts += estPts * c.credits;
            lowPtsTotal += Math.min(4.0, Math.max(0.7, estPts - 0.3)) * c.credits;
            highPtsTotal += Math.min(4.0, Math.max(0.7, estPts + 0.25)) * c.credits;
        });

        return {
            expected: predPts / totalAfter,
            low: lowPtsTotal / totalAfter,
            high: highPtsTotal / totalAfter,
        };
    }, [enrichedCourses, remainingCourses, safeQualityPoints, totalAfter, current]);

    const retakeCandidates = useMemo(() => {
        if (safeGpaCredits === 0) return [];
        const targetPts = GRADE_POINTS[retakeTargetGrade] ?? 4.0;
        return enrichedCourses
            .filter((c) => c.credits > 0 && c.grade && GRADE_POINTS[c.grade] !== undefined)
            .map((c) => {
                const oldPts = GRADE_POINTS[c.grade];
                const gainPts = Math.max(0, targetPts - oldPts) * c.credits;
                const newGpaCredits = c.grade === 'F' ? safeGpaCredits + c.credits : safeGpaCredits;
                const newCgpa = (safeQualityPoints + gainPts) / newGpaCredits;
                return {
                    ...c,
                    newCgpa,
                    bump: newCgpa - current,
                };
            })
            .filter((item) => item.bump > 0.0005)
            .sort((a, b) => b.bump - a.bump);
    }, [enrichedCourses, safeGpaCredits, safeQualityPoints, current, retakeTargetGrade]);

    const balancedSuggestions = useMemo(() => {
        const basePool = enrichedCourses
            .filter(
                (c) =>
                    !c.passed &&
                    !c.isCurrent &&
                    !c.locked &&
                    !c.isMilestone &&
                    c.credits > 0 &&
                    !RS_ALL_CODES.has(c.code)
            )
            .sort((a, b) => {
                if (a.isRetake !== b.isRetake) return a.isRetake ? -1 : 1;
                if (rsStatus.isUpcoming && !rsStatus.eng101ReadyOrDone) {
                    if (a.code === 'ENG101') return -1;
                    if (b.code === 'ENG101') return 1;
                }
                if (b.chainScore !== a.chainScore) return b.chainScore - a.chainScore;
                return a.semesterId - b.semesterId;
            });

        const holdCseElectives = program === 'CSE' && earnedCreditsTotal < 100;
        const withoutElectives = holdCseElectives
            ? basePool.filter((c) => !c.isElectiveItem)
            : basePool;
        const activePool =
            withoutElectives.length >= Math.min(desiredCoursesCount, basePool.length)
                ? withoutElectives
                : basePool;

        const seenBuckets = new Set();
        const dedupedPool = activePool.filter((c) => {
            const bucket = getSlotBucketKey(c);
            if (seenBuckets.has(bucket)) return false;
            seenBuckets.add(bucket);
            return true;
        });

        const effectiveSize = Math.min(desiredCoursesCount, dedupedPool.length);
        if (effectiveSize === 0) return [];

        const isSingleGenEdAndSingleElective = (courses) =>
            courses.filter((c) => c.isGenEdItem).length <= 1 &&
            courses.filter((c) => c.isElectiveItem).length <= 1;

        const candidatePool = dedupedPool.slice(0, 16);
        let rawCombos = buildCombinations(
            candidatePool,
            effectiveSize,
            isSingleGenEdAndSingleElective,
            320
        );
        if (rawCombos.length === 0) {
            rawCombos = buildCombinations(candidatePool, effectiveSize, null, 200);
        }

        const scored = rawCombos.map((courses) => {
            const totalCredits = courses.reduce((sum, c) => sum + c.credits, 0);
            const labCount = courses.filter((c) => c.hasLab).length;
            const hardCount = courses.filter((c) => c.difficulty >= 4).length;
            const chainScore = courses.reduce((sum, c) => sum + c.chainScore, 0);
            const avgDifficulty =
                courses.reduce((sum, c) => sum + c.difficulty, 0) / courses.length;

            const balanceScore =
                100 +
                chainScore * 5.5 -
                Math.max(0, labCount - 2) * 16 -
                Math.max(0, hardCount - 1) * 14 -
                Math.abs(avgDifficulty - 2.95) * 6;

            return {
                id: courses.map((c) => c.code).join('+'),
                courses,
                totalCredits,
                labCount,
                chainScore,
                avgDifficulty,
                balanceScore,
            };
        });

        const top = [...scored].sort((a, b) => b.balanceScore - a.balanceScore).slice(0, 3);
        const maxChainId = [...top].sort((a, b) => b.chainScore - a.chainScore)[0]?.id;
        const lightestId = [...top].sort((a, b) => a.avgDifficulty - b.avgDifficulty)[0]?.id;

        return top.map((combo, idx) => {
            let optionTitle = 'Balanced option';
            if (idx === 0) optionTitle = 'Best balance';
            else if (combo.id === maxChainId) optionTitle = 'Unlocks most courses';
            else if (combo.id === lightestId) optionTitle = 'Lighter load';
            return {
                ...combo,
                optionTitle,
                isRecommended: idx === 0,
            };
        });
    }, [enrichedCourses, desiredCoursesCount, rsStatus, program, earnedCreditsTotal]);

    const teasers = useMemo(() => {
        const list = {};
        if (goalBreakdown.status === 'active') {
            list.goal = `Need ~${goalBreakdown.requiredAvg.toFixed(2)} avg (${goalBreakdown.neededLetter})`;
        } else if (goalBreakdown.status === 'secured') {
            list.goal = `Goal ${targetNum.toFixed(2)} secured`;
        }

        if (remainingCourses.length > 0 && totalAfter > 0) {
            list.predict = `Range: ${difficultyPrediction.low.toFixed(2)} – ${difficultyPrediction.high.toFixed(2)}`;
        }

        if (retakeCandidates.length > 0) {
            const topRetake = retakeCandidates[0];
            list.retake = `Best retake: ${topRetake.displayCode} +${topRetake.bump.toFixed(2)}`;
        }

        if (balancedSuggestions.length > 0) {
            const bestCombo = balancedSuggestions[0];
            list.schedule = `Top mix: ${bestCombo.totalCredits} cr · ${bestCombo.labCount} lab${bestCombo.labCount === 1 ? '' : 's'}`;
        }
        return list;
    }, [
        goalBreakdown,
        targetNum,
        remainingCourses.length,
        totalAfter,
        difficultyPrediction,
        retakeCandidates,
        balancedSuggestions,
    ]);

    return (
        <section
            aria-label="Plan this semester"
            className="print:hidden cf-card p-6 space-y-6"
        >
            <div className="flex flex-col gap-4">
                <div>
                    <h2 className="text-[20px] font-semibold tracking-[-0.02em]">Plan this semester</h2>
                    <p className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>
                        {takeaway}
                    </p>
                </div>

                {onToggleCurrent && currentSemStats.eligibleAll.length > 0 && (
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                        <input
                            type="search"
                            value={courseSearch}
                            onChange={(e) => {
                                setCourseSearch(e.target.value);
                                setCourseToAdd('');
                            }}
                            placeholder="Filter courses..."
                            aria-label="Filter available courses for current semester"
                            className="input input-sm min-h-11 sm:w-40 text-sm"
                            style={{ backgroundColor: 'var(--surface-2)', borderColor: 'var(--border)' }}
                        />
                        <select
                            value={courseToAdd}
                            onChange={(e) => setCourseToAdd(e.target.value)}
                            aria-label="Select course to add"
                            className="select select-sm min-h-11 flex-1 text-sm"
                            style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
                        >
                            <option value="">Choose course to add</option>
                            {currentSemStats.eligibleFiltered.map((c) => (
                                <option key={c.code} value={c.code}>
                                    {c.displayCode} — {c.displayTitle} ({c.credits} cr)
                                </option>
                            ))}
                        </select>
                        <button
                            type="button"
                            disabled={!courseToAdd}
                            onClick={() => {
                                const found = currentSemStats.eligibleFiltered.find(
                                    (c) => c.code === courseToAdd
                                );
                                if (found) {
                                    onToggleCurrent(found);
                                    setCourseToAdd('');
                                }
                            }}
                            className="min-h-11 px-5 rounded-xl text-sm font-semibold cursor-pointer disabled:opacity-40"
                            style={{
                                backgroundColor: 'var(--accent)',
                                color: 'var(--accent-contrast)',
                            }}
                        >
                            Add
                        </button>
                    </div>
                )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
                <div
                    className="md:col-span-7 cf-hero-tint rounded-[16px] p-5 flex flex-col justify-between"
                    style={{ border: '1px solid var(--border)' }}
                >
                    <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--accent)' }}>
                        Projected CGPA
                    </div>
                    <div className="mt-2 flex items-baseline gap-3 flex-wrap">
                        <span className="text-[48px] leading-none font-bold tracking-[-0.03em] tabular-nums">
                            {currentSemStats.probableCgpa.toFixed(2)}
                        </span>
                        {currentSemStats.activeList.length > 0 && (
                            <span
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold tabular-nums"
                                style={
                                    probableDelta >= 0
                                        ? {
                                            backgroundColor: 'rgba(22, 163, 74, 0.14)',
                                            color: 'var(--success)',
                                        }
                                        : {
                                            backgroundColor: 'rgba(220, 38, 38, 0.14)',
                                            color: 'var(--danger)',
                                        }
                                }
                            >
                                <span>{probableDelta >= 0 ? '▲' : '▼'}</span>
                                <span>{Math.abs(probableDelta).toFixed(2)}</span>
                            </span>
                        )}
                    </div>
                </div>

                <div className="md:col-span-5 grid grid-cols-2 md:grid-cols-1 gap-4">
                    <div
                        className="rounded-[16px] p-4"
                        style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)' }}
                    >
                        <div className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                            Current semester GPA
                        </div>
                        <div className="text-[32px] leading-tight font-bold tracking-[-0.02em] tabular-nums mt-1">
                            {currentSemStats.semGpa.toFixed(2)}
                        </div>
                    </div>

                    <div
                        className="rounded-[16px] p-4"
                        style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)' }}
                    >
                        <div className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>Takeaway</div>
                        <div className="text-sm font-medium mt-1 leading-snug">
                            {currentSemStats.activeList.length === 0
                                ? 'No courses selected yet.'
                                : `${currentSemStats.activeList.length} courses · ${currentSemStats.curLabs} lab${currentSemStats.curLabs === 1 ? '' : 's'
                                }`}
                        </div>
                    </div>
                </div>
            </div>

            {currentSemStats.activeList.length > 0 && (
                <div
                    className="rounded-[16px] overflow-hidden"
                    style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)' }}
                >
                    {currentSemStats.activeList.map((c, idx) => (
                        <div
                            key={c.code}
                            className="group px-4 py-3 flex items-center justify-between gap-3"
                            style={{
                                borderTop: idx > 0 ? '1px solid var(--border)' : 'none',
                            }}
                        >
                            <div className="min-w-0 flex items-center gap-2.5 flex-wrap">
                                <span
                                    title={`Difficulty: ${getDifficultyText(c.difficulty)}`}
                                    aria-label={`Difficulty: ${getDifficultyText(c.difficulty)}`}
                                    className="w-2 h-2 rounded-full shrink-0"
                                    style={{ backgroundColor: getDifficultyColor(c.difficulty) }}
                                />
                                <span className="font-mono text-sm font-bold tracking-tight">
                                    {c.displayCode}
                                </span>
                                <span className="text-sm font-normal truncate" style={{ color: 'var(--text)' }}>
                                    {c.displayTitle}
                                </span>
                                <span className="text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
                                    {c.credits} cr
                                </span>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                                <select
                                    value={c.probableGrade}
                                    onChange={(e) => onProbableGradeChange?.(c.code, e.target.value)}
                                    aria-label={`Probable grade for ${c.displayCode}`}
                                    className={`min-h-8 px-2.5 rounded-full border text-xs font-semibold tabular-nums cursor-pointer appearance-none text-center ${getGradePillClass(
                                        c.probableGrade
                                    )}`}
                                >
                                    {WHAT_IF_GRADES.map((g) => (
                                        <option key={g} value={g}>
                                            {g} ({GRADE_POINTS[g].toFixed(1)})
                                        </option>
                                    ))}
                                </select>
                                <button
                                    type="button"
                                    onClick={() => onToggleCurrent?.(c)}
                                    aria-label={`Remove ${c.displayCode}`}
                                    title={`Remove ${c.displayCode}`}
                                    className="min-w-11 min-h-11 sm:min-w-8 sm:min-h-8 flex items-center justify-center rounded-lg opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100 cursor-pointer"
                                    style={{ color: 'var(--danger)' }}
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            <div className="pt-8 space-y-4" style={{ borderTop: '1px solid var(--border)' }}>
                <div>
                    <h3 className="text-[16px] font-semibold tracking-[-0.015em]">
                        CGPA Tools
                    </h3>
                    <p className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>
                        Plan ahead and see how your grades change your CGPA.
                    </p>
                </div>

                <div
                    role="group"
                    aria-label="CGPA Tools"
                    className="grid grid-cols-2 sm:grid-cols-4 gap-3"
                >
                    {TOOLS.map((tool) => {
                        const isSelected = activeTool === tool.id;
                        const teaser = teasers[tool.id];
                        return (
                            <button
                                key={tool.id}
                                type="button"
                                aria-pressed={isSelected}
                                onClick={() => setActiveTool(isSelected ? null : tool.id)}
                                className="cf-card cf-card-interactive relative text-left p-4 flex flex-col justify-between gap-3 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2"
                                style={{
                                    backgroundColor: isSelected ? 'var(--accent-soft)' : 'var(--surface)',
                                    border: isSelected ? '2px solid var(--accent)' : '1px solid var(--border)',
                                    outlineColor: 'var(--accent)',
                                }}
                            >
                                <div className="space-y-2.5">
                                    <div
                                        className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                                        style={{
                                            backgroundColor: 'var(--accent-soft)',
                                            color: 'var(--accent)',
                                        }}
                                    >
                                        <ToolIcon id={tool.id} />
                                    </div>
                                    <div className="space-y-1">
                                        <div className="text-sm font-semibold leading-snug">
                                            {tool.label}
                                        </div>
                                        <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                                            {tool.description}
                                        </p>
                                    </div>
                                </div>

                                <div className="space-y-1.5">
                                    {teaser && (
                                        <div className="text-xs font-semibold tabular-nums" style={{ color: 'var(--accent)' }}>
                                            {teaser}
                                        </div>
                                    )}
                                    {isSelected && (
                                        <div
                                            className="h-0.5 w-8 rounded-full"
                                            style={{ backgroundColor: 'var(--accent)' }}
                                            aria-hidden="true"
                                        />
                                    )}
                                </div>
                            </button>
                        );
                    })}
                </div>

                {activeTool === 'goal' && (
                    <div
                        className="cf-card p-6 space-y-4"
                        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
                    >
                        <div className="flex flex-wrap items-center gap-3">
                            <label className="text-sm font-medium">Target CGPA</label>
                            <input
                                type="number"
                                min="0"
                                max="4"
                                step="0.05"
                                value={target}
                                onChange={(e) => setTarget(e.target.value)}
                                className="input input-sm min-h-11 w-24 tabular-nums"
                                style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
                            />
                            <span className="text-sm" style={{ color: 'var(--text-muted)' }}>
                                {goalBreakdown.status === 'active'
                                    ? `Need ~${goalBreakdown.requiredAvg.toFixed(2)} average (${goalBreakdown.neededLetter}) across ${remaining} remaining credits.`
                                    : goalBreakdown.message}
                            </span>
                        </div>

                        {goalBreakdown.status === 'active' && goalBreakdown.mixes.length > 0 && (
                            <div className="rounded-xl overflow-x-auto" style={{ border: '1px solid var(--border)' }}>
                                <table className="table w-full text-sm">
                                    <thead>
                                        <tr className="text-xs" style={{ borderBottom: '1px solid var(--border)', color: 'var(--text-muted)' }}>
                                            <th>Grade mix</th>
                                            <th className="text-right">Resulting CGPA</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {goalBreakdown.mixes.map((m, idx) => (
                                            <tr
                                                key={`${m.highGrade}-${m.highCount}-${m.lowGrade}-${m.lowCount}`}
                                                style={{ borderTop: idx > 0 ? '1px solid var(--border)' : 'none' }}
                                            >
                                                <td>
                                                    {m.highCount} × {m.highGrade} and {m.lowCount} × {m.lowGrade}
                                                </td>
                                                <td className="text-right font-semibold tabular-nums">
                                                    {m.resultingCgpa.toFixed(2)}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        <div className="flex flex-wrap items-center gap-2.5 pt-3" style={{ borderTop: '1px solid var(--border)' }}>
                            <span className="text-sm" style={{ color: 'var(--text-muted)' }}>What if I earn</span>
                            <select
                                value={whatIfGrade}
                                onChange={(e) => setWhatIfGrade(e.target.value)}
                                aria-label="What-if grade"
                                className="select select-sm min-h-11"
                                style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
                            >
                                {WHAT_IF_GRADES.map((g) => (
                                    <option key={g} value={g}>
                                        {g}
                                    </option>
                                ))}
                            </select>
                            <span className="text-sm" style={{ color: 'var(--text-muted)' }}>in</span>
                            <select
                                value={semChoice}
                                onChange={(e) => setSemChoice(e.target.value)}
                                aria-label="What-if scope"
                                className="select select-sm min-h-11"
                                style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
                            >
                                <option value="all">all remaining ({remaining} cr)</option>
                                {perSemester.map((r) => (
                                    <option key={r.id} value={r.id}>
                                        {r.label} ({r.credits} cr)
                                    </option>
                                ))}
                            </select>
                            {whatIfCredits > 0 && (
                                <span className="text-sm font-semibold tabular-nums ml-1">
                                    → {projected.toFixed(2)} ({delta >= 0 ? '+' : ''}
                                    {delta.toFixed(2)})
                                </span>
                            )}
                        </div>

                        {customMixResult && (
                            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 text-sm" style={{ borderTop: '1px solid var(--border)' }}>
                                <div className="flex flex-wrap items-center gap-2.5">
                                    {['A', 'A-', 'B+', 'B'].map((gKey) => (
                                        <label key={gKey} className="inline-flex items-center gap-1.5 text-xs">
                                            <span className="font-medium">{gKey}</span>
                                            <input
                                                type="number"
                                                min="0"
                                                max={customMixResult.totalRem}
                                                value={mixCounts[gKey] ?? 0}
                                                onChange={(e) =>
                                                    setMixCounts((prev) => ({
                                                        ...prev,
                                                        [gKey]: Math.max(
                                                            0,
                                                            parseInt(e.target.value || '0', 10)
                                                        ),
                                                    }))
                                                }
                                                className="input input-xs min-h-9 w-14 tabular-nums"
                                                style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
                                            />
                                        </label>
                                    ))}
                                </div>
                                <div className="font-semibold tabular-nums">
                                    Projected CGPA: {customMixResult.finalCgpa.toFixed(2)}
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {activeTool === 'predict' && (
                    <div
                        className="cf-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
                    >
                        <div>
                            <div className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                                Estimated final CGPA
                            </div>
                            <div className="text-[32px] font-bold tabular-nums mt-0.5">
                                {difficultyPrediction.expected.toFixed(2)}
                            </div>
                        </div>
                        <div className="text-sm tabular-nums" style={{ color: 'var(--text-muted)' }}>
                            Expected range: {difficultyPrediction.low.toFixed(2)} –{' '}
                            {difficultyPrediction.high.toFixed(2)}
                        </div>
                    </div>
                )}

                {activeTool === 'retake' && (
                    <div
                        className="cf-card p-6 space-y-4"
                        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
                    >
                        <div className="flex items-center gap-2.5">
                            <label className="text-sm" style={{ color: 'var(--text-muted)' }}>
                                Target grade if retaken
                            </label>
                            <select
                                value={retakeTargetGrade}
                                onChange={(e) => setRetakeTargetGrade(e.target.value)}
                                className="select select-sm min-h-11"
                                style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
                            >
                                {['A', 'A-', 'B+', 'B'].map((g) => (
                                    <option key={g} value={g}>
                                        {g}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {retakeCandidates.length === 0 ? (
                            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                                No courses below {retakeTargetGrade} with a retake gain.
                            </p>
                        ) : (
                            <div className="rounded-xl overflow-x-auto" style={{ border: '1px solid var(--border)' }}>
                                <table className="table w-full text-sm">
                                    <thead>
                                        <tr className="text-xs" style={{ borderBottom: '1px solid var(--border)', color: 'var(--text-muted)' }}>
                                            <th>Course</th>
                                            <th>Grade</th>
                                            <th className="text-right">New CGPA</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {retakeCandidates.slice(0, 5).map((item, idx) => (
                                            <tr
                                                key={item.code}
                                                style={{ borderTop: idx > 0 ? '1px solid var(--border)' : 'none' }}
                                            >
                                                <td className="font-mono font-semibold">{item.displayCode}</td>
                                                <td>{item.grade}</td>
                                                <td className="text-right font-semibold tabular-nums">
                                                    {item.newCgpa.toFixed(2)} (+{item.bump.toFixed(2)})
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                )}

                {activeTool === 'schedule' && (
                    <div
                        className="cf-card p-6 space-y-4"
                        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
                    >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-sm" style={{ color: 'var(--text-muted)' }}>
                                Courses per semester
                            </span>
                            <div
                                className="inline-flex gap-1 p-0.5 rounded-lg"
                                style={{ backgroundColor: 'var(--surface-2)', border: '1px solid var(--border)' }}
                            >
                                {[3, 4, 5].map((n) => (
                                    <button
                                        key={n}
                                        type="button"
                                        onClick={() => setDesiredCoursesCount(n)}
                                        className="min-h-10 px-3.5 rounded-md text-xs font-medium cursor-pointer"
                                        style={{
                                            backgroundColor: desiredCoursesCount === n ? 'var(--surface)' : 'transparent',
                                            fontWeight: desiredCoursesCount === n ? 600 : 500,
                                            color: desiredCoursesCount === n ? 'var(--text)' : 'var(--text-muted)',
                                        }}
                                    >
                                        {n}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {rsStatus.isUpcoming && (
                            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                                Residential Semester note: RS typically covers {rsStatus.rsCourseList.join(', ')}. Avoid taking ENG102 on campus before RS if you prefer ENG102 during RS.
                            </p>
                        )}

                        {preThesisAdvice && (
                            <p className="text-xs font-medium">
                                {preThesisAdvice.message}
                            </p>
                        )}

                        {balancedSuggestions.length === 0 ? (
                            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                                No additional unlocked courses available to combine right now.
                            </p>
                        ) : (
                            <div className="grid grid-cols-1 gap-4">
                                {balancedSuggestions.map((combo) => (
                                    <div
                                        key={combo.id}
                                        className="rounded-[16px] p-5 space-y-3"
                                        style={{
                                            backgroundColor: combo.isRecommended ? 'var(--accent-soft)' : 'var(--surface)',
                                            border: combo.isRecommended ? '2px solid var(--accent)' : '1px solid var(--border)',
                                        }}
                                    >
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <div className="flex items-center gap-2">
                                                <span className="text-sm font-semibold">
                                                    {combo.optionTitle}
                                                </span>
                                                {combo.isRecommended && (
                                                    <span
                                                        className="px-2.5 py-0.5 rounded-full text-xs font-semibold"
                                                        style={{
                                                            backgroundColor: 'var(--accent)',
                                                            color: 'var(--accent-contrast)',
                                                        }}
                                                    >
                                                        Recommended
                                                    </span>
                                                )}
                                            </div>
                                            <div className="flex items-center gap-1.5 text-xs">
                                                <span
                                                    className="px-2.5 py-0.5 rounded-full font-medium tabular-nums"
                                                    style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)' }}
                                                >
                                                    {combo.totalCredits} cr
                                                </span>
                                                <span
                                                    className="px-2.5 py-0.5 rounded-full font-medium tabular-nums"
                                                    style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)' }}
                                                >
                                                    {combo.labCount} lab{combo.labCount === 1 ? '' : 's'}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="flex flex-wrap gap-2">
                                            {combo.courses.map((c) => (
                                                <span
                                                    key={c.code}
                                                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs"
                                                    style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)' }}
                                                >
                                                    <span
                                                        className="w-1.5 h-1.5 rounded-full"
                                                        style={{ backgroundColor: getDifficultyColor(c.difficulty) }}
                                                        aria-hidden="true"
                                                    />
                                                    <span className="font-mono font-semibold">
                                                        {c.displayCode}
                                                    </span>
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </section>
    );
}