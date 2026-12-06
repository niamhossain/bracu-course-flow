import React from 'react';
import { CATEGORY_STYLES } from '../../data/cseData';

const FILTER_TABS = [
    { id: 'all', label: 'All Courses' },
    { id: 'unlocked', label: 'Available Next' },
    { id: 'completed', label: 'Completed' },
    { id: 'locked', label: 'Locked (HP Needed)' },
];

export default function FilterControls({
    filterMode,
    setFilterMode,
    searchQuery,
    setSearchQuery,
    hasProgress,
    onReset,
}) {
    return (
        <div className="bg-base-100 border border-base-300 rounded-2xl p-4 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="join flex-wrap">
                    {FILTER_TABS.map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setFilterMode(tab.id)}
                            className={`btn btn-sm join-item ${filterMode === tab.id ? 'btn-neutral' : 'btn-ghost border-base-300'
                                }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                <div className="flex items-center gap-2">
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search CSE220, Algorithms..."
                        className="input input-sm input-bordered w-full sm:w-60"
                    />
                    {hasProgress && (
                        <button onClick={onReset} className="btn btn-sm btn-ghost text-error">
                            Reset
                        </button>
                    )}
                </div>
            </div>

            <div className="pt-3 border-t border-base-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                    <div className="flex items-center gap-1.5">
                        <span className="w-3.5 h-3.5 rounded-xs border bg-emerald-500/25 border-emerald-500" />
                        <span className="font-medium text-emerald-700 dark:text-emerald-300">Completed</span>
                    </div>
                    {Object.entries(CATEGORY_STYLES).map(([key, style]) => (
                        <div key={key} className="flex items-center gap-1.5">
                            <span className={`w-3.5 h-3.5 rounded-xs border ${style.dot}`} />
                            <span className="text-base-content/80">{style.label}</span>
                        </div>
                    ))}
                </div>
                <div className="flex flex-wrap items-center gap-4 text-base-content/75">
                    <span>
                        <strong className="font-semibold text-base-content">HP:</strong> Hard Prerequisite (Required to unlock)
                    </span>
                    <span>
                        <strong className="font-semibold text-base-content">SP:</strong> Soft Prerequisite (Optional)
                    </span>
                </div>
            </div>
        </div>
    );
}