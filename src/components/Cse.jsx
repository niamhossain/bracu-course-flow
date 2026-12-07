import React, { useState, useEffect, useMemo } from 'react';
import { GENED_STREAMS, GRADE_POINTS, SEMESTERS as CSE_SEMESTERS } from '../data/cseData';
import { CS_SEMESTERS, CS_CSE_ELECTIVES } from '../data/csData';
import StatsHeader from './courseflow/StatsHeader';
import FilterControls from './courseflow/FilterControls';
import InspectorBar from './courseflow/InspectorBar';
import SemesterRow from './courseflow/SemesterRow';
import CgpaPlanner from './courseflow/CgpaPlanner';
import { Search } from './Icons';

export default function Cse({ program = 'CSE' }) {
    const isCS = program === 'CS';
    const STORAGE_KEY = isCS ? 'brac_courseflow_cs_v1' : 'brac_courseflow_cse_v1';
    const GENED_STORAGE_KEY = isCS ? 'brac_courseflow_cs_gened_v1' : 'brac_courseflow_cse_gened_v1';
    const ELECTIVE_STORAGE_KEY = isCS ? 'brac_courseflow_cs_elective_v1' : 'brac_courseflow_cse_elective_v1';
    const CURRENT_STORAGE_KEY = isCS ? 'brac_courseflow_cs_current_v1' : 'brac_courseflow_cse_current_v1';

    const baseSemesters = isCS ? CS_SEMESTERS : CSE_SEMESTERS;

    const [completed, setCompleted] = useState(() => {
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            return saved ? JSON.parse(saved) : {};
        } catch {
            return {};
        }
    });

    const [genEdSelections, setGenEdSelections] = useState(() => {
        try {
            const saved = localStorage.getItem(GENED_STORAGE_KEY);
            return saved ? JSON.parse(saved) : {};
        } catch {
            return {};
        }
    });

    const [electiveSelections, setElectiveSelections] = useState(() => {
        try {
            const saved = localStorage.getItem(ELECTIVE_STORAGE_KEY);
            return saved ? JSON.parse(saved) : {};
        } catch {
            return {};
        }
    });

    // { [courseCode]: 'A' } for courses currently being taken this semester
    const [currentCourses, setCurrentCourses] = useState(() => {
        try {
            const saved = localStorage.getItem(CURRENT_STORAGE_KEY);
            return saved ? JSON.parse(saved) : {};
        } catch {
            return {};
        }
    });

    const [focusedCode, setFocusedCode] = useState(null);
    const [filterMode, setFilterMode] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');

    useEffect(() => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(completed));
        } catch {
            // Ignore storage quota errors
        }
    }, [STORAGE_KEY, completed]);

    useEffect(() => {
        try {
            localStorage.setItem(GENED_STORAGE_KEY, JSON.stringify(genEdSelections));
        } catch {
            // Ignore storage quota errors
        }
    }, [GENED_STORAGE_KEY, genEdSelections]);

    useEffect(() => {
        try {
            localStorage.setItem(ELECTIVE_STORAGE_KEY, JSON.stringify(electiveSelections));
        } catch {
            // Ignore storage quota errors
        }
    }, [ELECTIVE_STORAGE_KEY, electiveSelections]);

    useEffect(() => {
        try {
            localStorage.setItem(CURRENT_STORAGE_KEY, JSON.stringify(currentCourses));
        } catch {
            // Ignore storage quota errors
        }
    }, [CURRENT_STORAGE_KEY, currentCourses]);

    const semesters = useMemo(() => {
        return baseSemesters.map((sem) => ({
            ...sem,
            courses: sem.courses.map((c) => {
                if (c.isElectiveSlot && electiveSelections[c.code]) {
                    const sel = electiveSelections[c.code];
                    return {
                        ...c,
                        hp: sel.hp || [],
                        sp: sel.sp || [],
                    };
                }
                return c;
            }),
        }));
    }, [baseSemesters, electiveSelections]);

    const allCourses = useMemo(() => semesters.flatMap((s) => s.courses), [semesters]);

    const courseMap = useMemo(() => {
        const map = {};
        allCourses.forEach((c) => {
            map[c.code] = c;
        });
        return map;
    }, [allCourses]);

    const pickedCodeToSlot = useMemo(() => {
        const map = {};
        Object.entries(electiveSelections).forEach(([slotCode, val]) => {
            if (val?.code) map[val.code] = slotCode;
        });
        Object.entries(genEdSelections).forEach(([slotCode, val]) => {
            if (val?.code) map[val.code] = slotCode;
        });
        return map;
    }, [electiveSelections, genEdSelections]);

    const unlocksMap = useMemo(() => {
        const map = {};
        allCourses.forEach((c) => {
            map[c.code] = { hard: [], soft: [] };
        });
        allCourses.forEach((c) => {
            const displayLabel =
                electiveSelections[c.code]?.code || genEdSelections[c.code]?.code || c.code;
            c.hp.forEach((req) => {
                const targetKey = map[req] ? req : pickedCodeToSlot[req];
                if (targetKey && map[targetKey]) map[targetKey].hard.push(displayLabel);
            });
            c.sp.forEach((req) => {
                const targetKey = map[req] ? req : pickedCodeToSlot[req];
                if (targetKey && map[targetKey]) map[targetKey].soft.push(displayLabel);
            });
        });
        return map;
    }, [allCourses, electiveSelections, genEdSelections, pickedCodeToSlot]);

    const allGenEdCatalogText = useMemo(() => {
        return Object.values(GENED_STREAMS)
            .flatMap((stream) => [stream.label, ...stream.courses])
            .join(' ')
            .toLowerCase();
    }, []);

    const allCsElectiveCatalogText = useMemo(() => {
        return CS_CSE_ELECTIVES
            .map((item) => `${item.code} ${item.title}`)
            .join(' ')
            .toLowerCase();
    }, []);

    const isCoursePassed = (code, progressObj = completed) => {
        const directGrade = progressObj[code];
        if (directGrade && directGrade !== 'F') return true;
        const mappedSlot = pickedCodeToSlot[code];
        if (mappedSlot) {
            const slotGrade = progressObj[mappedSlot];
            return Boolean(slotGrade && slotGrade !== 'F');
        }
        return false;
    };

    const getCourseLockState = (course, progressObj = completed) => {
        const missingHp = course.hp.filter((reqCode) => !isCoursePassed(reqCode, progressObj));
        if (missingHp.length > 0) {
            return {
                locked: true,
                reason: `Locked: Complete ${missingHp.join(', ')} first`,
            };
        }
        return { locked: false, reason: '' };
    };

    const pruneInvalidCourses = (progressObj, activeCourseMap = courseMap) => {
        const cleaned = { ...progressObj };
        let changed = true;

        while (changed) {
            changed = false;
            for (const code of Object.keys(cleaned)) {
                const course = activeCourseMap[code];
                if (course && getCourseLockState(course, cleaned).locked) {
                    delete cleaned[code];
                    changed = true;
                }
            }
        }

        return cleaned;
    };

    const pruneInvalidCurrentCourses = (currentObj, progressObj = completed, activeCourseMap = courseMap) => {
        const cleaned = { ...currentObj };
        for (const code of Object.keys(cleaned)) {
            const course = activeCourseMap[code];
            if (!course || progressObj[code] || getCourseLockState(course, progressObj).locked) {
                delete cleaned[code];
            }
        }
        return cleaned;
    };

    const handleGenEdSelect = (slotCode, selectionObj) => {
        setGenEdSelections((prevSel) => {
            const nextSel = { ...prevSel };
            if (!selectionObj) {
                delete nextSel[slotCode];
            } else {
                if (selectionObj.stream && GENED_STREAMS[selectionObj.stream]) {
                    const otherCount = Object.entries(nextSel).filter(
                        ([k, v]) => k !== slotCode && v?.stream === selectionObj.stream
                    ).length;
                    if (otherCount >= GENED_STREAMS[selectionObj.stream].maxAllowed) {
                        return prevSel;
                    }
                }
                nextSel[slotCode] = selectionObj;
            }

            if (!selectionObj) {
                setCompleted((prevComp) => {
                    const nextComp = { ...prevComp };
                    delete nextComp[slotCode];
                    const pruned = pruneInvalidCourses(nextComp);
                    setCurrentCourses((prevCur) => pruneInvalidCurrentCourses(prevCur, pruned));
                    return pruned;
                });
                setCurrentCourses((prevCur) => {
                    const nextCur = { ...prevCur };
                    delete nextCur[slotCode];
                    return nextCur;
                });
            }

            return nextSel;
        });
    };

    const handleElectiveSelect = (slotCode, selectionObj) => {
        setElectiveSelections((prevSel) => {
            const nextSel = { ...prevSel };
            if (!selectionObj) {
                delete nextSel[slotCode];
            } else {
                nextSel[slotCode] = selectionObj;
            }

            const nextMap = { ...courseMap };
            if (nextMap[slotCode]) {
                nextMap[slotCode] = {
                    ...nextMap[slotCode],
                    hp: selectionObj?.hp || [],
                    sp: selectionObj?.sp || [],
                };
            }

            setCompleted((prevComp) => {
                const nextComp = { ...prevComp };
                if (!selectionObj) {
                    delete nextComp[slotCode];
                }
                const pruned = pruneInvalidCourses(nextComp, nextMap);
                setCurrentCourses((prevCur) => {
                    const nextCur = { ...prevCur };
                    if (!selectionObj) delete nextCur[slotCode];
                    return pruneInvalidCurrentCourses(nextCur, pruned, nextMap);
                });
                return pruned;
            });

            return nextSel;
        });
    };

    const toggleCourse = (course) => {
        const currentlySelected = Boolean(completed[course.code]);
        if (!currentlySelected && getCourseLockState(course).locked) return;
        if (!currentlySelected && course.isGenEdSlot && !genEdSelections[course.code]?.code) return;
        if (!currentlySelected && course.isElectiveSlot && !electiveSelections[course.code]?.code) return;

        setCompleted((prev) => {
            const next = { ...prev };
            if (next[course.code]) {
                delete next[course.code];
                const pruned = pruneInvalidCourses(next);
                setCurrentCourses((prevCur) => pruneInvalidCurrentCourses(prevCur, pruned));
                return pruned;
            }
            next[course.code] = 'A';
            // Remove from current semester if marked completed
            setCurrentCourses((prevCur) => {
                if (!prevCur[course.code]) return prevCur;
                const nextCur = { ...prevCur };
                delete nextCur[course.code];
                return nextCur;
            });
            return next;
        });
    };

    const toggleCurrentCourse = (course) => {
        if (completed[course.code] || getCourseLockState(course).locked) return;
        if (course.isGenEdSlot && !genEdSelections[course.code]?.code) return;
        if (course.isElectiveSlot && !electiveSelections[course.code]?.code) return;

        setCurrentCourses((prev) => {
            const next = { ...prev };
            if (next[course.code]) {
                delete next[course.code];
            } else {
                next[course.code] = 'A-';
            }
            return next;
        });
    };

    const updateProbableGrade = (code, grade) => {
        setCurrentCourses((prev) => {
            if (!prev[code]) return prev;
            return { ...prev, [code]: grade };
        });
    };

    const updateGrade = (code, grade) => {
        setCompleted((prev) => {
            const next = { ...prev };
            if (!grade) {
                delete next[code];
            } else {
                next[code] = grade;
            }
            const pruned = pruneInvalidCourses(next);
            setCurrentCourses((prevCur) => pruneInvalidCurrentCourses(prevCur, pruned));
            return pruned;
        });
    };

    const handlePrint = () => {
        const root = document.documentElement;
        const previous = root.getAttribute('data-theme');
        const restore = () => {
            if (previous) root.setAttribute('data-theme', previous);
            window.removeEventListener('afterprint', restore);
        };
        window.addEventListener('afterprint', restore);
        root.setAttribute('data-theme', 'cflow-light');
        setTimeout(() => window.print(), 50);
    };

    const resetProgress = () => {
        setCompleted({});
        setGenEdSelections({});
        setElectiveSelections({});
        setCurrentCourses({});
        setFocusedCode(null);
    };

    const stats = useMemo(() => {
        let earnedCredits = 0;
        let gpaCredits = 0;
        let totalQualityPoints = 0;
        let unlockedCount = 0;
        let totalCredits = 0;

        allCourses.forEach((course) => {
            const grade = completed[course.code];
            totalCredits += course.credits;
            if (grade) {
                if (grade !== 'F' && course.credits > 0) {
                    earnedCredits += course.credits;
                }
                if (course.credits > 0 && GRADE_POINTS[grade] !== undefined) {
                    gpaCredits += course.credits;
                    totalQualityPoints += course.credits * GRADE_POINTS[grade];
                }
            } else if (!course.isMilestone && !getCourseLockState(course).locked) {
                unlockedCount += 1;
            }
        });

        const cgpa = gpaCredits > 0 ? (totalQualityPoints / gpaCredits).toFixed(2) : '0.00';
        return { earnedCredits, cgpa, unlockedCount, totalCredits, gpaCredits, totalQualityPoints };
    }, [allCourses, completed]);

    const getRelationState = (code) => {
        if (!focusedCode) return 'normal';
        if (focusedCode === code) return 'selected';
        const focused = courseMap[focusedCode];
        if (!focused) return 'normal';

        const cardPickedCode = electiveSelections[code]?.code || genEdSelections[code]?.code;
        const matchesReq = (reqList) =>
            reqList.includes(code) || (cardPickedCode && reqList.includes(cardPickedCode));

        if (matchesReq(focused.hp)) return 'hard-prereq';
        if (matchesReq(focused.sp)) return 'soft-prereq';

        const focusedDisplay =
            electiveSelections[focusedCode]?.code || genEdSelections[focusedCode]?.code || focusedCode;
        if (
            unlocksMap[focusedCode]?.hard.includes(code) ||
            unlocksMap[focusedCode]?.hard.includes(focusedDisplay) ||
            courseMap[code]?.hp.includes(focusedCode) ||
            (electiveSelections[focusedCode]?.code &&
                courseMap[code]?.hp.includes(electiveSelections[focusedCode].code))
        ) {
            return 'hard-unlock';
        }
        if (
            courseMap[code]?.sp.includes(focusedCode) ||
            (electiveSelections[focusedCode]?.code &&
                courseMap[code]?.sp.includes(electiveSelections[focusedCode].code))
        ) {
            return 'soft-unlock';
        }
        return 'dimmed';
    };

    const matchesFilter = (course) => {
        const q = searchQuery.trim().toLowerCase();
        if (q) {
            const pickedGenEd = genEdSelections[course.code]?.code?.toLowerCase() || '';
            const pickedElective = electiveSelections[course.code]?.code?.toLowerCase() || '';
            const pickedElectiveTitle = electiveSelections[course.code]?.title?.toLowerCase() || '';

            const inCode =
                course.code.toLowerCase().includes(q) ||
                pickedGenEd.includes(q) ||
                pickedElective.includes(q);
            const inTitle =
                course.title.toLowerCase().includes(q) || pickedElectiveTitle.includes(q);
            const inGenEdCatalog = course.isGenEdSlot && allGenEdCatalogText.includes(q);
            const inElectiveCatalog = course.isElectiveSlot && allCsElectiveCatalogText.includes(q);

            if (!inCode && !inTitle && !inGenEdCatalog && !inElectiveCatalog) return false;
        }
        if (filterMode === 'current') return Boolean(currentCourses[course.code]);
        if (filterMode === 'completed') return isCoursePassed(course.code);
        if (filterMode === 'unlocked')
            return !isCoursePassed(course.code) && !getCourseLockState(course).locked;
        if (filterMode === 'locked')
            return !isCoursePassed(course.code) && getCourseLockState(course).locked;
        return true;
    };

    const rawActiveCourse = focusedCode ? courseMap[focusedCode] : null;
    const activeCourse = rawActiveCourse
        ? {
            ...rawActiveCourse,
            code:
                electiveSelections[rawActiveCourse.code]?.code ||
                genEdSelections[rawActiveCourse.code]?.code ||
                rawActiveCourse.code,
            title:
                electiveSelections[rawActiveCourse.code]?.title || rawActiveCourse.title,
        }
        : null;

    const activeMissingHp = rawActiveCourse
        ? rawActiveCourse.hp.filter((reqCode) => !isCoursePassed(reqCode))
        : [];

    const visibleCount = semesters.reduce(
        (n, s) => n + s.courses.filter(matchesFilter).length,
        0
    );

    return (
        <section className="max-w-7xl mx-auto px-4 py-8 space-y-5">
            <StatsHeader
                department={program}
                combination="ENG091 + MAT092 Combination"
                title={
                    isCS
                        ? 'Computer Science Course Sequence'
                        : 'Computer Science & Engineering Course Sequence'
                }
                stats={stats}
                onPrint={handlePrint}
            />

            <CgpaPlanner
                gpaCredits={stats.gpaCredits}
                qualityPoints={stats.totalQualityPoints}
                semesters={semesters}
                completed={completed}
                currentCourses={currentCourses}
                onToggleCurrent={toggleCurrentCourse}
                onProbableGradeChange={updateProbableGrade}
                genEdSelections={genEdSelections}
                electiveSelections={electiveSelections}
            />

            <FilterControls
                filterMode={filterMode}
                setFilterMode={setFilterMode}
                searchQuery={searchQuery}
                setSearchQuery={setSearchQuery}
                hasProgress={
                    Object.keys(completed).length > 0 ||
                    Object.keys(genEdSelections).length > 0 ||
                    Object.keys(electiveSelections).length > 0 ||
                    Object.keys(currentCourses).length > 0
                }
                onReset={resetProgress}
            />

            <InspectorBar
                activeCourse={activeCourse}
                missingHp={activeMissingHp}
                unlocks={rawActiveCourse ? unlocksMap[rawActiveCourse.code] : null}
                onClear={() => setFocusedCode(null)}
            />

            {visibleCount === 0 && (
                <div className="bg-base-100/90 border border-dashed border-base-300 rounded-2xl p-10 text-center space-y-3 fade-up">
                    <div className="mx-auto w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                        <Search className="w-6 h-6" />
                    </div>
                    <h2 className="font-bold text-lg">No courses found</h2>
                    <p className="text-sm text-base-content/65">
                        Nothing matches your current search or filter. Try a different keyword or show all courses.
                    </p>
                    <button
                        className="btn btn-primary btn-sm"
                        onClick={() => {
                            setSearchQuery('');
                            setFilterMode('all');
                        }}
                    >
                        Clear filters
                    </button>
                </div>
            )}

            <div className="space-y-4">
                {semesters.map((semester) => (
                    <SemesterRow
                        key={semester.id}
                        semester={semester}
                        visibleCourses={semester.courses.filter(matchesFilter)}
                        completed={completed}
                        currentCourses={currentCourses}
                        genEdSelections={genEdSelections}
                        electiveSelections={electiveSelections}
                        isCoursePassed={isCoursePassed}
                        getCourseLockState={getCourseLockState}
                        getRelationState={getRelationState}
                        onGenEdSelect={handleGenEdSelect}
                        onElectiveSelect={handleElectiveSelect}
                        onHover={setFocusedCode}
                        onLeave={() => setFocusedCode(null)}
                        onToggle={toggleCourse}
                        onToggleCurrent={toggleCurrentCourse}
                        onGradeChange={updateGrade}
                    />
                ))}
            </div>
        </section>
    );
}