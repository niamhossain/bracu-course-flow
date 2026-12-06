import React from 'react';
import { Printer } from '../Icons';

export default function StatsHeader({ department, combination, title, stats, onPrint }) {
    const pct = stats.totalCredits > 0
        ? Math.min(100, Math.round((stats.earnedCredits / stats.totalCredits) * 100))
        : 0;

    const tiles = [
        { label: 'Earned Credits', value: stats.earnedCredits, note: `of ${stats.totalCredits}`, tone: 'text-primary' },
        { label: 'Current CGPA', value: stats.cgpa, note: '4.00 scale', tone: 'text-base-content' },
        { label: 'Available Next', value: stats.unlockedCount, note: 'HP satisfied', tone: 'text-success' },
    ];

    return (
        <div className="relative overflow-hidden rounded-3xl border border-base-300 bg-gradient-to-br from-primary/15 via-base-100 to-base-100 p-6 shadow-sm fade-up">
            <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-6">
                <div className="max-w-xl">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="badge badge-primary font-semibold">{department}</span>
                        <span className="badge badge-ghost border-base-300">{combination}</span>
                    </div>
                    <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-3 leading-tight">{title}</h1>
                    <p className="text-sm text-base-content/70 mt-2 leading-relaxed">
                        Complete Hard Prerequisites (HP) to unlock downstream courses. Click any unlocked course to mark it completed.
                    </p>
                    {onPrint && (
                        <button onClick={onPrint} className="btn btn-sm btn-outline gap-2 mt-4 print:hidden">
                            <Printer className="w-4 h-4" />
                            Save as PDF
                        </button>
                    )}
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
                    <div className="flex items-center gap-4 rounded-2xl bg-base-100/70 border border-base-300 px-5 py-3 backdrop-blur">
                        <div
                            className="radial-progress text-primary font-mono font-bold text-sm"
                            style={{ '--value': pct, '--size': '4.5rem', '--thickness': '6px' }}
                            role="progressbar"
                            aria-valuenow={pct}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-label="Degree progress"
                        >
                            {pct}%
                        </div>
                        <div className="text-xs text-base-content/70 leading-tight">
                            <div className="font-semibold text-base-content text-sm">Degree progress</div>
                            <div>{stats.earnedCredits}/{stats.totalCredits} credits</div>
                        </div>
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                        {tiles.map((t) => (
                            <div key={t.label} className="rounded-2xl bg-base-100/70 border border-base-300 px-4 py-3 min-w-28 backdrop-blur">
                                <div className="text-[11px] font-medium uppercase tracking-wide text-base-content/60">{t.label}</div>
                                <div className={`font-mono text-2xl font-bold mt-0.5 ${t.tone}`}>{t.value}</div>
                                <div className="text-[11px] text-base-content/55">{t.note}</div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}