import React, { useState } from 'react';
import { GENED_STREAMS, GRADE_POINTS } from '../../data/cseData';
import { CS_CSE_ELECTIVES } from '../../data/csData';

const GRADED_LIST = Object.keys(GRADE_POINTS);

function getCardFillStyle(isPassed, isCurrent, isGenEdSlot, isMilestone, nextAvailable) {
    if (isMilestone) {
        return {
            backgroundColor: 'rgba(220, 38, 38, 0.08)',
            borderColor: 'rgba(220, 38, 38, 0.35)',
        };
    }
    if (isPassed) {
        return {
            backgroundColor: 'rgba(22, 163, 74, 0.09)',
            borderColor: 'rgba(22, 163, 74, 0.35)',
        };
    }
    if (isCurrent) {
        return {
            backgroundColor: 'var(--accent-soft)',
            borderColor: 'var(--accent)',
        };
    }
    if (isGenEdSlot) {
        return {
            backgroundColor: 'rgba(234, 179, 8, 0.1)',
            borderColor: 'rgba(234, 179, 8, 0.38)',
        };
    }
    if (nextAvailable) {
        return {
            backgroundColor: 'var(--surface)',
            borderColor: 'var(--accent)',
        };
    }
    return {
        backgroundColor: 'var(--surface)',
        borderColor: 'var(--border)',
    };
}

