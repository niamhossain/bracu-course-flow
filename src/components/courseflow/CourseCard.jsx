import React, { useState, useRef, useEffect } from 'react';
import { CATEGORY_STYLES, GENED_SLOTS, GENED_STREAMS, GRADE_POINTS } from '../../data/cseData';

function LockIcon({ className = 'w-3 h-3' }) {
    return (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
            <rect x="4" y="11" width="16" height="10" rx="2" />
            <path d="M8 11V7a4 4 0 0 1 8 0v4" />
        </svg>
    );
}

export default function CourseCard({
    course,
    grade,
    passed,
    isLocked,
    lockReason,
    relation,
    genEdSelection,
    allGenEdSelections,
    onGenEdSelect,
    onHover,
    onLeave,
    onToggle,
    onGradeChange,
}) {
    const [menuOpen, setMenuOpen] = useState(false);
    const [customMode, setCustomMode] = useState(false);
    const [customCode, setCustomCode] = useState('');
    const [customError, setCustomError] = useState('');
    const dropdownRef = useRef(null);

    useEffect(() => {
        if (!menuOpen) return;
        const handleClickOutside = (e) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
                setMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [menuOpen]);

    const failed = grade === 'F';
    const catStyle = CATEGORY_STYLES[course.category];
    const isGenEdSlot = Boolean(course.isGenEdSlot);
    const selectedCode = genEdSelection?.code || '';
    const needsSelection = isGenEdSlot && !selectedCode;

    let cardColorClass = catStyle.card;
    if (passed) {
        cardColorClass =
            'bg-emerald-50 border-emerald-400 text-emerald-950 dark:bg-emerald-500/15 dark:border-emerald-500/60 dark:text-emerald-50';
    } else if (failed) {
        cardColorClass = 'bg-error/15 border-error text-base-content';
    } else if (isLocked) {
        cardColorClass = `${catStyle.card} opacity-60 saturate-50 cursor-not-allowed`;
    }

    const accentBar = passed ? 'bg-emerald-500' : failed ? 'bg-error' : catStyle.bar;

    let relationRing = '';
    if (relation === 'selected') relationRing = 'ring-2 ring-primary ring-offset-2 ring-offset-base-100 shadow-lg';
    else if (relation === 'hard-prereq') relationRing = 'ring-2 ring-error';
    else if (relation === 'soft-prereq') relationRing = 'ring-2 ring-warning';
    else if (relation === 'hard-unlock' || relation === 'soft-unlock') relationRing = 'ring-2 ring-success';
    else if (relation === 'dimmed') relationRing = 'opacity-35';

    // Compute how many courses from each stream are selected in OTHER GenEd cards
    const getOtherStreamCounts = () => {
        const counts = { stream2: 0, stream3: 0, stream4: 0, stream5: 0, external: 0 };
        Object.entries(allGenEdSelections).forEach(([slotId, val]) => {
            if (slotId !== course.code && val?.stream && counts[val.stream] !== undefined) {
                counts[val.stream] += 1;
            }
        });
        return counts;
    };

    // Check if picking a given stream in THIS card leaves enough remaining slots for unfulfilled mandatory streams (Streams 3, 4, 5)
    const getStreamAvailability = (targetStream) => {
        const otherCounts = getOtherStreamCounts();
        const otherUsedSlots = Object.entries(allGenEdSelections).filter(
            ([slotId, val]) => slotId !== course.code && Boolean(val?.code)
        ).length;

        const totalSlots = GENED_SLOTS.length; // 5 slots
        const remainingSlotsAfterThis = totalSlots - (otherUsedSlots + 1);

        // 1. Check hard cap for the target stream
        const streamObj = GENED_STREAMS[targetStream];
        if (streamObj && otherCounts[targetStream] >= streamObj.maxAllowed) {
            return {
                disabled: true,
                reason: `Locked: Max ${streamObj.maxAllowed} allowed from ${streamObj.label}`,
            };
        }

        // 2. Check combined cap for non-mandatory options (Stream 2 Optional + Outside CSE share the 2 elective slots)
        const hypotheticalCounts = {
            ...otherCounts,
            [targetStream]: (otherCounts[targetStream] || 0) + 1,
        };

        const unfulfilledMandatory = ['stream3', 'stream4', 'stream5'].filter(
            (sKey) => hypotheticalCounts[sKey] < GENED_STREAMS[sKey].minRequired
        );

        if (remainingSlotsAfterThis < unfulfilledMandatory.length) {
            const missingNames = unfulfilledMandatory
                .map((sKey) => GENED_STREAMS[sKey].label.split(':')[0])
                .join(', ');
            return {
                disabled: true,
                reason: `Locked: Remaining GenEd slots must cover ${missingNames} (min 1 each)`,
            };
        }

        return { disabled: false, reason: '' };
    };

    const getOptionAvailability = (streamKey, optionCode) => {
        if (selectedCode === optionCode) {
            return { disabled: false, reason: '' };
        }

        const alreadyPickedElsewhere = Object.entries(allGenEdSelections).some(
            ([slotId, val]) => slotId !== course.code && val?.code === optionCode
        );
        if (alreadyPickedElsewhere) {
            return { disabled: true, reason: 'Already selected in another GenEd card' };
        }

        return getStreamAvailability(streamKey);
    };

    const handleCardClick = () => {
        if (isLocked) return;
        if (needsSelection) {
            setMenuOpen((prev) => !prev);
            return;
        }
        onToggle(course);
    };

    const handlePickOption = (streamKey, pickedCode) => {
        onGenEdSelect(course.code, { stream: streamKey, code: pickedCode });
        setMenuOpen(false);
        setCustomMode(false);
        setCustomError('');
    };

    const handleCustomSubmit = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setCustomError('');
        const cleaned = customCode.trim().toUpperCase();
        if (!cleaned) {
            setCustomError('Enter a course code.');
            return;
        }
        if (cleaned.startsWith('CSE')) {
            setCustomError('GenEd electives must be outside the CSE department.');
            return;
        }
        const alreadyPicked = Object.entries(allGenEdSelections).some(
            ([slotId, val]) => slotId !== course.code && val?.code === cleaned
        );
        if (alreadyPicked) {
            setCustomError(`${cleaned} is already selected in another GenEd card.`);
            return;
        }
        const extCheck = getStreamAvailability('external');
        if (extCheck.disabled) {
            setCustomError(extCheck.reason);
            return;
        }
        onGenEdSelect(course.code, { stream: 'external', code: cleaned });
        setCustomMode(false);
        setCustomCode('');
        setCustomError('');
        setMenuOpen(false);
    };

    const externalAvailability = getStreamAvailability('external');
    const otherCounts = getOtherStreamCounts();

    return (
        <div
            aria-disabled={isLocked}
            title={
                isLocked
                    ? lockReason
                    : needsSelection
                        ? 'Click to choose a GenEd course'
                        : passed
                            ? 'Click to unmark completed'
                            : 'Click to mark completed'
            }
            onMouseEnter={() => onHover(course.code)}
            onMouseLeave={onLeave}
            onClick={handleCardClick}
            className={`group relative rounded-xl border p-3.5 pl-5 transition-all duration-200 flex flex-col justify-between select-none ${menuOpen ? 'z-30' : ''
                } ${isLocked ? 'cursor-not-allowed' : 'cursor-pointer hover:-translate-y-0.5 hover:shadow-md'} ${cardColorClass} ${relationRing}`}
        >
            <span aria-hidden="true" className={`absolute left-1.5 top-2.5 bottom-2.5 w-1 rounded-full ${accentBar}`} />

            {/* Top Row: Code + Status */}
            <div>
                <div className="flex items-start justify-between gap-2">
                    <div>
                        <h3 className="font-mono font-bold text-sm tracking-tight leading-snug">
                            {selectedCode ? selectedCode : course.code}
                        </h3>
                        <p className="text-xs opacity-70 line-clamp-2 mt-0.5 min-h-[2rem] leading-snug">
                            {selectedCode && genEdSelection?.stream
                                ? genEdSelection.stream === 'external'
                                    ? 'GenEd Elective (Outside CSE)'
                                    : GENED_STREAMS[genEdSelection.stream]?.label
                                : course.title}
                        </p>
                    </div>

                    <div className="flex flex-col items-end gap-1 shrink-0">
                        <button
                            type="button"
                            aria-label={`Show prerequisites for ${course.code}`}
                            onClick={(e) => {
                                e.stopPropagation();
                                onHover(course.code);
                            }}
                            onFocus={() => onHover(course.code)}
                            className="hidden pointer-coarse:flex items-center justify-center w-6 h-6 rounded-full text-sm opacity-70 hover:opacity-100 focus-visible:outline-2 focus-visible:outline-primary"
                        >
                            ⓘ
                        </button>
                        {passed ? (
                            <span className="badge badge-xs badge-success badge-soft font-semibold">✓ Done</span>
                        ) : failed ? (
                            <span className="badge badge-xs badge-error badge-soft font-semibold">Retake</span>
                        ) : isLocked ? (
                            <span className="badge badge-xs badge-ghost gap-1 opacity-85"><LockIcon className="w-2.5 h-2.5" /> Locked</span>
                        ) : needsSelection ? (
                            <span className="badge badge-xs badge-warning badge-soft font-medium">
                                Select
                            </span>
                        ) : !course.isMilestone ? (
                            <span className="badge badge-xs badge-info badge-soft font-medium">Ready</span>
                        ) : (
                            <span className="badge badge-xs badge-ghost opacity-70">0 Cr</span>
                        )}
                    </div>
                </div>

                {/* GenEd Stream & Course Dropdown Selector */}
                {isGenEdSlot && (
                    <div ref={dropdownRef} className="relative mt-2" onClick={(e) => e.stopPropagation()}>
                        {customMode ? (
                            <form onSubmit={handleCustomSubmit} className="space-y-1">
                                <div className="flex items-center gap-1">
                                    <input
                                        type="text"
                                        value={customCode}
                                        onChange={(e) => {
                                            setCustomCode(e.target.value);
                                            if (customError) setCustomError('');
                                        }}
                                        placeholder="e.g. ARC101"
                                        aria-invalid={Boolean(customError)}
                                        className={`input input-bordered input-xs w-full bg-base-100 text-base-content uppercase ${customError ? 'input-error' : ''}`}
                                        autoFocus
                                    />
                                    <button type="submit" className="btn btn-xs btn-primary px-2">
                                        Set
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setCustomMode(false);
                                            setCustomError('');
                                        }}
                                        className="btn btn-xs btn-ghost px-1.5"
                                    >
                                        ✕
                                    </button>
                                </div>
                                {customError && (
                                    <p role="alert" className="text-[11px] leading-snug text-error bg-base-100 rounded-md px-2 py-1 border border-error/30">
                                        {customError}
                                    </p>
                                )}
                            </form>
                        ) : (
                            <>
                                <button
                                    type="button"
                                    onClick={() => setMenuOpen((prev) => !prev)}
                                    className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-base-100 text-base-content border border-base-300 hover:border-primary cursor-pointer"
                                >
                                    <span className="truncate">
                                        {selectedCode ? `${selectedCode} (Change)` : '-- Choose Stream & Course --'}
                                    </span>
                                    <span className="text-[10px] opacity-70">{menuOpen ? '▲' : '▼'}</span>
                                </button>

                                {menuOpen && (
                                    <div className="absolute left-0 right-0 mt-1 max-h-72 overflow-y-auto rounded-xl bg-base-100 text-base-content border border-base-300 shadow-2xl z-40 p-2 space-y-2 text-xs">
                                        {selectedCode && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    onGenEdSelect(course.code, null);
                                                    setMenuOpen(false);
                                                }}
                                                className="w-full text-left px-2 py-1 rounded-md text-error hover:bg-error/10 font-medium cursor-pointer"
                                            >
                                                ✕ Clear Selection
                                            </button>
                                        )}

                                        {Object.keys(GENED_STREAMS).map((streamKey) => {
                                            const streamObj = GENED_STREAMS[streamKey];
                                            const streamStatus = getStreamAvailability(streamKey);
                                            const totalInStream =
                                                otherCounts[streamKey] + (genEdSelection?.stream === streamKey ? 1 : 0);

                                            return (
                                                <div key={streamKey}>
                                                    <div
                                                        title={streamStatus.disabled ? streamStatus.reason : ''}
                                                        className={`px-2 py-1 text-[10px] font-bold uppercase tracking-wider rounded-md flex items-center justify-between ${streamStatus.disabled
                                                            ? 'bg-base-200/40 text-base-content/40 cursor-not-allowed'
                                                            : 'bg-base-200/70 text-base-content/70'
                                                            }`}
                                                    >
                                                        <span className="truncate">{streamObj.label}</span>
                                                        <span className="shrink-0 ml-1">
                                                            {totalInStream}/{streamObj.maxAllowed}
                                                            {streamStatus.disabled && <LockIcon className="w-2.5 h-2.5 inline ml-1 -mt-0.5" />}
                                                        </span>
                                                    </div>

                                                    <div className="mt-1 grid grid-cols-2 gap-1">
                                                        {streamObj.courses.map((optCode) => {
                                                            const { disabled, reason } = getOptionAvailability(
                                                                streamKey,
                                                                optCode
                                                            );
                                                            const isCurrent = selectedCode === optCode;

                                                            return (
                                                                <button
                                                                    key={optCode}
                                                                    type="button"
                                                                    aria-disabled={disabled}
                                                                    title={disabled ? reason : `Select ${optCode}`}
                                                                    onClick={() => {
                                                                        if (disabled) return;
                                                                        handlePickOption(streamKey, optCode);
                                                                    }}
                                                                    className={`px-2 py-1 rounded-md text-left font-mono text-[11px] flex items-center justify-between transition-colors ${disabled
                                                                        ? 'opacity-40 bg-base-200/50 text-base-content/50 cursor-not-allowed'
                                                                        : isCurrent
                                                                            ? 'bg-primary text-primary-content font-bold cursor-pointer'
                                                                            : 'hover:bg-base-200 cursor-pointer'
                                                                        }`}
                                                                >
                                                                    <span>{optCode}</span>
                                                                    {disabled && <LockIcon className="w-2.5 h-2.5" />}
                                                                </button>
                                                            );
                                                        })}
                                                    </div>
                                                </div>
                                            );
                                        })}

                                        {/* Outside CSE Department Custom Elective Option */}
                                        <div className="pt-1 border-t border-base-200">
                                            <button
                                                type="button"
                                                aria-disabled={externalAvailability.disabled}
                                                title={
                                                    externalAvailability.disabled
                                                        ? externalAvailability.reason
                                                        : 'Enter any elective course outside the CSE department'
                                                }
                                                onClick={() => {
                                                    if (externalAvailability.disabled) return;
                                                    setMenuOpen(false);
                                                    setCustomMode(true);
                                                }}
                                                className={`w-full text-left px-2 py-1.5 rounded-md font-medium flex items-center justify-between ${externalAvailability.disabled
                                                    ? 'opacity-40 text-base-content/50 cursor-not-allowed'
                                                    : 'text-primary hover:bg-primary/10 cursor-pointer'
                                                    }`}
                                            >
                                                <span>+ Outside CSE Elective...</span>
                                                {externalAvailability.disabled && <LockIcon className="w-2.5 h-2.5" />}
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                )}
            </div>

            {/* Bottom Row: Exact HP | SP Line + Grade Selector */}
            <div className="mt-3 pt-2 border-t border-current/10 flex items-center justify-between gap-2 text-[11px]">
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