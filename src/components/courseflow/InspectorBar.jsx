import React from 'react';

function CodeList({ items, tone }) {
    if (!items || items.length === 0) {
        return <span className="text-base-content/50">None</span>;
    }
    return (
        <span className="inline-flex flex-wrap gap-1">
            {items.map((c) => (
                <span key={c} className={`badge badge-sm badge-soft font-mono ${tone}`}>{c}</span>
            ))}
        </span>
    );
}

export default function InspectorBar({ activeCourse, missingHp, unlocks, onClear }) {
    const unlockItems = [
        ...(unlocks?.hard || []),
        ...(unlocks?.soft.map((c) => `${c} (SP)`) || []),
    ];

    return (
        <div className="bg-base-100/90 border border-base-300 rounded-2xl px-4 py-3 min-h-[5rem] flex flex-col md:flex-row md:items-center justify-between gap-2 shadow-xs">
            {activeCourse ? (
                <>
                    <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono font-bold text-sm text-primary">{activeCourse.code}</span>
                            <span className="text-sm text-base-content/80">{activeCourse.title}</span>
                            <span className="badge badge-sm badge-ghost">{activeCourse.credits} Cr</span>
                            {missingHp.length > 0 && (
                                <span className="badge badge-sm badge-error badge-soft">
                                    Locked — complete {missingHp.join(', ')} first
                                </span>
                            )}
                        </div>
                        <div className="flex flex-wrap gap-x-6 gap-y-1.5 text-xs items-center">
                            <div className="flex items-center gap-1.5">
                                <span className="font-semibold text-error">Hard Prereq</span>
                                <CodeList items={activeCourse.hp} tone="badge-error" />
                            </div>
                            <div className="flex items-center gap-1.5">
                                <span className="font-semibold text-warning">Soft Prereq</span>
                                <CodeList items={activeCourse.sp} tone="badge-warning" />
                            </div>
                            <div className="flex items-center gap-1.5">
                                <span className="font-semibold text-success">Unlocks</span>
                                <CodeList items={unlockItems} tone="badge-success" />
                            </div>
                        </div>
                    </div>
                    <button
                        onClick={onClear}
                        className="btn btn-xs btn-ghost self-end md:self-center shrink-0"
                    >
                        Clear ✕
                    </button>
                </>
            ) : (
                <p className="text-xs text-base-content/60 flex items-center gap-2">
                    <svg className="w-4 h-4 shrink-0 text-primary" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"
                        fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="10" />
                        <path d="M12 16v-4M12 8h.01" />
                    </svg>
                    <span>
                        Hover over (or tap the ⓘ on) any course card to inspect its <strong className="text-error">Hard Prerequisites</strong>,{' '}
                        <strong className="text-warning">Soft Prerequisites</strong>, and <strong className="text-success">Unlocked Courses</strong>.
                    </span>
                </p>
            )}
        </div>
    );
}