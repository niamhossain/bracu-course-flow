import React from 'react';
import CourseCard from './CourseCard';
import { Check } from '../Icons';

export default function SemesterRow({
    semester,
    visibleCourses,
    completed,
    currentCourses = {},
    genEdSelections,
    electiveSelections = {},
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
    if (visibleCourses.length === 0) return null;

    const totalSemesterCredits = semester.courses.reduce((sum, c) => sum + c.credits, 0);
    const doneCount = semester.courses.filter((c) => isCoursePassed(c.code)).length;
    const total = semester.courses.length;
    const allDone = doneCount === total;

    return (
        <div className="bg-base-100/70 border border-base-300 rounded-2xl p-4 sm:p-5 shadow-xs fade-up print:break-inside-avoid">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-3">
                    <span
                        className={`flex items-center justify-center w-9 h-9 rounded-xl font-mono font-bold text-sm ${allDone ? 'bg-success text-success-content' : 'bg-primary/15 text-primary'
                            }`}
                    >
                        {allDone ? <Check className="w-4 h-4" /> : semester.id}
                    </span>
                    <div>
                        <h2 className="font-bold leading-tight">{semester.label}</h2>
                        <span className="text-xs text-base-content/60">{totalSemesterCredits} Credits</span>
                    </div>
                </div>

                <div className="flex items-center gap-2.5 text-xs text-base-content/60">
                    <progress
                        className={`progress w-28 ${allDone ? 'progress-success' : 'progress-primary'}`}
                        value={doneCount}
                        max={total}
                        aria-label={`${semester.label} progress`}
                    />
                    <span className="font-mono tabular-nums">{doneCount}/{total}</span>
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-3">
                {visibleCourses.map((course) => {
                    const grade = completed[course.code] || '';
                    const passed = isCoursePassed(course.code);
                    const failed = grade === 'F';
                    const { locked, reason } = getCourseLockState(course);
                    const isLocked = !passed && !failed && locked;

                    return (
                        <CourseCard
                            key={course.code}
                            course={course}
                            grade={grade}
                            passed={passed}
                            isCurrent={Boolean(currentCourses[course.code])}
                            isLocked={isLocked}
                            lockReason={reason}
                            relation={getRelationState(course.code)}
                            genEdSelection={genEdSelections[course.code]}
                            allGenEdSelections={genEdSelections}
                            electiveSelection={electiveSelections[course.code]}
                            allElectiveSelections={electiveSelections}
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
        </div>
    );
}