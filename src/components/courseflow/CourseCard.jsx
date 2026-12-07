import React, { useState, useRef, useEffect } from 'react';
import { CATEGORY_STYLES, GENED_SLOTS, GENED_STREAMS } from '../../data/cseData';
import {
    CS_CSE_ELECTIVES,
    CS_ELECTIVE_SLOTS,
    OUTSIDE_CSE_DEPARTMENTS,
} from '../../data/csData';
import { Lock, Check, Info, X, ChevronDown, ChevronUp } from '../Icons';
import GradePicker from './GradePicker';

export default function CourseCard({
    course,
    grade,
    passed,
    isCurrent = false,
    isLocked,
    lockReason,
    relation,
    genEdSelection,
    allGenEdSelections,
    electiveSelection,
    allElectiveSelections = {},
    onGenEdSelect,
    onElectiveSelect,
    onHover,
    onLeave,
    onToggle,
    onToggleCurrent,
    onGradeChange,
}) {
    const [menuOpen, setMenuOpen] = useState(false);
    const [customMode, setCustomMode] = useState(false);
    const [customDept, setCustomDept] = useState(OUTSIDE_CSE_DEPARTMENTS[0]);
    const [customCode, setCustomCode] = useState('');
    const [customError, setCustomError] = useState('');
    const [gradeOpen, setGradeOpen] = useState(false);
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
    const isElectiveSlot = Boolean(course.isElectiveSlot);

    const selectedCode = isGenEdSlot
        ? genEdSelection?.code || ''
        : isElectiveSlot
            ? electiveSelection?.code || ''
            : '';
    const needsSelection = (isGenEdSlot || isElectiveSlot) && !selectedCode;

    let cardColorClass = catStyle.card;
    if (passed) {
        cardColorClass =
            'bg-emerald-50 border-emerald-400 text-emerald-950 dark:bg-emerald-500/15 dark:border-emerald-500/60 dark:text-emerald-50';
    } else if (failed) {
        cardColorClass = 'bg-error/15 border-error text-base-content';
    } else if (isCurrent) {
        cardColorClass =
            'bg-cyan-50 border-cyan-400 text-cyan-950 dark:bg-cyan-500/15 dark:border-cyan-500/60 dark:text-cyan-50';
    } else if (isLocked) {
        cardColorClass = `${catStyle.card} opacity-60 saturate-50 cursor-not-allowed`;
    }

    const accentBar = passed
        ? 'bg-emerald-500'
        : failed
            ? 'bg-error'
            : isCurrent
                ? 'bg-cyan-500'
                : catStyle.bar;

    let relationRing = '';
    if (relation === 'selected')
        relationRing = 'ring-2 ring-primary ring-offset-2 ring-offset-base-100 shadow-lg';
    else if (relation === 'hard-prereq') relationRing = 'ring-2 ring-error';
    else if (relation === 'soft-prereq') relationRing = 'ring-2 ring-warning';
    else if (relation === 'hard-unlock' || relation === 'soft-unlock')
        relationRing = 'ring-2 ring-success';
    else if (relation === 'dimmed') relationRing = 'opacity-35';

    // --- GenEd Stream Availability Logic ---
    const getOtherStreamCounts = () => {
        const counts = { stream2: 0, stream3: 0, stream4: 0, stream5: 0, external: 0 };
        Object.entries(allGenEdSelections).forEach(([slotId, val]) => {
            if (slotId !== course.code && val?.stream && counts[val.stream] !== undefined) {
                counts[val.stream] += 1;
            }
        });
        return counts;
    };

    const getStreamAvailability = (targetStream) => {
        const otherCounts = getOtherStreamCounts();
        const otherUsedSlots = Object.entries(allGenEdSelections).filter(
            ([slotId, val]) => slotId !== course.code && Boolean(val?.code)
        ).length;

        const totalSlots = GENED_SLOTS.length;
        const remainingSlotsAfterThis = totalSlots - (otherUsedSlots + 1);

        const streamObj = GENED_STREAMS[targetStream];
        if (streamObj && otherCounts[targetStream] >= streamObj.maxAllowed) {
            return {
                disabled: true,
                reason: `Locked: Max ${streamObj.maxAllowed} allowed from ${streamObj.label}`,
            };
        }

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

    // --- CS Elective Availability Logic ---
    const getOutsideCseElectiveAvailability = () => {
        const otherEntries = Object.entries(allElectiveSelections).filter(
            ([slotId, val]) => slotId !== course.code && Boolean(val?.code)
        );
        const otherCseCount = otherEntries.filter(([, val]) => val.type === 'cse').length;
        const otherExternalCount = otherEntries.filter(([, val]) => val.type === 'external').length;
        const maxExternalAllowed = CS_ELECTIVE_SLOTS.length - 1;

        if (otherCseCount === 0 && otherExternalCount >= maxExternalAllowed) {
            return {
                disabled: true,
                reason: 'Locked: At least 1 elective must be from CSE',
            };
        }
        return { disabled: false, reason: '' };
    };

    const getElectiveItemAvailability = (item) => {
        if (!item.active) {
            return {
                disabled: true,
                reason: 'Inactive course — not currently offered',
            };
        }
        if (selectedCode === item.code) {
            return { disabled: false, reason: '' };
        }
        const alreadyPickedElsewhere = Object.entries(allElectiveSelections).some(
            ([slotId, val]) => slotId !== course.code && val?.code === item.code
        );
        if (alreadyPickedElsewhere) {
            return { disabled: true, reason: 'Already selected in another Elective card' };
        }
        return { disabled: false, reason: '' };
    };

    const handleCardClick = () => {
        if (isLocked) return;
        if (needsSelection) {
            setMenuOpen((prev) => !prev);
            return;
        }
        onToggle(course);
    };

    const handlePickGenEdOption = (streamKey, pickedCode) => {
        onGenEdSelect(course.code, { stream: streamKey, code: pickedCode });
        setMenuOpen(false);
        setCustomMode(false);
        setCustomError('');
    };

    const handlePickCseElective = (item) => {
        onElectiveSelect(course.code, {
            type: 'cse',
            code: item.code,
            title: item.title,
            hp: item.hp || [],
            sp: item.sp || [],
        });
        setMenuOpen(false);
        setCustomMode(false);
        setCustomError('');
    };

    const handleCustomGenEdSubmit = (e) => {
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

    const handleCustomElectiveSubmit = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setCustomError('');
        const cleaned = customCode.trim().toUpperCase();
        if (!cleaned) {
            setCustomError('Enter a course code or name.');
            return;
        }
        if (cleaned.startsWith('CSE')) {
            setCustomError('Select CSE courses from the CSE list above.');
            return;
        }
        const alreadyPicked = Object.entries(allElectiveSelections).some(
            ([slotId, val]) => slotId !== course.code && val?.code === cleaned
        );
        if (alreadyPicked) {
            setCustomError(`${cleaned} is already selected in another Elective card.`);
            return;
        }
        const extCheck = getOutsideCseElectiveAvailability();
        if (extCheck.disabled) {
            setCustomError(extCheck.reason);
            return;
        }
        const deptShort = customDept.split('—')[0].trim();
        onElectiveSelect(course.code, {
            type: 'external',
            department: deptShort,
            code: cleaned,
            title: `Elective (${deptShort})`,
            hp: [],
            sp: [],
        });
        setCustomMode(false);
        setCustomCode('');
        setCustomError('');
        setMenuOpen(false);
    };

    const externalGenEdAvailability = getStreamAvailability('external');
    const externalElectiveAvailability = getOutsideCseElectiveAvailability();
    const otherCounts = getOtherStreamCounts();

    const activeCseElectives = CS_CSE_ELECTIVES.filter((item) => item.active);
    const inactiveCseElectives = CS_CSE_ELECTIVES.filter((item) => !item.active);

    const cseElectiveCount = Object.values(allElectiveSelections).filter(
        (v) => v?.type === 'cse'
    ).length;

    const getSubtitle = () => {
        if (isGenEdSlot && selectedCode && genEdSelection?.stream) {
            return genEdSelection.stream === 'external'
                ? 'GenEd Elective (Outside CSE)'
                : GENED_STREAMS[genEdSelection.stream]?.label;
        }
        if (isElectiveSlot && selectedCode && electiveSelection) {
            return electiveSelection.type === 'external'
                ? `Outside CSE (${electiveSelection.department || 'External'})`
                : electiveSelection.title || 'CSE Elective';
        }
        return course.title;
    };

    return (
        <div
            aria-disabled={isLocked}
            title={
                isLocked
                    ? lockReason
                    : needsSelection
                        ? isElectiveSlot
                            ? 'Click to choose an Elective course'
                            : 'Click to choose a GenEd course'
                        : passed
                            ? 'Click to unmark completed'
                            : 'Click to mark completed'
            }
            onMouseEnter={() => onHover(course.code)}
            onMouseLeave={onLeave}
            onClick={handleCardClick}
            className={`group relative rounded-xl border p-3.5 pl-5 transition-all duration-200 flex flex-col justify-between select-none ${menuOpen || gradeOpen ? 'z-40' : ''
                } ${isLocked
                    ? 'cursor-not-allowed'
                    : 'cursor-pointer hover:-translate-y-0.5 hover:shadow-md'
                } ${cardColorClass} ${relationRing}`}
        >
            <span
                aria-hidden="true"
                className={`absolute left-1.5 top-2.5 bottom-2.5 w-1 rounded-full ${accentBar}`}
            />

            {/* Top Row: Code + Status */}
            <div>
                <div className="flex items-start justify-between gap-2">
                    <div>
                        <h3 className="font-mono font-bold text-sm tracking-tight leading-snug">
                            {selectedCode ? selectedCode : course.code}
                        </h3>
                        <p className="text-xs opacity-70 line-clamp-2 mt-0.5 min-h-[2rem] leading-snug">
                            {getSubtitle()}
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
                            <Info className="w-4 h-4" />
                        </button>
                        {passed ? (
                            <span className="badge badge-xs badge-success badge-soft gap-1 font-semibold">
                                <Check className="w-2.5 h-2.5" /> Done
                            </span>
                        ) : failed ? (
                            <span className="badge badge-xs badge-error badge-soft font-semibold">
                                Retake
                            </span>
                        ) : isLocked ? (
                            <span className="badge badge-xs badge-ghost gap-1 opacity-85">
                                <Lock className="w-2.5 h-2.5" /> Locked
                            </span>
                        ) : needsSelection ? (
                            <span className="badge badge-xs badge-warning badge-soft font-medium">
                                Select
                            </span>
                        ) : isCurrent ? (
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onToggleCurrent?.(course);
                                }}
                                title="Click to remove from Current Semester"
                                className="badge badge-xs badge-info font-semibold cursor-pointer"
                            >
                                Current ×
                            </button>
                        ) : !course.isMilestone ? (
                            <div className="flex flex-col items-end gap-1">
                                <span className="badge badge-xs badge-info badge-soft font-medium">
                                    Ready
                                </span>
                                {onToggleCurrent && (
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onToggleCurrent(course);
                                        }}
                                        title="Mark as taking in Current Semester"
                                        className="badge badge-xs badge-ghost border-base-300 hover:border-info hover:text-info cursor-pointer text-[10px]"
                                    >
                                        + Current
                                    </button>
                                )}
                            </div>
                        ) : (
                            <span className="badge badge-xs badge-ghost opacity-70">0 Cr</span>
                        )}
                    </div>
                </div>

                {/* GenEd Stream & Course Dropdown Selector */}
                {isGenEdSlot && (
                    <div ref={dropdownRef} className="relative mt-2" onClick={(e) => e.stopPropagation()}>
                        {customMode ? (
                            <form onSubmit={handleCustomGenEdSubmit} className="space-y-1">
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
                                        className={`input input-bordered input-xs w-full bg-base-100 text-base-content uppercase ${customError ? 'input-error' : ''
                                            }`}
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
                                        <X className="w-3 h-3" />
                                    </button>
                                </div>
                                {customError && (
                                    <p
                                        role="alert"
                                        className="text-[11px] leading-snug text-error bg-base-100 rounded-md px-2 py-1 border border-error/30"
                                    >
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
                                        {selectedCode
                                            ? `${selectedCode} (Change)`
                                            : '-- Choose Stream & Course --'}
                                    </span>
                                    {menuOpen ? (
                                        <ChevronUp className="w-3 h-3 opacity-70" />
                                    ) : (
                                        <ChevronDown className="w-3 h-3 opacity-70" />
                                    )}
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
                                                <X className="w-3 h-3 inline mr-1 -mt-0.5" />
                                                Clear Selection
                                            </button>
                                        )}

                                        {Object.keys(GENED_STREAMS).map((streamKey) => {
                                            const streamObj = GENED_STREAMS[streamKey];
                                            const streamStatus = getStreamAvailability(streamKey);
                                            const totalInStream =
                                                otherCounts[streamKey] +
                                                (genEdSelection?.stream === streamKey ? 1 : 0);

                                            return (
                                                <div key={streamKey}>
                                                    <div
                                                        title={
                                                            streamStatus.disabled
                                                                ? streamStatus.reason
                                                                : ''
                                                        }
                                                        className={`px-2 py-1 text-[10px] font-bold uppercase tracking-wider rounded-md flex items-center justify-between ${streamStatus.disabled
                                                                ? 'bg-base-200/40 text-base-content/40 cursor-not-allowed'
                                                                : 'bg-base-200/70 text-base-content/70'
                                                            }`}
                                                    >
                                                        <span className="truncate">
                                                            {streamObj.label}
                                                        </span>
                                                        <span className="shrink-0 ml-1">
                                                            {totalInStream}/{streamObj.maxAllowed}
                                                            {streamStatus.disabled && (
                                                                <Lock className="w-2.5 h-2.5 inline ml-1 -mt-0.5" />
                                                            )}
                                                        </span>
                                                    </div>

                                                    <div className="mt-1 grid grid-cols-2 gap-1">
                                                        {streamObj.courses.map((optCode) => {
                                                            const { disabled, reason } =
                                                                getOptionAvailability(
                                                                    streamKey,
                                                                    optCode
                                                                );
                                                            const isCurrent =
                                                                selectedCode === optCode;

                                                            return (
                                                                <button
                                                                    key={optCode}
                                                                    type="button"
                                                                    aria-disabled={disabled}
                                                                    title={
                                                                        disabled
                                                                            ? reason
                                                                            : `Select ${optCode}`
                                                                    }
                                                                    onClick={() => {
                                                                        if (disabled) return;
                                                                        handlePickGenEdOption(
                                                                            streamKey,
                                                                            optCode
                                                                        );
                                                                    }}
                                                                    className={`px-2 py-1 rounded-md text-left font-mono text-[11px] flex items-center justify-between transition-colors ${disabled
                                                                            ? 'opacity-40 bg-base-200/50 text-base-content/50 cursor-not-allowed'
                                                                            : isCurrent
                                                                                ? 'bg-primary text-primary-content font-bold cursor-pointer'
                                                                                : 'hover:bg-base-200 cursor-pointer'
                                                                        }`}
                                                                >
                                                                    <span>{optCode}</span>
                                                                    {disabled && (
                                                                        <Lock className="w-2.5 h-2.5" />
                                                                    )}
                                                                </button>
                                                            );
                                                        })}
                                                    </div>
                                                </div>
                                            );
                                        })}

                                        <div className="pt-1 border-t border-base-200">
                                            <button
                                                type="button"
                                                aria-disabled={externalGenEdAvailability.disabled}
                                                title={
                                                    externalGenEdAvailability.disabled
                                                        ? externalGenEdAvailability.reason
                                                        : 'Enter any elective course outside the CSE department'
                                                }
                                                onClick={() => {
                                                    if (externalGenEdAvailability.disabled) return;
                                                    setMenuOpen(false);
                                                    setCustomMode(true);
                                                }}
                                                className={`w-full text-left px-2 py-1.5 rounded-md font-medium flex items-center justify-between ${externalGenEdAvailability.disabled
                                                        ? 'opacity-40 text-base-content/50 cursor-not-allowed'
                                                        : 'text-primary hover:bg-primary/10 cursor-pointer'
                                                    }`}
                                            >
                                                <span>+ Outside CSE Elective...</span>
                                                {externalGenEdAvailability.disabled && (
                                                    <Lock className="w-2.5 h-2.5" />
                                                )}
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                )}

                {/* CS Elective Dropdown Selector */}
                {isElectiveSlot && (
                    <div ref={dropdownRef} className="relative mt-2" onClick={(e) => e.stopPropagation()}>
                        {customMode ? (
                            <form onSubmit={handleCustomElectiveSubmit} className="space-y-1.5">
                                <select
                                    value={customDept}
                                    onChange={(e) => setCustomDept(e.target.value)}
                                    aria-label="Choose department"
                                    className="select select-bordered select-xs w-full bg-base-100 text-base-content"
                                >
                                    {OUTSIDE_CSE_DEPARTMENTS.map((dept) => (
                                        <option key={dept} value={dept}>
                                            {dept}
                                        </option>
                                    ))}
                                </select>
                                <div className="flex items-center gap-1">
                                    <input
                                        type="text"
                                        value={customCode}
                                        onChange={(e) => {
                                            setCustomCode(e.target.value);
                                            if (customError) setCustomError('');
                                        }}
                                        placeholder="Course code / name"
                                        aria-invalid={Boolean(customError)}
                                        className={`input input-bordered input-xs w-full bg-base-100 text-base-content uppercase ${customError ? 'input-error' : ''
                                            }`}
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
                                        <X className="w-3 h-3" />
                                    </button>
                                </div>
                                {customError && (
                                    <p
                                        role="alert"
                                        className="text-[11px] leading-snug text-error bg-base-100 rounded-md px-2 py-1 border border-error/30"
                                    >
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
                                        {selectedCode
                                            ? `${selectedCode} (Change)`
                                            : '-- Choose Elective --'}
                                    </span>
                                    {menuOpen ? (
                                        <ChevronUp className="w-3 h-3 opacity-70" />
                                    ) : (
                                        <ChevronDown className="w-3 h-3 opacity-70" />
                                    )}
                                </button>

                                {menuOpen && (
                                    <div className="absolute left-0 right-0 mt-1 max-h-72 overflow-y-auto rounded-xl bg-base-100 text-base-content border border-base-300 shadow-2xl z-40 p-2 space-y-2 text-xs">
                                        {selectedCode && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    onElectiveSelect(course.code, null);
                                                    setMenuOpen(false);
                                                }}
                                                className="w-full text-left px-2 py-1 rounded-md text-error hover:bg-error/10 font-medium cursor-pointer"
                                            >
                                                <X className="w-3 h-3 inline mr-1 -mt-0.5" />
                                                Clear Selection
                                            </button>
                                        )}

                                        {/* Active CSE Electives */}
                                        <div>
                                            <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider rounded-md bg-base-200/70 text-base-content/70 flex items-center justify-between">
                                                <span>CSE Electives (Active)</span>
                                                <span className="shrink-0 ml-1">
                                                    {cseElectiveCount} CSE (min 1)
                                                </span>
                                            </div>
                                            <div className="mt-1 grid grid-cols-2 gap-1">
                                                {activeCseElectives.map((item) => {
                                                    const { disabled, reason } =
                                                        getElectiveItemAvailability(item);
                                                    const isCurrent = selectedCode === item.code;

                                                    return (
                                                        <button
                                                            key={item.code}
                                                            type="button"
                                                            aria-disabled={disabled}
                                                            title={
                                                                disabled
                                                                    ? `${item.title} — ${reason}`
                                                                    : `${item.title}${item.hp.length
                                                                        ? ` (HP: ${item.hp.join(', ')})`
                                                                        : ''
                                                                    }${item.sp.length
                                                                        ? ` (SP: ${item.sp.join(', ')})`
                                                                        : ''
                                                                    }`
                                                            }
                                                            onClick={() => {
                                                                if (disabled) return;
                                                                handlePickCseElective(item);
                                                            }}
                                                            className={`px-2 py-1 rounded-md text-left font-mono text-[11px] flex items-center justify-between transition-colors ${disabled
                                                                    ? 'opacity-40 bg-base-200/50 text-base-content/50 cursor-not-allowed'
                                                                    : isCurrent
                                                                        ? 'bg-primary text-primary-content font-bold cursor-pointer'
                                                                        : 'hover:bg-base-200 cursor-pointer'
                                                                }`}
                                                        >
                                                            <span>{item.code}</span>
                                                            {disabled && (
                                                                <Lock className="w-2.5 h-2.5" />
                                                            )}
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>

                                        {/* Outside CSE Department Custom Elective */}
                                        <div className="pt-1 border-t border-base-200">
                                            <button
                                                type="button"
                                                aria-disabled={externalElectiveAvailability.disabled}
                                                title={
                                                    externalElectiveAvailability.disabled
                                                        ? externalElectiveAvailability.reason
                                                        : 'Choose a department and enter a non-CSE elective'
                                                }
                                                onClick={() => {
                                                    if (externalElectiveAvailability.disabled) return;
                                                    setMenuOpen(false);
                                                    setCustomMode(true);
                                                }}
                                                className={`w-full text-left px-2 py-1.5 rounded-md font-medium flex items-center justify-between ${externalElectiveAvailability.disabled
                                                        ? 'opacity-40 text-base-content/50 cursor-not-allowed'
                                                        : 'text-primary hover:bg-primary/10 cursor-pointer'
                                                    }`}
                                            >
                                                <span>+ Outside CSE Elective...</span>
                                                {externalElectiveAvailability.disabled && (
                                                    <Lock className="w-2.5 h-2.5" />
                                                )}
                                            </button>
                                        </div>

                                        {/* Inactive CSE Electives (Shown at bottom, unselectable) */}
                                        <div className="pt-1 border-t border-base-200">
                                            <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider rounded-md bg-base-200/40 text-base-content/45 flex items-center justify-between">
                                                <span>CSE Electives (Inactive)</span>
                                                <Lock className="w-2.5 h-2.5" />
                                            </div>
                                            <div className="mt-1 grid grid-cols-2 gap-1">
                                                {inactiveCseElectives.map((item) => (
                                                    <button
                                                        key={item.code}
                                                        type="button"
                                                        aria-disabled="true"
                                                        title={`${item.title} — Inactive course (not currently offered)`}
                                                        onClick={(e) => e.preventDefault()}
                                                        className="px-2 py-1 rounded-md text-left font-mono text-[11px] flex items-center justify-between opacity-40 bg-base-200/50 text-base-content/50 cursor-not-allowed"
                                                    >
                                                        <span>{item.code}</span>
                                                        <Lock className="w-2.5 h-2.5" />
                                                    </button>
                                                ))}
                                            </div>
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
                    <GradePicker
                        courseCode={course.code}
                        value={grade}
                        open={gradeOpen}
                        setOpen={setGradeOpen}
                        onChange={(g) => onGradeChange(course.code, g)}
                    />
                ) : (
                    <span className="text-[10px] font-medium opacity-65 shrink-0">
                        {course.credits > 0 ? `${course.credits} Cr` : ''}
                    </span>
                )}
            </div>
        </div>
    );
}