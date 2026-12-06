import React from 'react';

export default function InspectorBar({ activeCourse, missingHp, unlocks, onClear }) {
    return (
        <div className="bg-base-100 border border-base-300 rounded-2xl px-4 py-3 min-h-[4.25rem] flex flex-col md:flex-row md:items-center justify-between gap-2 shadow-2xs">
            {activeCourse ? (
                <>
                    <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-sm text-primary">{activeCourse.code}</span>
                            <span className="text-sm text-base-content/80">— {activeCourse.title}</span>
                            <span className="badge badge-xs badge-ghost">{activeCourse.credits} Cr</span>
                            {missingHp.length > 0 && (
                                <span className="badge badge-xs badge-error badge-outline">
                                    Locked — Complete {missingHp.join(', ')} first
                                </span>
                            )}
                        </div>
                        <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs">
                            <div>
                                <span className="font-semibold text-error">Hard Prereq (HP): </span>
                                {activeCourse.hp.length > 0 ? activeCourse.hp.join(', ') : 'None'}
                            </div>
                            <div>
                                <span className="font-semibold text-warning">Soft Prereq (SP): </span>
                                {activeCourse.sp.length > 0 ? activeCourse.sp.join(', ') : 'None'}
                            </div>
                            <div>
                                <span className="font-semibold text-success">Unlocks: </span>
                                {[
                                    ...(unlocks?.hard || []),
                                    ...(unlocks?.soft.map((c) => `${c} (SP)`) || []),
                                ].join(', ') || 'None'}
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
                <p className="text-xs text-base-content/60">
                    Hover over any course card to inspect its <strong className="text-error">Hard Prerequisites</strong>,{' '}
                    <strong className="text-warning">Soft Prerequisites</strong>, and <strong className="text-success">Unlocked Courses</strong>.
                </p>
            )}
        </div>
    );
}