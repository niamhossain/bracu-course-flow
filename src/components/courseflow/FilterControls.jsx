import React from 'react';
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
        <div className="print:hidden bg-base-100/85 backdrop-blur-md border border-base-300 rounded-2xl p-3 shadow-sm fade-up">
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
    );
}