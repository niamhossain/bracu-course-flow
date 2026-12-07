import React from 'react';
import { CATEGORY_STYLES } from '../../data/cseData';
import { Search } from '../Icons';

const FILTER_TABS = [
    { id: 'all', label: 'All Courses' },
    { id: 'current', label: 'Current Semester' },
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
        <>
            <div className="print:hidden sticky top-[6.25rem] md:top-[4.25rem] z-40 bg-base-100/85 backdrop-blur-md border border-base-300 rounded-2xl p-3 shadow-sm fade-up">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div className="inline-flex flex-wrap gap-1 p-1 rounded-xl bg-base-200 border border-base-300 self-start">
                        {FILTER_TABS.map((tab) => (
                            <button
                                key={tab.id}
                                onClick={() => setFilterMode(tab.id)}
                                aria-pressed={filterMode === tab.id}
                                className={`px-3 py-1.5 rounded-lg text-sm transition-all cursor-pointer ${filterMode === tab.id
                                    ? 'bg-base-100 text-base-content font-semibold shadow-sm'
                                    : 'text-base-content/65 hover:text-base-content hover:bg-base-100/50'
                                    }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    <div className="flex items-center gap-2">
                        <label className="input input-sm w-full sm:w-72 rounded-lg">
                            <Search className="w-4 h-4 opacity-50" />
                            <input
                                type="search"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search CSE220, Algorithms..."
                                aria-label="Search courses"
                            />
                        </label>
                        {hasProgress && (
                            <button onClick={onReset} className="btn btn-sm btn-ghost text-error hover:bg-error/10">
                                Reset
                            </button>
                        )}
                    </div>
                </div>
            </div>

            <div className="bg-base-100/70 border border-base-300 rounded-2xl px-4 py-3 shadow-xs print:hidden">
                <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1">
                            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                            <span className="font-medium text-emerald-700 dark:text-emerald-300">Completed</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-1">
                            <span className="w-2.5 h-2.5 rounded-full bg-cyan-500" />
                            <span className="font-medium text-cyan-700 dark:text-cyan-300">Current Sem</span>
                        </span>
                        {Object.entries(CATEGORY_STYLES).map(([key, style]) => (
                            <span key={key} className="inline-flex items-center gap-1.5 rounded-full border border-base-300 bg-base-100 px-2.5 py-1">
                                <span className={`w-2.5 h-2.5 rounded-full border ${style.dot}`} />
                                <span className="text-base-content/80">{style.label}</span>
                            </span>
                        ))}
                    </div>
                    <div className="flex flex-wrap items-center gap-4 text-base-content/70">
                        <span>
                            <strong className="font-mono font-semibold text-error">HP</strong> Hard Prerequisite (required)
                        </span>
                        <span>
                            <strong className="font-mono font-semibold text-warning">SP</strong> Soft Prerequisite (optional)
                        </span>
                    </div>
                </div>
            </div>
        </>
    );
}