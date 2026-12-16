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

const RS_CORE_CODES = new Set(['BNG103', 'DEV/EMB101', 'HUM103']);
const RS_ALL_CODES = new Set(['BNG103', 'DEV/EMB101', 'HUM103', 'ENG102']);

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
    if (course.isGenEdSlot) {
        return 'SLOT_GENED';
    }
    if (course.isElectiveSlot) {
        return 'SLOT_ELECTIVE';
    }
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

    const [activeTab, setActiveTab] = useState('current');
    const [target, setTarget] = useState('3.50');
    const [semChoice, setSemChoice] = useState('all');
    const [whatIfGrade, setWhatIfGrade] = useState('A-');
    const [mixCounts, setMixCounts] = useState({ A: 4, 'A-': 4, 'B+': 2, B: 0 });
    const [retakeTargetGrade, setRetakeTargetGrade] = useState('A');
    const [desiredCoursesCount, setDesiredCoursesCount] = useState(4);
    const [courseToAdd, setCourseToAdd] = useState('');

    const earnedCreditsTotal = useMemo(() => {
        let earned = 0;
        safeSemesters.forEach((sem) => {
            (sem.courses || []).forEach((c) => {
                const g = safeCompleted[c.code];
                const cr = Number(c.credits) || 0;
                if (g && g !== 'F' && cr > 0) {
                    earned += cr;
                }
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
                const pickedCode =
                    safeElective[c.code]?.code || safeGenEd[c.code]?.code || '';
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
                            ? '1 GenEd Course'
                            : '1 Elective Course'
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

    const preThesisAdvice = useMemo(() => {
        if (earnedCreditsTotal < 75) return null;

        const pre1 = enrichedCourses.find((c) => c.code === 'PRE-THESIS-1');
        const pre2 = enrichedCourses.find((c) => c.code === 'PRE-THESIS-2');

        if (pre1 && !pre1.passed) {
            return {
                code: 'PRE-THESIS-1',
                message: `You have earned ${earnedCreditsTotal} credits (75+ threshold reached). Register for PRE-THESIS-1 alongside your suggested courses.`,
            };
        }
        if (pre1?.passed && pre2 && !pre2.passed && !pre2.locked) {
            return {
                code: 'PRE-THESIS-2',
                message: `PRE-THESIS-1 is done and you have ${earnedCreditsTotal} earned credits. Take PRE-THESIS-2 alongside your suggested courses.`,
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
        const eng101ReadyOrDone = Boolean(eng101?.passed || eng101?.isCurrent);
        const eng102Done = Boolean(eng102?.passed || eng102?.isCurrent);

        const isNextLikely = earnedCreditsTotal >= 15;

        const rsCourseList = [
            'BNG103',
            'DEV/EMB101',
            'HUM103',
            eng101ReadyOrDone && !eng102Done ? 'ENG102' : 'BU201 (GenEd)',
        ];

        return {
            isUpcoming: true,
            isNextLikely,
            eng101ReadyOrDone,
            eng102Done,
            rsCourseList,
        };
    }, [enrichedCourses, earnedCreditsTotal]);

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
        const postGpaCredits = safeGpaCredits + curCredits;
        const postQualityPts = safeQualityPoints + curQualityPts;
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
    }, [enrichedCourses, safeGpaCredits, safeQualityPoints]);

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

    const current = safeGpaCredits > 0 ? safeQualityPoints / safeGpaCredits : 0;
    const totalAfter = safeGpaCredits + remaining;

    const targetNum = parseFloat(target);
    const targetValid = !Number.isNaN(targetNum) && targetNum >= 0 && targetNum <= 4;

    const goalBreakdown = useMemo(() => {
        if (remaining === 0 || remainingCourses.length === 0) {
            return {
                status: 'done',
                message: 'You have no ungraded credit courses left, so your CGPA is final.',
            };
        }
        if (!targetValid) {
            return {
                status: 'invalid',
                message: 'Enter a target CGPA between 0.00 and 4.00.',
            };
        }

        const requiredAvg = (targetNum * totalAfter - safeQualityPoints) / remaining;
        if (requiredAvg > 4 + 1e-9) {
            return {
                status: 'unreachable',
                requiredAvg,
                message: `Not reachable — even getting A (4.0) in all ${remainingCourses.length} remaining courses gives ${((safeQualityPoints + 4 * remaining) / totalAfter).toFixed(2)}.`,
            };
        }
        if (requiredAvg <= 0) {
            return {
                status: 'secured',
                requiredAvg: 0,
                message: `Already secured! Even passing all ${remainingCourses.length} remaining courses with D (1.0) keeps you above ${targetNum.toFixed(2)}.`,
            };
        }

        const neededLetter = (GRADE_STEPS.find(([, pts]) => pts >= requiredAvg - 1e-9) || ['A'])[0];

        const candidatePairs = [
            ['A', 'A-'],
            ['A', 'B+'],
            ['A', 'B'],
            ['A-', 'B+'],
            ['A-', 'B'],
            ['B+', 'B'],
            ['B', 'C+'],
        ];

        const mixes = [];
        const seenSignatures = new Set();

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
            const sig = `${solved.highGrade}:${solved.highCount}|${solved.lowGrade}:${solved.lowCount}`;
            if (seenSignatures.has(sig)) return;
            seenSignatures.add(sig);
            mixes.push(solved);
        });

        const straightBenchmarks = ['A', 'A-', 'B+', 'B', 'C+'].map((g) => {
            const pts = GRADE_POINTS[g];
            const finalCg = (safeQualityPoints + pts * remaining) / totalAfter;
            return {
                grade: g,
                pts,
                finalCg,
                hitsTarget: finalCg + 1e-9 >= targetNum,
                diff: finalCg - targetNum,
            };
        });

        return {
            status: 'active',
            requiredAvg,
            neededLetter,
            totalCoursesLeft: remainingCourses.length,
            mixes: mixes.slice(0, 4),
            straightBenchmarks,
        };
    }, [remaining, remainingCourses, targetValid, targetNum, totalAfter, safeQualityPoints]);

    const maxCgpa = totalAfter > 0 ? (safeQualityPoints + 4 * remaining) / totalAfter : 0;
    const minCgpa = totalAfter > 0 ? safeQualityPoints / totalAfter : 0;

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
        const remAfterA = Math.max(0, totalRem - countA);
        const countAMinus = Math.max(0, Math.min(remAfterA, Number(mixCounts['A-']) || 0));
        const remAfterAMinus = Math.max(0, remAfterA - countAMinus);
        const countBPlus = Math.max(0, Math.min(remAfterAMinus, Number(mixCounts['B+']) || 0));
        const remAfterBPlus = Math.max(0, remAfterAMinus - countBPlus);
        const countB = Math.max(0, Math.min(remAfterBPlus, Number(mixCounts.B) || 0));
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

        const finalCgpa = totalAfter > 0 ? (safeQualityPoints + addedPts) / totalAfter : 0;
        return {
            totalRem,
            countA,
            countAMinus,
            countBPlus,
            countB,
            countRest,
            finalCgpa,
            delta: finalCgpa - current,
        };
    }, [remainingCourses, mixCounts, totalAfter, safeQualityPoints, current]);

    const difficultyPrediction = useMemo(() => {
        if (remainingCourses.length === 0 || totalAfter <= 0) {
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
            if (weightSum > 0) baseline = normSum / weightSum;
        }

        let predQualityPoints = safeQualityPoints;
        let lowQualityPoints = safeQualityPoints;
        let highQualityPoints = safeQualityPoints;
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
        const partialNote =
            dedupedPool.length > 0 && dedupedPool.length < desiredCoursesCount
                ? `Only ${dedupedPool.length} non-RS unlocked course${dedupedPool.length === 1 ? '' : 's'} available right now — showing ${effectiveSize}-course combination${effectiveSize === 1 ? '' : 's'}.`
                : '';

        if (effectiveSize === 0) {
            return {
                combinations: [],
                effectiveSize: 0,
                partialNote: '',
                hasGenEdBufferSaved: false,
            };
        }

        const isSingleGenEdAndSingleElective = (courses) => {
            const genEdCount = courses.filter((c) => c.isGenEdItem).length;
            const electiveCount = courses.filter((c) => c.isElectiveItem).length;
            return genEdCount <= 1 && electiveCount <= 1;
        };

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
            const veryHardCount = courses.filter((c) => c.difficulty >= 5).length;
            const easyCount = courses.filter((c) => c.difficulty <= 2).length;
            const genEdCount = courses.filter((c) => c.isGenEdItem).length;
            const electiveCount = courses.filter((c) => c.isElectiveItem).length;
            const chainScore = courses.reduce((sum, c) => sum + c.chainScore, 0);
            const totalDownstream = courses.reduce((sum, c) => sum + c.totalChainCount, 0);
            const avgDifficulty =
                courses.reduce((sum, c) => sum + c.difficulty, 0) / courses.length;
            const retakeCount = courses.filter((c) => c.isRetake).length;
            const hasEng101 = courses.some((c) => c.code === 'ENG101');

            const multiGenEdPenalty = genEdCount > 1 ? (genEdCount - 1) * 80 : 0;
            const multiElectivePenalty = electiveCount > 1 ? (electiveCount - 1) * 80 : 0;

            let labPenalty = 0;
            if (labCount > 3) labPenalty = (labCount - 3) * 30;
            else if (labCount === 3) labPenalty = 6;

            let difficultyPenalty = 0;
            if (veryHardCount >= 2) difficultyPenalty += (veryHardCount - 1) * 18;
            if (hardCount >= 3) difficultyPenalty += (hardCount - 2) * 22;
            if (hardCount === 3 && labCount >= 3) difficultyPenalty += 14;
            if (easyCount === courses.length && courses.length >= 4) difficultyPenalty += 10;

            const eng101Bonus =
                rsStatus.isUpcoming && !rsStatus.eng101ReadyOrDone && hasEng101 ? 22 : 0;

            const earlySemBonus =
                courses.reduce((sum, c) => sum + Math.max(0, 14 - c.semesterId), 0) * 0.35;

            const balanceScore =
                100 +
                chainScore * 5.5 +
                retakeCount * 10 +
                eng101Bonus +
                earlySemBonus -
                multiGenEdPenalty -
                multiElectivePenalty -
                labPenalty -
                difficultyPenalty -
                Math.abs(avgDifficulty - 2.95) * 6;

            const recommendedScore =
                balanceScore +
                chainScore * 2.5 -
                Math.max(0, labCount - 2) * 14 -
                Math.max(0, hardCount - 1) * 10;

            let labBadge = 'Theory-Only';
            if (labCount === 1) labBadge = '1 Lab';
            else if (labCount === 2) labBadge = '2 Labs (Ideal)';
            else if (labCount === 3) labBadge = '3 Labs (Doable)';
            else if (labCount > 3) labBadge = `${labCount} Labs (Heavy)`;

            const signature = courses
                .map((c) => getSlotBucketKey(c))
                .sort()
                .join('|');

            return {
                id: courses.map((c) => c.code).join('+'),
                signature,
                courses,
                totalCredits,
                labCount,
                labBadge,
                hardCount,
                genEdCount,
                electiveCount,
                chainScore,
                totalDownstream,
                avgDifficulty,
                balanceScore,
                recommendedScore,
            };
        });

        const byBalance = [...scored].sort((a, b) => b.balanceScore - a.balanceScore);
        const byUnlock = [...scored].sort(
            (a, b) => b.chainScore - a.chainScore || b.balanceScore - a.balanceScore
        );
        const byLighter = [...scored].sort((a, b) => {
            const aMulti = a.genEdCount > 1 || a.electiveCount > 1 ? 1 : 0;
            const bMulti = b.genEdCount > 1 || b.electiveCount > 1 ? 1 : 0;
            if (aMulti !== bMulti) return aMulti - bMulti;
            if (Math.abs(a.avgDifficulty - b.avgDifficulty) > 0.05) {
                return a.avgDifficulty - b.avgDifficulty;
            }
            return a.labCount - b.labCount;
        });
        const byRecommended = [...scored].sort((a, b) => b.recommendedScore - a.recommendedScore);

        const picked = [];
        const usedSignatures = new Set();

        const overlapRatio = (a, b) => {
            const setA = new Set(a.courses.map((c) => getSlotBucketKey(c)));
            const setB = new Set(b.courses.map((c) => getSlotBucketKey(c)));
            let shared = 0;
            setA.forEach((k) => {
                if (setB.has(k)) shared += 1;
            });
            return shared / Math.max(1, Math.min(setA.size, setB.size));
        };

        const tryAdd = (list, tag, reason, allowHighOverlap = false) => {
            if (picked.length >= 4) return;
            const candidate = list.find((item) => {
                if (usedSignatures.has(item.signature)) return false;
                if (allowHighOverlap) return true;
                return picked.every((existing) => overlapRatio(existing, item) < 0.75);
            });
            if (!candidate) return;
            usedSignatures.add(candidate.signature);
            picked.push({ ...candidate, tag, reason });
        };

        tryAdd(
            byBalance,
            'Best Overall Balance',
            'Balances course difficulty, lab count, and GenEd pacing so later semesters stay manageable.',
            true
        );

        tryAdd(
            byUnlock,
            'Unlocks More Courses',
            'Prioritizes courses that open multi-step prerequisite chains so you do not get blocked later.',
            false
        );

        tryAdd(
            byLighter,
            'Lighter Combination',
            'Uses lower-difficulty courses and keeps GenEd slots saved for tougher semesters ahead.',
            false
        );

        tryAdd(
            byRecommended,
            'Recommended Next',
            'Recommended pacing mix that advances prerequisite chains while keeping labs and difficulty comfortable.',
            false
        );

        if (picked.length < 4) {
            tryAdd(
                byUnlock,
                'Unlocks More Courses',
                'Prioritizes courses that open multi-step prerequisite chains so you do not get blocked later.',
                true
            );
            tryAdd(
                byLighter,
                'Lighter Combination',
                'Uses lower-difficulty courses and keeps GenEd slots saved for tougher semesters ahead.',
                true
            );
            tryAdd(
                byRecommended,
                'Recommended Next',
                'Recommended pacing mix that advances prerequisite chains while keeping labs and difficulty comfortable.',
                true
            );
        }

        const hasGenEdBufferSaved = enrichedCourses.some(
            (c) => c.isGenEdItem && !c.passed && !c.isCurrent
        );

        return {
            combinations: picked,
            effectiveSize,
            partialNote,
            hasGenEdBufferSaved,
        };
    }, [enrichedCourses, desiredCoursesCount, rsStatus, program, earnedCreditsTotal]);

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
                            Current semester probable CGPA, target solver, grade-risk predictor, retake analyzer &amp; multi-combo semester planner.
                        </span>
                    </span>
                </span>
                <ChevronDown className="w-5 h-5 text-base-content/60 transition-transform group-open:rotate-180" />
            </summary>

            <div className="px-5 pb-5 space-y-4">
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
                                            From {current.toFixed(2)} ({safeGpaCredits} → {currentSemStats.postGpaCredits} Cr)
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
                                                <th>Difficulty</th>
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

                {activeTab === 'goal' && (
                    <div className="grid gap-4 lg:grid-cols-2">
                        <div className="rounded-xl border border-base-300 bg-base-200/40 p-4 space-y-3.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                    <h3 className="text-sm font-semibold">Target CGPA Course Breakdown</h3>
                                    <p className="text-xs text-base-content/65">
                                        Exact course counts needed across your {remainingCourses.length} ungraded courses ({remaining} Cr).
                                    </p>
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <input
                                        type="number"
                                        min="0"
                                        max="4"
                                        step="0.05"
                                        value={target}
                                        onChange={(e) => setTarget(e.target.value)}
                                        className="input input-sm w-24 font-mono font-bold"
                                        aria-label="Target CGPA"
                                    />
                                    {['3.30', '3.50', '3.70', '3.80'].map((preset) => (
                                        <button
                                            key={preset}
                                            type="button"
                                            onClick={() => setTarget(preset)}
                                            className={`btn btn-xs font-mono ${target === preset ? 'btn-primary' : 'btn-ghost'
                                                }`}
                                        >
                                            {preset}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {goalBreakdown.status !== 'active' ? (
                                <p className="text-sm text-base-content/80 bg-base-100 border border-base-300 rounded-xl p-3">
                                    {goalBreakdown.message}
                                </p>
                            ) : (
                                <>
                                    <div className="rounded-xl border border-base-300 bg-base-100 p-3 flex flex-wrap items-center justify-between gap-2">
                                        <div>
                                            <div className="text-[11px] uppercase tracking-wide text-base-content/60">
                                                Required Average Across Remaining {remaining} Cr
                                            </div>
                                            <div className="font-mono text-2xl font-bold text-primary">
                                                {goalBreakdown.requiredAvg.toFixed(2)}{' '}
                                                <span className="text-sm font-normal text-base-content/70">
                                                    (~{goalBreakdown.neededLetter} average)
                                                </span>
                                            </div>
                                        </div>
                                        <div className="text-right text-xs text-base-content/65">
                                            <div>Max Possible: <span className="font-mono font-bold text-base-content">{maxCgpa.toFixed(2)}</span></div>
                                            <div>Min Possible: <span className="font-mono font-bold text-base-content">{minCgpa.toFixed(2)}</span></div>
                                        </div>
                                    </div>

                                    {goalBreakdown.mixes.length > 0 && (
                                        <div className="space-y-1.5">
                                            <div className="text-xs font-semibold text-base-content/80">
                                                Concrete Ways to Hit {targetNum.toFixed(2)} ({goalBreakdown.totalCoursesLeft} Courses Left):
                                            </div>
                                            <div className="space-y-1.5">
                                                {goalBreakdown.mixes.map((m) => (
                                                    <div
                                                        key={`${m.highGrade}-${m.highCount}-${m.lowGrade}-${m.lowCount}`}
                                                        className="rounded-lg border border-base-300 bg-base-100 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
                                                    >
                                                        <div className="space-x-1.5">
                                                            {m.highCount > 0 && (
                                                                <span className="badge badge-sm badge-success badge-soft font-mono font-bold">
                                                                    {m.highCount} × {m.highGrade} ({m.highPts.toFixed(1)})
                                                                </span>
                                                            )}
                                                            {m.highCount > 0 && m.lowCount > 0 && (
                                                                <span className="text-base-content/50">+</span>
                                                            )}
                                                            {m.lowCount > 0 && (
                                                                <span className="badge badge-sm badge-info badge-soft font-mono font-bold">
                                                                    {m.lowCount} × {m.lowGrade} ({m.lowPts.toFixed(1)})
                                                                </span>
                                                            )}
                                                        </div>
                                                        <span className="font-mono font-semibold text-primary">
                                                            → {m.resultingCgpa.toFixed(2)} CGPA
                                                        </span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    <div className="overflow-x-auto rounded-lg border border-base-300 bg-base-100">
                                        <table className="table table-xs w-full">
                                            <thead className="bg-base-200">
                                                <tr>
                                                    <th>If All {goalBreakdown.totalCoursesLeft} Courses Get</th>
                                                    <th>Final CGPA</th>
                                                    <th className="text-right">Status vs {targetNum.toFixed(2)}</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {goalBreakdown.straightBenchmarks.map((b) => (
                                                    <tr key={b.grade}>
                                                        <td className="font-mono font-bold">
                                                            All {b.grade} ({b.pts.toFixed(1)})
                                                        </td>
                                                        <td className="font-mono font-semibold">{b.finalCg.toFixed(2)}</td>
                                                        <td className="text-right font-mono">
                                                            {b.hitsTarget ? (
                                                                <span className="text-success font-semibold">
                                                                    ✓ +{b.diff.toFixed(2)}
                                                                </span>
                                                            ) : (
                                                                <span className="text-error">
                                                                    Short {Math.abs(b.diff).toFixed(2)}
                                                                </span>
                                                            )}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </>
                            )}
                        </div>

                        <div className="rounded-xl border border-base-300 bg-base-200/40 p-4 space-y-4">
                            <div className="space-y-2.5">
                                <h3 className="text-sm font-semibold">Quick Single-Grade Simulation</h3>
                                <div className="flex flex-wrap items-center gap-2 text-sm">
                                    <span className="text-xs text-base-content/70">If I get</span>
                                    <select
                                        value={whatIfGrade}
                                        onChange={(e) => setWhatIfGrade(e.target.value)}
                                        className="select select-xs w-24 font-mono font-bold"
                                        aria-label="Hypothetical grade"
                                    >
                                        {WHAT_IF_GRADES.map((g) => (
                                            <option key={g} value={g}>
                                                {g} ({GRADE_POINTS[g].toFixed(1)})
                                            </option>
                                        ))}
                                    </select>
                                    <span className="text-xs text-base-content/70">in</span>
                                    <select
                                        value={semChoice}
                                        onChange={(e) => setSemChoice(e.target.value)}
                                        className="select select-xs w-auto"
                                        aria-label="Which courses"
                                    >
                                        <option value="all">all remaining ({remaining} Cr)</option>
                                        {perSemester.map((r) => (
                                            <option key={r.id} value={r.id}>
                                                {r.label} ({r.credits} Cr)
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                {whatIfCredits > 0 ? (
                                    <div className="rounded-xl border border-base-300 bg-base-100 p-3 flex items-center justify-between">
                                        <div>
                                            <div className="text-[11px] text-base-content/60">Resulting CGPA</div>
                                            <div className="font-mono text-2xl font-bold">
                                                {projected.toFixed(2)}{' '}
                                                <span
                                                    className={`text-xs font-semibold ${delta >= 0 ? 'text-success' : 'text-error'
                                                        }`}
                                                >
                                                    {delta >= 0 ? '▲' : '▼'} {Math.abs(delta).toFixed(2)}
                                                </span>
                                            </div>
                                        </div>
                                        <div className="text-right text-[11px] text-base-content/60">
                                            Current: <span className="font-mono font-semibold">{current.toFixed(2)}</span>
                                            <br />
                                            Simulated: <span className="font-mono font-semibold">{whatIfCredits} Cr</span>
                                        </div>
                                    </div>
                                ) : (
                                    <p className="text-xs text-base-content/75">
                                        Nothing left to grade in that selection.
                                    </p>
                                )}
                            </div>

                            {customMixResult && (
                                <div className="pt-3 border-t border-base-300 space-y-2.5">
                                    <div className="flex items-center justify-between">
                                        <h3 className="text-sm font-semibold">
                                            Custom Grade Mix Simulator ({customMixResult.totalRem} Courses Left)
                                        </h3>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setMixCounts({
                                                    A: Math.ceil(customMixResult.totalRem * 0.4),
                                                    'A-': Math.floor(customMixResult.totalRem * 0.4),
                                                    'B+': Math.max(
                                                        0,
                                                        customMixResult.totalRem -
                                                        Math.ceil(customMixResult.totalRem * 0.4) -
                                                        Math.floor(customMixResult.totalRem * 0.4)
                                                    ),
                                                    B: 0,
                                                })
                                            }
                                            className="btn btn-xs btn-ghost text-primary"
                                        >
                                            Auto-Fill
                                        </button>
                                    </div>
                                    <p className="text-xs text-base-content/65">
                                        Set how many remaining courses you expect in each grade (any leftover courses default to B- / 2.7):
                                    </p>

                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                        {[
                                            { key: 'A', label: 'A (4.0)', val: customMixResult.countA },
                                            { key: 'A-', label: 'A- (3.7)', val: customMixResult.countAMinus },
                                            { key: 'B+', label: 'B+ (3.3)', val: customMixResult.countBPlus },
                                            { key: 'B', label: 'B (3.0)', val: customMixResult.countB },
                                        ].map((item) => (
                                            <label
                                                key={item.key}
                                                className="rounded-lg border border-base-300 bg-base-100 p-2 flex flex-col gap-1"
                                            >
                                                <span className="text-[11px] font-mono font-bold text-base-content/75">
                                                    {item.label}
                                                </span>
                                                <input
                                                    type="number"
                                                    min="0"
                                                    max={customMixResult.totalRem}
                                                    value={item.val}
                                                    onChange={(e) => {
                                                        const nextVal = Math.max(
                                                            0,
                                                            Math.min(
                                                                customMixResult.totalRem,
                                                                parseInt(e.target.value || '0', 10)
                                                            )
                                                        );
                                                        setMixCounts((prev) => ({
                                                            ...prev,
                                                            [item.key]: nextVal,
                                                        }));
                                                    }}
                                                    className="input input-xs font-mono font-bold w-full"
                                                />
                                            </label>
                                        ))}
                                    </div>

                                    <div className="rounded-xl border border-primary/30 bg-primary/10 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
                                        <div className="text-xs text-base-content/80">
                                            Mix: <strong className="font-mono">{customMixResult.countA} A</strong> ·{' '}
                                            <strong className="font-mono">{customMixResult.countAMinus} A-</strong> ·{' '}
                                            <strong className="font-mono">{customMixResult.countBPlus} B+</strong> ·{' '}
                                            <strong className="font-mono">{customMixResult.countB} B</strong>
                                            {customMixResult.countRest > 0 && (
                                                <>
                                                    {' '}· <strong className="font-mono">{customMixResult.countRest} B-</strong>
                                                </>
                                            )}
                                        </div>
                                        <div className="font-mono text-lg font-bold text-primary">
                                            Final CGPA: {customMixResult.finalCgpa.toFixed(2)}{' '}
                                            <span
                                                className={`text-xs ${customMixResult.delta >= 0 ? 'text-success' : 'text-error'
                                                    }`}
                                            >
                                                ({customMixResult.delta >= 0 ? '+' : ''}
                                                {customMixResult.delta.toFixed(2)})
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {activeTab === 'predict' && (
                    <div className="grid gap-4 lg:grid-cols-2">
                        <div className="rounded-xl border border-base-300 bg-base-200/40 p-4 space-y-3">
                            <h3 className="text-sm font-semibold">Predicted Final CGPA (Difficulty Weighted)</h3>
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
                                    {safeGpaCredits === 0 && ' (default estimate — mark completed courses to personalize)'}
                                </div>
                                <div>
                                    • Future workload: <strong>{difficultyPrediction.hardRemaining}</strong> hard courses &amp;{' '}
                                    <strong>{difficultyPrediction.easyRemaining}</strong> high-scoring GenEd/easy courses.
                                </div>
                            </div>
                        </div>

                        <div className="rounded-xl border border-base-300 bg-base-200/40 p-4 space-y-2.5">
                            <h3 className="text-sm font-semibold">Remaining Hard / Grade-Drop Risk Courses</h3>
                            {remainingCourses.filter((c) => c.difficulty >= 4).length === 0 ? (
                                <p className="text-xs text-base-content/70">
                                    No hard courses left! Your remaining courses are moderate or high-scoring.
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
                                Tip: Tough courses like <span className="font-mono">CSE221</span>,{' '}
                                <span className="font-mono">CSE321</span>, <span className="font-mono">CSE331</span>,{' '}
                                <span className="font-mono">CSE420</span>, and <span className="font-mono">MAT215</span> pair best with high-scoring courses like <span className="font-mono">CSE260</span>, <span className="font-mono">CSE370</span>, or 1 GenEd.
                            </p>
                        </div>
                    </div>
                )}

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

                        {safeGpaCredits === 0 ? (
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
                                        : `With ${safeGpaCredits} credits already completed, repeating your lowest course only raises CGPA by +${retakeCandidates[0].bump.toFixed(3)} — taking new upper-level courses is usually better value.`}
                                </p>
                            </>
                        )}
                    </div>
                )}

                {activeTab === 'schedule' && (
                    <div className="rounded-xl border border-base-300 bg-base-200/40 p-4 space-y-3.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                                <h3 className="text-sm font-semibold">
                                    Suggested Balanced Semester Combinations
                                </h3>
                                <p className="text-xs text-base-content/65">
                                    Prioritizes prerequisite chains, paces GenEds (max 1/sem), and balances course difficulty &amp; labs (2 ideal, 3 doable).
                                </p>
                            </div>
                            <div className="flex items-center gap-1.5 text-xs">
                                <span className="text-base-content/70 mr-1">Courses:</span>
                                {[3, 4, 5].map((n) => (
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

                        {rsStatus.isUpcoming && (
                            <div className="rounded-xl border border-info/40 bg-info/10 px-3.5 py-3 text-xs space-y-1.5">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="font-bold text-info">
                                        {rsStatus.isNextLikely
                                            ? 'Your Next Semester Is Likely Residential Semester (RS)'
                                            : 'Residential Semester (RS) Advisory'}
                                    </span>
                                    <span className="font-mono text-[11px] bg-base-100/80 border border-base-300 rounded-md px-2 py-0.5">
                                        RS Courses: {rsStatus.rsCourseList.join(' + ')}
                                    </span>
                                </div>

                                {!rsStatus.eng101ReadyOrDone && (
                                    <p className="text-base-content/85">
                                        <strong>Important:</strong> Finish <span className="font-mono font-bold">ENG101</span> before RS so you get <span className="font-mono font-bold">ENG102</span> in RS instead of being assigned <span className="font-mono font-bold">BU201</span>.
                                    </p>
                                )}

                                <p className="text-warning font-medium">
                                    Warning: RS seats sometimes get cancelled/rejected at the last moment. Below are backup campus combinations excluding RS courses — do <span className="underline">not</span> take <span className="font-mono font-bold">ENG102</span> on campus before RS, as doing <span className="font-mono font-bold">ENG102</span> on campus will force <span className="font-mono font-bold">BU201</span> into your RS semester.
                                </p>
                            </div>
                        )}

                        {preThesisAdvice && (
                            <div className="rounded-xl border border-primary/40 bg-primary/10 px-3.5 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2">
                                <div>
                                    <span className="font-mono font-bold text-primary mr-2">
                                        {preThesisAdvice.code}
                                    </span>
                                    <span className="text-base-content/85">{preThesisAdvice.message}</span>
                                </div>
                                <span className="badge badge-xs badge-primary font-semibold">
                                    {earnedCreditsTotal} Cr Earned
                                </span>
                            </div>
                        )}

                        {balancedSuggestions.partialNote && (
                            <p className="text-xs text-warning">{balancedSuggestions.partialNote}</p>
                        )}

                        {balancedSuggestions.combinations.length === 0 ? (
                            <p className="text-xs text-base-content/70">
                                No non-RS unlocked courses available right now (or all courses are already completed/in progress).
                            </p>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                {balancedSuggestions.combinations.map((combo, idx) => (
                                    <div
                                        key={`${combo.id}-${idx}`}
                                        className="rounded-xl border border-base-300 bg-base-100 p-3.5 space-y-2.5 flex flex-col justify-between"
                                    >
                                        <div className="space-y-2">
                                            <div className="flex flex-wrap items-center justify-between gap-1.5">
                                                <span className="badge badge-xs badge-primary badge-soft font-semibold">
                                                    Option {idx + 1}: {combo.tag}
                                                </span>
                                                <span className="text-[11px] font-mono text-base-content/65">
                                                    {combo.totalCredits} Cr · {combo.labBadge}
                                                </span>
                                            </div>

                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                                {combo.courses.map((c) => (
                                                    <div
                                                        key={c.code}
                                                        className="rounded-lg border border-base-200 bg-base-200/35 px-2.5 py-1.5"
                                                    >
                                                        <div className="font-mono font-bold text-xs text-primary truncate">
                                                            {c.displayCode}
                                                        </div>
                                                        <div className="text-[11px] opacity-75 truncate mt-0.5">
                                                            {c.displayTitle}
                                                        </div>
                                                        <div className="flex items-center justify-between text-[10px] opacity-60 mt-1">
                                                            <span>{c.credits} Cr{c.isRetake ? ' · Retake' : ''}</span>
                                                            <span>
                                                                {c.hasLab ? 'Has Lab' : 'Theory'}
                                                                {c.totalChainCount > 0 ? ` · Unlocks ${c.totalChainCount}` : ''}
                                                            </span>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>

                                        <p className="text-[11px] text-base-content/70 pt-2 border-t border-base-200">
                                            {combo.reason}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        )}

                        {balancedSuggestions.hasGenEdBufferSaved && (
                            <p className="text-[11px] text-base-content/60">
                                GenEd pacing tip: Keeping GenEds to at most 1 per semester preserves easy buffer courses for semesters with heavier core/lab loads.
                            </p>
                        )}
                    </div>
                )}
            </div>
        </details>
    );
}