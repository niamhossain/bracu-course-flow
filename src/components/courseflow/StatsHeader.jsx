import React from 'react';

export default function StatsHeader({ department, combination, title, stats }) {
    return (
        <div className="bg-base-100 border border-base-300 rounded-2xl p-5 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
                <div className="flex flex-wrap items-center gap-2">
                    <span className="badge badge-primary font-semibold">{department}</span>
                    <span className="badge badge-outline">{combination}</span>
                </div>
                <h1 className="text-2xl font-bold tracking-tight mt-1.5">{title}</h1>
                <p className="text-sm text-base-content/70 mt-0.5">
                    Complete Hard Prerequisites (HP) to unlock downstream courses. Click any unlocked course to mark it completed.
                </p>
            </div>

            <div className="stats stats-vertical sm:stats-horizontal bg-base-200/70 border border-base-300 shadow-none">
                <div className="stat py-3 px-5">
                    <div className="stat-title text-xs">Earned Credits</div>
                    <div className="stat-value text-xl text-primary">{stats.earnedCredits}</div>
                    <div className="stat-desc">Excludes non-credit</div>
                </div>
                <div className="stat py-3 px-5">
                    <div className="stat-title text-xs">Current CGPA</div>
                    <div className="stat-value text-xl">{stats.cgpa}</div>
                    <div className="stat-desc">4.00 Scale</div>
                </div>
                <div className="stat py-3 px-5">
                    <div className="stat-title text-xs">Available Next</div>
                    <div className="stat-value text-xl text-success">{stats.unlockedCount}</div>
                    <div className="stat-desc">HP satisfied</div>
                </div>
            </div>
        </div>
    );
}