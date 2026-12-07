import React, { useState, useEffect } from 'react';
import { Sun, Moon, Dots } from './Icons';

const THEME_STORAGE_KEY = 'brac_courseflow_theme';
const DARK = 'cflow-dark';
const LIGHT = 'cflow-light';

const Navbar = ({ program = 'CSE', onProgramChange, onOpenImport, onResetAll, effectsOn, onToggleEffects }) => {
    const [confirmOpen, setConfirmOpen] = useState(false);

    const [theme, setTheme] = useState(() => {
        try {
            const saved = localStorage.getItem(THEME_STORAGE_KEY);
            return saved === LIGHT || saved === 'emerald' ? LIGHT : DARK;
        } catch {
            return DARK;
        }
    });

    useEffect(() => {
        document.documentElement.setAttribute('data-theme', theme);
        try {
            localStorage.setItem(THEME_STORAGE_KEY, theme);
        } catch {
            // Ignore storage errors
        }
    }, [theme]);

    const handleToggle = (e) => {
        setTheme(e.target.checked ? LIGHT : DARK);
    };

    const handleConfirmReset = () => {
        if (onResetAll) onResetAll();
        setConfirmOpen(false);
    };

    const ProgramToggle = ({ fullWidth = false }) => (
        <div
            role="group"
            aria-label="Select degree program"
            className={`inline-flex p-1 rounded-xl bg-base-200 border border-base-300 ${fullWidth ? 'w-full' : ''
                }`}
        >
            {['CSE', 'CS'].map((prog) => (
                <button
                    key={prog}
                    type="button"
                    aria-pressed={program === prog}
                    onClick={() => onProgramChange(prog)}
                    className={`${fullWidth ? 'flex-1 py-1.5' : 'px-4 py-1'
                        } rounded-lg text-xs sm:text-sm font-mono font-bold transition-all cursor-pointer ${program === prog
                            ? 'bg-primary text-primary-content shadow-xs'
                            : 'text-base-content/70 hover:text-base-content'
                        }`}
                >
                    {prog}
                </button>
            ))}
        </div>
    );

    return (
        <>
            <header className="print:hidden sticky top-0 z-50 border-b border-base-300/70 bg-base-100/85 backdrop-blur-md">
                <div className="max-w-7xl mx-auto px-3 sm:px-4">
                    {/* Primary Row */}
                    <nav className="flex items-center justify-between gap-2 min-h-14 sm:min-h-16">
                        <a href="/" className="flex items-center shrink-0">
                            <img
                                src="./logo.png"
                                alt="BRAC-COURSEFLOW"
                                className={`h-8 sm:h-11 w-auto object-contain transition-all duration-200 ${theme === DARK ? 'invert hue-rotate-180 brightness-110' : ''
                                    }`}
                            />
                        </a>

                        {/* Desktop: CSE / CS Switcher centered */}
                        {onProgramChange && (
                            <div className="hidden md:flex items-center justify-center">
                                <ProgramToggle />
                            </div>
                        )}

                        {/* Actions: Import PDF, Reset, FX, Theme */}
                        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                            {onOpenImport && (
                                <button
                                    type="button"
                                    onClick={onOpenImport}
                                    title="Auto-fill courses from your BRACU Grade Sheet PDF"
                                    className="btn btn-xs sm:btn-sm btn-outline btn-primary px-2.5 sm:px-3"
                                >
                                    Import PDF
                                </button>
                            )}
                            {onResetAll && (
                                <button
                                    type="button"
                                    onClick={() => setConfirmOpen(true)}
                                    title="Reset all saved course progress"
                                    className="btn btn-xs sm:btn-sm btn-ghost text-error hover:bg-error/10 px-2 sm:px-3"
                                >
                                    Reset
                                </button>
                            )}
                            {onToggleEffects && (
                                <button
                                    type="button"
                                    onClick={onToggleEffects}
                                    aria-pressed={effectsOn}
                                    aria-label="Toggle background animation"
                                    title={effectsOn ? 'Turn off background animation' : 'Turn on background animation'}
                                    className="btn btn-ghost btn-circle btn-xs sm:btn-sm"
                                >
                                    <Dots className={`w-4 h-4 sm:w-5 sm:h-5 ${effectsOn ? 'text-primary' : 'opacity-50'}`} />
                                </button>
                            )}
                            <label
                                className="btn btn-ghost btn-circle btn-xs sm:btn-sm swap swap-rotate"
                                title={theme === LIGHT ? 'Switch to dark theme' : 'Switch to light theme'}
                            >
                                <input
                                    type="checkbox"
                                    checked={theme === LIGHT}
                                    onChange={handleToggle}
                                    aria-label="Toggle between dark and light theme"
                                />
                                <Sun className="swap-on w-4 h-4 sm:w-5 sm:h-5" />
                                <Moon className="swap-off w-4 h-4 sm:w-5 sm:h-5" />
                            </label>
                        </div>
                    </nav>

                    {/* Mobile Sub-Row: Full-width CSE / CS Switcher visible immediately */}
                    {onProgramChange && (
                        <div className="md:hidden pb-2.5">
                            <ProgramToggle fullWidth />
                        </div>
                    )}
                </div>
            </header>

            {confirmOpen && (
                <dialog open className="modal modal-open">
                    <div className="modal-box border border-base-300 bg-base-100 text-base-content max-w-sm">
                        <h3 className="font-bold text-lg">Reset all data?</h3>
                        <p className="py-3 text-sm text-base-content/75">
                            Do you want to delete all your saved progress, grades, GenEd, and Elective selections for both CSE and CS? This cannot be undone.
                        </p>
                        <div className="modal-action">
                            <button
                                type="button"
                                onClick={() => setConfirmOpen(false)}
                                className="btn btn-sm btn-ghost"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={handleConfirmReset}
                                className="btn btn-sm btn-error"
                            >
                                Yes, delete all
                            </button>
                        </div>
                    </div>
                    <form method="dialog" className="modal-backdrop bg-black/50">
                        <button type="button" onClick={() => setConfirmOpen(false)}>
                            close
                        </button>
                    </form>
                </dialog>
            )}
        </>
    );
};

export default Navbar;