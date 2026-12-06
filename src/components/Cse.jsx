import React, { useState, useEffect, useMemo } from 'react';
import { GENED_STREAMS, GRADE_POINTS, SEMESTERS } from '../data/cseData';
import StatsHeader from './courseflow/StatsHeader';
import FilterControls from './courseflow/FilterControls';
import InspectorBar from './courseflow/InspectorBar';
import SemesterRow from './courseflow/SemesterRow';
import CgpaPlanner from './courseflow/CgpaPlanner';
import { Search } from './Icons';

const STORAGE_KEY = 'brac_courseflow_cse_v1';
const GENED_STORAGE_KEY = 'brac_courseflow_cse_gened_v1';

export default function Cse() {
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

    const [focusedCode, setFocusedCode] = useState(null);
    const [filterMode, setFilterMode] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');

    useEffect(() => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(completed));
        } catch {
            // Ignore storage quota errors
        }
    }, [completed]);

    useEffect(() => {
        try {
            localStorage.setItem(GENED_STORAGE_KEY, JSON.stringify(genEdSelections));
        } catch {
            // Ignore storage quota errors
        }
    }, [genEdSelections]);

    const allCourses = useMemo(() => SEMESTERS.flatMap((s) => s.courses), []);

    const courseMap = useMemo(() => {
        const map = {};
        allCourses.forEach((c) => {
            map[c.code] = c;
        });
        return map;
    }, [allCourses]);

    const unlocksMap = useMemo(() => {
        const map = {};
        allCourses.forEach((c) => {
            map[c.code] = { hard: [], soft: [] };
        });
        allCourses.forEach((c) => {
            c.hp.forEach((req) => {
                if (map[req]) map[req].hard.push(c.code);
            });
            c.sp.forEach((req) => {
                if (map[req]) map[req].soft.push(c.code);
            });
        });
        return map;
    }, [allCourses]);

    const isCoursePassed = (code, progressObj = completed) => {
        const grade = progressObj[code];
        return Boolean(grade && grade !== 'F');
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

    const pruneInvalidCourses = (progressObj) => {
        const cleaned = { ...progressObj };
        let changed = true;

        while (changed) {
            changed = false;
            for (const code of Object.keys(cleaned)) {
                const course = courseMap[code];
                if (course && getCourseLockState(course, cleaned).locked) {
                    delete cleaned[code];
                    changed = true;
                }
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
                    return pruneInvalidCourses(nextComp);
                });
            }

            return nextSel;
        });
    };

    const toggleCourse = (course) => {
        const currentlySelected = Boolean(completed[course.code]);
        if (!currentlySelected && getCourseLockState(course).locked) return;
        if (!currentlySelected && course.isGenEdSlot && !genEdSelections[course.code]?.code) return;

        setCompleted((prev) => {
            const next = { ...prev };
            if (next[course.code]) {
                delete next[course.code];
                return pruneInvalidCourses(next);
            }
            next[course.code] = 'A';
            return next;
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
            return pruneInvalidCourses(next);
        });
    };

    // Print in the light theme so cards stay readable on paper, then restore.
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
        if (focused.hp.includes(code)) return 'hard-prereq';
        if (focused.sp.includes(code)) return 'soft-prereq';
        if (unlocksMap[focusedCode]?.hard.includes(code)) return 'hard-unlock';
        if (unlocksMap[focusedCode]?.soft.includes(code)) return 'soft-unlock';
        return 'dimmed';
    };

    const matchesFilter = (course) => {
        const q = searchQuery.trim().toLowerCase();
        if (q) {
            const pickedCode = genEdSelections[course.code]?.code?.toLowerCase() || '';
            const inCode = course.code.toLowerCase().includes(q) || pickedCode.includes(q);
            const inTitle = course.title.toLowerCase().includes(q);
            if (!inCode && !inTitle) return false;
        }
        if (filterMode === 'completed') return isCoursePassed(course.code);
        if (filterMode === 'unlocked')
            return !isCoursePassed(course.code) && !getCourseLockState(course).locked;
        if (filterMode === 'locked')
            return !isCoursePassed(course.code) && getCourseLockState(course).locked;
        return true;
    };

    const activeCourse = focusedCode ? courseMap[focusedCode] : null;
    const activeMissingHp = activeCourse
        ? activeCourse.hp.filter((reqCode) => !isCoursePassed(reqCode))
        : [];

    const visibleCount = SEMESTERS.reduce(
        (n, s) => n + s.courses.filter(matchesFilter).length,
        0
    );

    return (
        <section className="max-w-7xl mx-auto px-4 py-8 space-y-5">
            <StatsHeader
                department="CSE"
                combination="ENG091 + MAT092 Combination"
                title="Computer Science & Engineering Course Sequence"
                stats={stats}
                onPrint={handlePrint}
            />

            <CgpaPlanner
                gpaCredits={stats.gpaCredits}
                qualityPoints={stats.totalQualityPoints}
                semesters={SEMESTERS}
                completed={completed}
            />

            <FilterControls
                filterMode={filterMode}
                setFilterMode={setFilterMode}
                searchQuery={searchQuery}
                setSearchQuery={setSearchQuery}
                hasProgress={
                    Object.keys(completed).length > 0 || Object.keys(genEdSelections).length > 0
                }
                onReset={resetProgress}
            />

            <InspectorBar
                activeCourse={activeCourse}
                missingHp={activeMissingHp}
                unlocks={activeCourse ? unlocksMap[activeCourse.code] : null}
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
                {SEMESTERS.map((semester) => (
                    <SemesterRow
                        key={semester.id}
                        semester={semester}
                        visibleCourses={semester.courses.filter(matchesFilter)}
                        completed={completed}
                        genEdSelections={genEdSelections}
                        isCoursePassed={isCoursePassed}
                        getCourseLockState={getCourseLockState}
                        getRelationState={getRelationState}
                        onGenEdSelect={handleGenEdSelect}
                        onHover={setFocusedCode}
                        onLeave={() => setFocusedCode(null)}
                        onToggle={toggleCourse}
                        onGradeChange={updateGrade}
                    />
                ))}
            </div>
        </section>
    );
}