export default function CourseCard({
    course,
    isSelected,
    isPassed,
    isCurrent,
    nextAvailable = false,
    grade,
    locked,
    lockReason,
    relation,
    genEdSelection,
    genEdSelections = {},
    electiveSelection,
    electiveSelections = {},
    onGenEdSelect,
    onElectiveSelect,
    onHover,
    onLeave,
    onToggle,
    onToggleCurrent,
    onGradeChange,
}) {
    const [showDetails, setShowDetails] = useState(false);

    const isGenEdSlot = Boolean(course.isGenEdSlot);
    const isElectiveSlot = Boolean(course.isElectiveSlot);
    const isMilestone = Boolean(course.isMilestone);

    const pickedCode = electiveSelection?.code || genEdSelection?.code || '';
    const displayCode = pickedCode
        ? pickedCode
        : isGenEdSlot
            ? 'GENED'
            : isElectiveSlot
                ? 'ELECTIVE'
                : course.code;

    const displayTitle =
        electiveSelection?.title ||
        genEdSelection?.title ||
        course.title ||
        course.code;

    const missingSlotPick =
        (isGenEdSlot && !genEdSelection?.code) ||
        (isElectiveSlot && !electiveSelection?.code);

    const isDimmed = relation === 'dimmed';
    const fillStyle = getCardFillStyle(isPassed, isCurrent, isGenEdSlot, isMilestone, nextAvailable);

    const selectStyle = {
        backgroundColor: 'var(--surface)',
        border: '1px solid var(--border)',
        color: 'var(--text)',
    };

    return (
        <article
            onMouseEnter={() => onHover?.(course.code)}
            onMouseLeave={() => onLeave?.()}
            className="cf-card cf-card-interactive p-4 flex flex-col justify-between gap-3"
            style={{
                ...fillStyle,
                opacity: isDimmed ? 0.45 : locked && !isPassed ? 0.72 : 1,
            }}
        >
            <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                        <div className="flex items-center gap-2">
                            <span className="font-mono text-sm font-bold tracking-tight">
                                {displayCode}
                            </span>
                            <span className="text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
                                {course.credits} cr
                            </span>
                        </div>
                        <p className="text-sm leading-snug mt-0.5" style={{ color: 'var(--text)' }}>
                            {displayTitle}
                        </p>
                    </div>

                    <div className="shrink-0 flex items-center gap-1">
                        {isPassed && (
                            <span
                                title="Completed"
                                className="w-6 h-6 rounded-full inline-flex items-center justify-center text-xs font-bold"
                                style={{ backgroundColor: 'rgba(22, 163, 74, 0.16)', color: '#16a34a' }}
                            >
                                ✓
                            </span>
                        )}
                        {!isPassed && isCurrent && (
                            <span
                                title="Current semester"
                                className="px-2 py-0.5 rounded-full text-[11px] font-semibold"
                                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
                            >
                                Current
                            </span>
                        )}
                        {!isPassed && !isCurrent && locked && (
                            <span
                                title={lockReason || 'Locked'}
                                className="w-6 h-6 rounded-full inline-flex items-center justify-center text-xs"
                                style={{ backgroundColor: 'var(--surface-2)', color: 'var(--text-muted)' }}
                            >
                                •
                            </span>
                        )}
                    </div>
                </div>

                {isGenEdSlot && onGenEdSelect && (
                    <select
                        value={genEdSelection?.code || ''}
                        onChange={(e) => {
                            const code = e.target.value;
                            if (!code) {
                                onGenEdSelect(course.code, null);
                                return;
                            }
                            for (const [streamKey, streamObj] of Object.entries(GENED_STREAMS)) {
                                if (streamObj.courses.includes(code)) {
                                    onGenEdSelect(course.code, {
                                        code,
                                        title: streamObj.label,
                                        stream: streamKey,
                                    });
                                    return;
                                }
                            }
                        }}
                        aria-label={`Select GenEd course for ${course.code}`}
                        className="min-h-10 w-full px-2.5 rounded-lg text-xs font-medium cursor-pointer"
                        style={selectStyle}
                    >
                        <option value="">Choose GenEd course...</option>
                        {Object.entries(GENED_STREAMS).map(([streamKey, streamObj]) => {
                            const usedInStream = Object.entries(genEdSelections).filter(
                                ([slotKey, val]) => slotKey !== course.code && val?.stream === streamKey
                            ).length;
                            const streamFull = usedInStream >= streamObj.maxAllowed;
                            return (
                                <optgroup
                                    key={streamKey}
                                    label={`${streamObj.label} (${usedInStream}/${streamObj.maxAllowed})`}
                                    disabled={streamFull}
                                >
                                    {streamObj.courses.map((cCode) => (
                                        <option key={cCode} value={cCode} disabled={streamFull}>
                                            {cCode}
                                        </option>
                                    ))}
                                </optgroup>
                            );
                        })}
                    </select>
                )}

                {isElectiveSlot && onElectiveSelect && (
                    <select
                        value={electiveSelection?.code || ''}
                        onChange={(e) => {
                            const code = e.target.value;
                            if (!code) {
                                onElectiveSelect(course.code, null);
                                return;
                            }
                            const found = CS_CSE_ELECTIVES.find((item) => item.code === code);
                            if (found) {
                                onElectiveSelect(course.code, {
                                    code: found.code,
                                    title: found.title,
                                    hp: found.hp || [],
                                    sp: found.sp || [],
                                });
                            }
                        }}
                        aria-label={`Select elective for ${course.code}`}
                        className="min-h-10 w-full px-2.5 rounded-lg text-xs font-medium cursor-pointer"
                        style={selectStyle}
                    >
                        <option value="">Choose elective...</option>
                        {CS_CSE_ELECTIVES.map((item) => {
                            const takenElsewhere = Object.entries(electiveSelections).some(
                                ([slotKey, val]) => slotKey !== course.code && val?.code === item.code
                            );
                            return (
                                <option key={item.code} value={item.code} disabled={takenElsewhere}>
                                    {item.code} — {item.title}
                                </option>
                            );
                        })}
                    </select>
                )}

                {locked && !isPassed && lockReason && (
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        {lockReason}
                    </p>
                )}
            </div>

            <div
                className="pt-2.5 flex items-center justify-between gap-2 flex-wrap"
                style={{ borderTop: '1px solid var(--border)' }}
            >
                <div className="flex items-center gap-1.5">
                    <button
                        type="button"
                        disabled={(!isSelected && locked) || missingSlotPick}
                        onClick={() => onToggle(course)}
                        className="min-h-9 px-3 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-45"
                        style={
                            isSelected
                                ? {
                                    backgroundColor: 'rgba(22, 163, 74, 0.16)',
                                    color: '#16a34a',
                                    border: '1px solid rgba(22, 163, 74, 0.35)',
                                }
                                : {
                                    backgroundColor: 'var(--surface-2)',
                                    color: 'var(--text)',
                                    border: '1px solid var(--border)',
                                }
                        }
                    >
                        {isSelected ? 'Done' : 'Mark done'}
                    </button>

                    {!isSelected && !isMilestone && onToggleCurrent && (
                        <button
                            type="button"
                            disabled={locked || missingSlotPick}
                            onClick={() => onToggleCurrent(course)}
                            className="min-h-9 px-2.5 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-45"
                            style={
                                isCurrent
                                    ? {
                                        backgroundColor: 'var(--accent)',
                                        color: 'var(--accent-contrast)',
                                    }
                                    : {
                                        backgroundColor: 'var(--surface-2)',
                                        color: 'var(--text-muted)',
                                        border: '1px solid var(--border)',
                                    }
                            }
                        >
                            {isCurrent ? 'In semester' : '+ Semester'}
                        </button>
                    )}
                </div>

                <div className="flex items-center gap-1.5">
                    {isSelected && onGradeChange && (
                        <select
                            value={grade}
                            onChange={(e) => onGradeChange(course.code, e.target.value)}
                            aria-label={`Grade for ${displayCode}`}
                            className="min-h-9 px-2 rounded-lg text-xs font-semibold tabular-nums cursor-pointer"
                            style={selectStyle}
                        >
                            {GRADED_LIST.map((g) => (
                                <option key={g} value={g}>
                                    {g}
                                </option>
                            ))}
                        </select>
                    )}

                    <button
                        type="button"
                        onClick={() => setShowDetails((prev) => !prev)}
                        aria-expanded={showDetails}
                        className="min-h-9 px-2.5 rounded-lg text-xs font-medium cursor-pointer"
                        style={{
                            backgroundColor: showDetails ? 'var(--accent-soft)' : 'transparent',
                            color: showDetails ? 'var(--accent)' : 'var(--text-muted)',
                        }}
                    >
                        Details
                    </button>
                </div>
            </div>

            {showDetails && (
                <div
                    className="pt-2.5 text-xs space-y-1"
                    style={{ borderTop: '1px solid var(--border)', color: 'var(--text-muted)' }}
                >
                    <div>
                        <span className="font-semibold" style={{ color: 'var(--text)' }}>Prereq: </span>
                        {course.hp && course.hp.length > 0 ? course.hp.join(', ') : 'None'}
                    </div>
                    {course.sp && course.sp.length > 0 && (
                        <div>
                            <span className="font-semibold" style={{ color: 'var(--text)' }}>Coreq / Soft: </span>
                            {course.sp.join(', ')}
                        </div>
                    )}
                </div>
            )}
        </article>
    );
}