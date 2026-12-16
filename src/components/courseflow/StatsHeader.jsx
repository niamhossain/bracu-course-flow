import React from 'react';

export default function StatsHeader({ department, combination, title, stats }) {
    const pct = stats.totalCredits > 0
        ? Math.min(100, Math.round((stats.earnedCredits / stats.totalCredits) * 100))
        : 0;

    const radius = 30;
    const circumference = 2 * Math.PI * radius;
    const dashOffset = circumference - (pct / 100) * circumference;

    return (
        <aside
            aria-label="Degree overview"
            className="cf-card cf-hero-tint p-6 lg:sticky lg:top-20 space-y-5"
        >
            <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                    <span>{department}</span>
                    <span>·</span>
                    <span>{combination}</span>
                </div>
                <h1 className="text-[20px] font-semibold tracking-[-0.02em] leading-snug">
                    {title}
                </h1>
            </div>

            <div className="flex items-center gap-4 pt-4" style={{ borderTop: '1px solid var(--border)' }}>
                <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
                    <svg className="w-20 h-20 -rotate-90" viewBox="0 0 72 72" aria-hidden="true">
                        <circle
                            cx="36"
                            cy="36"
                            r={radius}
                            fill="none"
                            stroke="var(--surface-2)"
                            strokeWidth="6"
                        />
                        <circle
                            cx="36"
                            cy="36"
                            r={radius}
                            fill="none"
                            stroke="var(--accent)"
                            strokeWidth="6"
                            strokeLinecap="round"
                            strokeDasharray={circumference}
                            strokeDashoffset={dashOffset}
                            style={{ transition: 'stroke-dashoffset 250ms ease-out' }}
                        />
                    </svg>
                    <span className="text-xs font-bold tabular-nums">
                        {pct}%
                    </span>
                </div>

                <div className="min-w-0 space-y-1">
                    <div className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                        Credits earned
                    </div>
                    <div className="text-[20px] font-bold tracking-[-0.015em] tabular-nums">
                        {stats.earnedCredits} / {stats.totalCredits}
                    </div>
                    <div className="text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
                        {stats.unlockedCount} courses available
                    </div>
                </div>
            </div>

            <div className="rounded-xl p-4" style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)' }}>
                <div className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                    Current CGPA
                </div>
                <div className="text-[32px] leading-tight font-bold tracking-[-0.025em] tabular-nums mt-1">
                    {stats.cgpa}
                </div>
            </div>
        </aside>
    );
}