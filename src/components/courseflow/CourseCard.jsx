import React from 'react';
import { CATEGORY_STYLES, GRADE_POINTS } from '../../data/cseData';

export default function CourseCard({
    course,
    grade,
    passed,
    isLocked,
    missingHp,
    relation,
    onHover,
    onLeave,
    onToggle,
    onGradeChange,
}) {
    const failed = grade === 'F';
    const catStyle = CATEGORY_STYLES[course.category];

    let cardColorClass = catStyle.card;
    if (passed) {
        cardColorClass =
            'bg-emerald-500/15 border-emerald-500 text-emerald-950 dark:bg-emerald-500/20 dark:border-emerald-400 dark:text-emerald-50 shadow-2xs';
    } else if (failed) {
        cardColorClass = 'bg-error/15 border-error text-base-content';
    } else if (isLocked) {
        cardColorClass = `${catStyle.card} opacity-60 cursor-not-allowed`;
    }

    let relationRing = '';
    if (relation === 'selected') relationRing = 'ring-2 ring-primary';
    else if (relation === 'hard-prereq') relationRing = 'ring-2 ring-error';
    else if (relation === 'soft-prereq') relationRing = 'ring-2 ring-warning';
    else if (relation === 'hard-unlock' || relation === 'soft-unlock') relationRing = 'ring-2 ring-success';
    else if (relation === 'dimmed') relationRing = 'opacity-35';

    return (
        <div
            aria-disabled={isLocked}
            title={
                isLocked
                    ? `Locked: Complete ${missingHp.join(', ')} first`
                    : passed
                        ? 'Click to unmark completed'
                        : 'Click to mark completed'
            }
            onMouseEnter={() => onHover(course.code)}
            onMouseLeave={onLeave}
            onClick={() => onToggle(course)}
            className={`group relative rounded-xl border p-3.5 transition-colors transition-opacity duration-150 flex flex-col justify-between select-none ${isLocked ? '' : 'cursor-pointer'
                } ${cardColorClass} ${relationRing}`}
        >
            {/* Top Row: Code + Status */}
            <div>
                <div className="flex items-start justify-between gap-2">
                    <div>
                        <h3 className="font-bold text-sm tracking-tight leading-snug">{course.code}</h3>
                        <p className="text-xs opacity-80 line-clamp-2 mt-0.5 min-h-[2rem]">{course.title}</p>
                    </div>

                    <div className="flex flex-col items-end gap-1 shrink-0">
                        {passed ? (
                            <span className="badge badge-xs badge-success font-semibold">✓ Done</span>
                        ) : failed ? (
                            <span className="badge badge-xs badge-error font-semibold">Retake</span>
                        ) : isLocked ? (
                            <span className="badge badge-xs badge-ghost gap-1 opacity-85">🔒 Locked</span>
                        ) : !course.isMilestone ? (
                            <span className="badge badge-xs badge-info badge-outline font-medium">Ready</span>
                        ) : (
                            <span className="badge badge-xs badge-ghost opacity-70">0 Cr</span>
                        )}
                    </div>
                </div>
            </div>

            {/* Bottom Row: Exact HP | SP Line + Grade Selector */}
            <div className="mt-3 pt-2 border-t border-current/15 flex items-center justify-between gap-2 text-[11px]">
                <div
                    className="truncate font-mono opacity-85"
                    title={`HP: ${course.hp.join(', ') || '-'} | SP: ${course.sp.join(', ') || '-'}`}
                >
                    <span>HP: {course.hp.length ? course.hp.join('+') : '-'}</span>
                    <span className="mx-1 opacity-50">|</span>
                    <span>SP: {course.sp.length ? course.sp.join('+') : '-'}</span>
                </div>

                {grade && !course.isMilestone ? (
                    <select
                        aria-label={`Grade for ${course.code}`}
                        value={grade}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => onGradeChange(course.code, e.target.value)}
                        className="select select-bordered select-xs h-6 min-h-6 px-1.5 text-xs font-bold bg-base-100 text-base-content"
                    >
                        {Object.keys(GRADE_POINTS).map((g) => (
                            <option key={g} value={g}>
                                {g}
                            </option>
                        ))}
                    </select>
                ) : (
                    <span className="text-[10px] font-medium opacity-65 shrink-0">
                        {course.credits > 0 ? `${course.credits} Cr` : ''}
                    </span>
                )}
            </div>
        </div>
    );
}