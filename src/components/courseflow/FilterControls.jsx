import React, { useState } from 'react';
import { Search } from '../Icons';

const FILTERS = [
    { id: 'all', label: 'All' },
    { id: 'current', label: 'Current' },
    { id: 'unlocked', label: 'Available' },
    { id: 'completed', label: 'Completed' },
    { id: 'locked', label: 'Locked' },
];

export default function FilterControls({
    filterMode,
    setFilterMode,
    searchQuery,
    setSearchQuery,
}) {
    const [showLegend, setShowLegend] = useState(false);

    return (
        <div className="print:hidden cf-card p-4 space-y-3">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div
                    role="group"
                    aria-label="Filter courses by status"
                    className="inline-flex flex-wrap gap-1 p-1 rounded-xl"
                    style={{ backgroundColor: 'var(--surface-2)', border: '1px solid var(--border)' }}
                >
                    {FILTERS.map((f) => {
                        const active = filterMode === f.id;
                        return (
                            <button
                                key={f.id}
                                type="button"
                                onClick={() => setFilterMode(f.id)}
                                aria-pressed={active}
                                className="min-h-10 px-3.5 rounded-lg text-xs font-semibold cursor-pointer"
                                style={{
                                    backgroundColor: active ? 'var(--surface)' : 'transparent',
                                    color: active ? 'var(--accent)' : 'var(--text-muted)',
                                    border: active ? '1px solid var(--border)' : '1px solid transparent',
                                }}
                            >
                                {f.label}
                            </button>
                        );
                    })}
                </div>

                <div className="flex items-center gap-2">
                    <div className="relative flex-1 sm:w-64">
                        <Search
                            className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                            style={{ color: 'var(--text-muted)' }}
                        />
                        <input
                            type="search"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search code or course..."
                            aria-label="Search code or course"
                            className="min-h-11 w-full pl-9 pr-3 rounded-xl text-sm outline-none"
                            style={{
                                backgroundColor: 'var(--surface-2)',
                                border: '1px solid var(--border)',
                                color: 'var(--text)',
                            }}
                        />
                    </div>

                    <button
                        type="button"
                        onClick={() => setShowLegend((prev) => !prev)}
                        aria-expanded={showLegend}
                        aria-label="Prerequisite and color legend"
                        title="Prerequisite and color legend"
                        className="min-w-11 min-h-11 flex items-center justify-center rounded-xl text-xs font-bold cursor-pointer shrink-0"
                        style={{
                            backgroundColor: showLegend ? 'var(--accent-soft)' : 'var(--surface-2)',
                            border: '1px solid var(--border)',
                            color: showLegend ? 'var(--accent)' : 'var(--text)',
                        }}
                    >
                        i
                    </button>
                </div>
            </div>

            {showLegend && (
                <div
                    className="pt-3 flex flex-wrap items-center gap-4 text-xs"
                    style={{ borderTop: '1px solid var(--border)', color: 'var(--text-muted)' }}
                >
                    <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: '#16a34a' }} />
                        Completed
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: 'var(--accent)' }} />
                        Current semester
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: '#eab308' }} />
                        GenEd slot
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: '#dc2626' }} />
                        Thesis / Capstone
                    </span>
                </div>
            )}
        </div>
    );
}