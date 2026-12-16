import React, { useState, useEffect } from 'react';
import CourseCard from './CourseCard';
import { ChevronDown } from '../Icons';

export default function SemesterRow({
    semester,
    visibleCourses,
    completed,
    currentCourses,
    genEdSelections,
    electiveSelections,
    isCoursePassed,
    getCourseLockState,
    getRelationState,
    onGenEdSelect,
    onElectiveSelect,
    onHover,
    onLeave,
    onToggle,
    onToggleCurrent,
    onGradeChange,
}) {
    const totalCount = semester.courses.length;
    const completedCount = semester.courses.filter((c) => isCoursePassed(c.code)).length;
    const isComplete = totalCount > 0 && completedCount === totalCount;
    const hasCurrent = semester.courses.some((c) => Boolean(currentCourses?.[c.code]));
    const hasUnlocked = semester.courses.some(
        (c) => !isCoursePassed(c.code) && !getCourseLockState(c).locked
    );

    const isCurrentStage = hasCurrent || (!isComplete && hasUnlocked);
    const isLockedStage = !isComplete && !isCurrentStage;

    const [isOpen, setIsOpen] = useState(!isComplete);

    useEffect(() => {
        setIsOpen(!isComplete);
    }, [isComplete, semester.id]);

    if (visibleCourses.length === 0) return null;

    const creditsTotal = semester.courses.reduce((sum, c) => sum + (c.credits || 0), 0);

    return (
        <div className="relative pl-6">
            <span
                aria-hidden="true"
                className="absolute left-2 top-0 bottom-0 w-px"
                style={{ backgroundColor: 'var(--border)' }}
            />
            <span
                aria-hidden="true"
                className="w-2.5 h-2.5 rounded-full absolute left-[3.5px] top-7"
                style={{
                    backgroundColor: isComplete
                        ? '#16a34a'
                        : isCurrentStage
                            ? 'var(--accent)'
                            : 'var(--surface-2)',
                    border: `2px solid ${isComplete ? '#16a34a' : isCurrentStage ? 'var(--accent)' : 'var(--border)'
                        }`,
                }}
            />

            <section
                aria-label={semester.label}
                className="cf-card overflow-hidden"
                style={{
                    backgroundColor: 'var(--surface)',
                    borderColor: isCurrentStage ? 'var(--accent)' : 'var(--border)',
                    borderLeftWidth: isCurrentStage ? '4px' : '1px',
                    opacity: isLockedStage ? 0.72 : 1,
                }}
            >
                <button
                    type="button"
                    onClick={() => setIsOpen((prev) => !prev)}
                    aria-expanded={isOpen}
                    className="w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer min-h-12"
                    style={{
                        backgroundColor: isComplete ? 'var(--surface-2)' : 'var(--surface)',
                    }}
                >
                    <div className="flex items-center gap-2.5 flex-wrap min-w-0">
                        <span className="font-semibold text-[15px] tracking-[-0.01em]">
                            {semester.label}
                        </span>

                        {isComplete && (
                            <span
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold"
                                style={{
                                    backgroundColor: 'rgba(22, 163, 74, 0.14)',
                                    color: '#16a34a',
                                }}
                            >
                                ✓ Done
                            </span>
                        )}

                        {!isComplete && isCurrentStage && (
                            <span
                                className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold"
                                style={{
                                    backgroundColor: 'var(--accent-soft)',
                                    color: 'var(--accent)',
                                }}
                            >
                                Current
                            </span>
                        )}

                        <span className="text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
                            {completedCount}/{totalCount} · {creditsTotal} cr
                        </span>
                    </div>

                    <ChevronDown
                        className={`w-4 h-4 shrink-0 transition-transform duration-150 ${isOpen ? 'rotate-180' : ''
                            }`}
                    />
                </button>

                {isOpen && (
                    <div
                        className="p-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
                        style={{
                            borderTop: '1px solid var(--border)',
                            backgroundColor: 'var(--surface)',
                        }}
                    >
                        {visibleCourses.map((course) => {
                            const lockState = getCourseLockState(course);
                            const isPassed = isCoursePassed(course.code);
                            const isCurrent = Boolean(currentCourses?.[course.code]);
                            const nextAvailable = !isPassed && !isCurrent && !lockState.locked;

                            return (
                                <CourseCard
                                    key={course.code}
                                    course={course}
                                    isSelected={Boolean(completed[course.code])}
                                    isPassed={isPassed}
                                    isCurrent={isCurrent}
                                    nextAvailable={nextAvailable}
                                    grade={completed[course.code] || ''}
                                    locked={lockState.locked}
                                    lockReason={lockState.reason}
                                    relation={getRelationState(course.code)}
                                    genEdSelection={genEdSelections[course.code] || null}
                                    genEdSelections={genEdSelections}
                                    electiveSelection={electiveSelections[course.code] || null}
                                    electiveSelections={electiveSelections}
                                    onGenEdSelect={onGenEdSelect}
                                    onElectiveSelect={onElectiveSelect}
                                    onHover={onHover}
                                    onLeave={onLeave}
                                    onToggle={onToggle}
                                    onToggleCurrent={onToggleCurrent}
                                    onGradeChange={onGradeChange}
                                />
                            );
                        })}
                    </div>
                )}
            </section>
        </div>
    );
}