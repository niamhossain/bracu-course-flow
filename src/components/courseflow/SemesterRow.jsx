import React from 'react';
import CourseCard from './CourseCard';

export default function SemesterRow({
    semester,
    visibleCourses,
    completed,
    isCoursePassed,
    isCourseUnlocked,
    getMissingHardPrereqs,
    getRelationState,
    onHover,
    onLeave,
    onToggle,
    onGradeChange,
}) {
    if (visibleCourses.length === 0) return null;

    const totalSemesterCredits = semester.courses.reduce((sum, c) => sum + c.credits, 0);

    return (
        <div className="bg-base-100 border border-base-300 rounded-2xl p-4 shadow-2xs">
            <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2.5">
                    <span className="badge badge-neutral font-mono font-semibold">{semester.label}</span>
                    <span className="text-xs text-base-content/60">{totalSemesterCredits} Credits</span>
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-3">
                {visibleCourses.map((course) => {
                    const grade = completed[course.code] || '';
                    const passed = isCoursePassed(course.code);
                    const failed = grade === 'F';
                    const unlocked = isCourseUnlocked(course);
                    const missingHp = getMissingHardPrereqs(course);
                    const isLocked = !passed && !failed && !unlocked;

                    return (
                        <CourseCard
                            key={course.code}
                            course={course}
                            grade={grade}
                            passed={passed}
                            isLocked={isLocked}
                            missingHp={missingHp}
                            relation={getRelationState(course.code)}
                            onHover={onHover}
                            onLeave={onLeave}
                            onToggle={onToggle}
                            onGradeChange={onGradeChange}
                        />
                    );
                })}
            </div>
        </div>
    );
}