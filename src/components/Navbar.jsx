import React, { useEffect, useRef, useState } from 'react';
import { Sun, Moon, Dots } from './Icons';

const THEME_NAME_KEY = 'brac_courseflow_theme_name';
const THEME_MODE_KEY = 'brac_courseflow_theme_mode';

const PALETTES = [
    { id: 'mint', label: 'Mint', swatch: '#16a34a' },
    { id: 'ocean', label: 'Ocean', swatch: '#2563eb' },
    { id: 'violet', label: 'Violet', swatch: '#7c3aed' },
    { id: 'sunset', label: 'Sunset', swatch: '#ea580c' },
    { id: 'rose', label: 'Rose', swatch: '#e11d48' },
    { id: 'graphite', label: 'Graphite', swatch: '#18181b' },
];

export default function Navbar({
    program,
    onProgramChange,
    onOpenImport,
    onPrint,
    onResetAll,
    effectsOn,
    onToggleEffects,
}) {
    const [colorTheme, setColorTheme] = useState(() => {
        try {
            const saved = localStorage.getItem(THEME_NAME_KEY);
            if (PALETTES.some((p) => p.id === saved)) return saved;
        } catch {
            return 'mint';
        }
        return 'mint';
    });

    const [mode, setMode] = useState(() => {
        try {
            const saved = localStorage.getItem(THEME_MODE_KEY);
            if (saved === 'light' || saved === 'dark') return saved;
        } catch {
            return 'light';
        }
        return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    });

    const [menuOpen, setMenuOpen] = useState(false);
    const [confirmReset, setConfirmReset] = useState(false);

    const menuRef = useRef(null);

    useEffect(() => {
        const combined = `${colorTheme}-${mode}`;
        document.documentElement.setAttribute('data-theme', combined);
        document.documentElement.setAttribute('data-color-theme', colorTheme);
        document.documentElement.setAttribute('data-color-mode', mode);
        try {
            localStorage.setItem(THEME_NAME_KEY, colorTheme);
            localStorage.setItem(THEME_MODE_KEY, mode);
        } catch {
            return;
        }
    }, [colorTheme, mode]);

    useEffect(() => {
        if (!menuOpen) return;
        const handleOutside = (e) => {
            if (menuRef.current && !menuRef.current.contains(e.target)) {
                setMenuOpen(false);
            }
        };
        const handleEscape = (e) => {
            if (e.key === 'Escape') setMenuOpen(false);
        };
        document.addEventListener('mousedown', handleOutside);
        document.addEventListener('keydown', handleEscape);
        return () => {
            document.removeEventListener('mousedown', handleOutside);
            document.removeEventListener('keydown', handleEscape);
        };
    }, [menuOpen]);

    const isDark = mode === 'dark';

    return (
        <header
            className="print:hidden sticky top-0 z-40 backdrop-blur-md"
            style={{
                backgroundColor: isDark ? 'rgba(22, 28, 25, 0.84)' : 'rgba(255, 255, 255, 0.84)',
                borderBottom: '1px solid var(--border)',
            }}
        >
            <div className="max-w-[960px] mx-auto px-4 sm:px-6 min-h-14 py-1.5 flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2.5 min-w-0">
                    <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: 'var(--accent)' }}
                        aria-hidden="true"
                    />
                    <span className="font-semibold text-[16px] tracking-[-0.015em] truncate">
                        BRACU Course Flow
                    </span>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                    <div
                        role="group"
                        aria-label="Degree program"
                        className="inline-flex p-0.5 rounded-lg"
                        style={{ backgroundColor: 'var(--surface-2)', border: '1px solid var(--border)' }}
                    >
                        {['CSE', 'CS'].map((item) => {
                            const active = program === item;
                            return (
                                <button
                                    key={item}
                                    type="button"
                                    onClick={() => onProgramChange(item)}
                                    aria-pressed={active}
                                    className="min-h-9 px-3 rounded-md text-xs font-semibold cursor-pointer"
                                    style={{
                                        backgroundColor: active ? 'var(--surface)' : 'transparent',
                                        color: active ? 'var(--text)' : 'var(--text-muted)',
                                    }}
                                >
                                    {item}
                                </button>
                            );
                        })}
                    </div>

                    <button
                        type="button"
                        onClick={onOpenImport}
                        className="min-h-11 px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                        style={{
                            backgroundColor: 'var(--accent-soft)',
                            color: 'var(--accent)',
                            border: '1px solid var(--border)',
                        }}
                    >
                        <svg
                            className="w-3.5 h-3.5 shrink-0"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                        >
                            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                            <polyline points="17 8 12 3 7 8" />
                            <line x1="12" x2="12" y1="3" y2="15" />
                        </svg>
                        <span>Import gradesheet</span>
                    </button>

                    {!confirmReset ? (
                        <button
                            type="button"
                            onClick={() => setConfirmReset(true)}
                            className="min-h-11 px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                            style={{
                                backgroundColor: 'var(--surface)',
                                color: 'var(--danger)',
                                border: '1px solid var(--border)',
                            }}
                        >
                            <svg
                                className="w-3.5 h-3.5 shrink-0"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                            >
                                <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                                <path d="M3 3v5h5" />
                            </svg>
                            <span>Reset</span>
                        </button>
                    ) : (
                        <div
                            className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg"
                            style={{
                                backgroundColor: 'var(--surface)',
                                border: '1px solid var(--danger)',
                            }}
                        >
                            <span className="text-xs font-medium px-1" style={{ color: 'var(--danger)' }}>
                                Reset?
                            </span>
                            <button
                                type="button"
                                onClick={() => {
                                    setConfirmReset(false);
                                    onResetAll();
                                }}
                                className="min-h-9 px-2.5 rounded-md text-xs font-semibold cursor-pointer"
                                style={{ backgroundColor: 'var(--danger)', color: '#ffffff' }}
                            >
                                Yes
                            </button>
                            <button
                                type="button"
                                onClick={() => setConfirmReset(false)}
                                className="min-h-9 px-2.5 rounded-md text-xs font-medium cursor-pointer"
                                style={{ backgroundColor: 'var(--surface-2)', color: 'var(--text)' }}
                            >
                                Cancel
                            </button>
                        </div>
                    )}

                    <div ref={menuRef} className="relative">
                        <button
                            type="button"
                            aria-haspopup="menu"
                            aria-expanded={menuOpen}
                            aria-label="More options"
                            onClick={() => setMenuOpen((prev) => !prev)}
                            className="min-w-11 min-h-11 px-3 flex items-center justify-center rounded-lg text-base font-semibold cursor-pointer"
                            style={{
                                backgroundColor: menuOpen ? 'var(--accent-soft)' : 'var(--surface)',
                                border: '1px solid var(--border)',
                                color: menuOpen ? 'var(--accent)' : 'var(--text)',
                            }}
                        >
                            •••
                        </button>

                        {menuOpen && (
                            <div
                                role="menu"
                                aria-label="Appearance and actions"
                                className="cf-card absolute right-0 mt-2 w-64 p-4 space-y-3.5 z-50"
                            >
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                                        Theme
                                    </span>
                                    <span className="text-xs font-medium capitalize">
                                        {colorTheme}
                                    </span>
                                </div>

                                <div className="grid grid-cols-6 gap-2">
                                    {PALETTES.map((p) => {
                                        const selected = colorTheme === p.id;
                                        return (
                                            <button
                                                key={p.id}
                                                type="button"
                                                aria-label={`${p.label} theme`}
                                                title={p.label}
                                                onClick={() => setColorTheme(p.id)}
                                                className="min-w-8 min-h-8 w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
                                                style={{
                                                    backgroundColor: p.swatch,
                                                    outline: selected ? '2px solid var(--accent)' : 'none',
                                                    outlineOffset: '2px',
                                                    boxShadow: selected ? '0 0 0 2px var(--surface)' : 'none',
                                                }}
                                            />
                                        );
                                    })}
                                </div>

                                <div
                                    className="pt-3 flex items-center justify-between gap-2"
                                    style={{ borderTop: '1px solid var(--border)' }}
                                >
                                    <span className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                                        Mode
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => setMode(isDark ? 'light' : 'dark')}
                                        className="min-h-9 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                                        style={{
                                            backgroundColor: 'var(--surface-2)',
                                            border: '1px solid var(--border)',
                                            color: 'var(--text)',
                                        }}
                                    >
                                        {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                                        <span>{isDark ? 'Light' : 'Dark'}</span>
                                    </button>
                                </div>

                                {onToggleEffects && (
                                    <div
                                        className="pt-3 flex items-center justify-between gap-2"
                                        style={{ borderTop: '1px solid var(--border)' }}
                                    >
                                        <span className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                                            Falling dots
                                        </span>
                                        <button
                                            type="button"
                                            onClick={onToggleEffects}
                                            aria-pressed={effectsOn}
                                            className="min-h-9 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                                            style={{
                                                backgroundColor: effectsOn ? 'var(--accent-soft)' : 'var(--surface-2)',
                                                border: '1px solid var(--border)',
                                                color: effectsOn ? 'var(--accent)' : 'var(--text-muted)',
                                            }}
                                        >
                                            <Dots className="w-3.5 h-3.5" />
                                            <span>{effectsOn ? 'On' : 'Off'}</span>
                                        </button>
                                    </div>
                                )}

                                <div className="pt-3" style={{ borderTop: '1px solid var(--border)' }}>
                                    <button
                                        type="button"
                                        role="menuitem"
                                        onClick={() => {
                                            setMenuOpen(false);
                                            if (onPrint) onPrint();
                                            else window.print();
                                        }}
                                        className="w-full min-h-10 px-3 rounded-lg text-left text-xs font-semibold cursor-pointer"
                                        style={{
                                            backgroundColor: 'var(--surface-2)',
                                            color: 'var(--text)',
                                        }}
                                    >
                                        Save as PDF
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </header>
    );
}