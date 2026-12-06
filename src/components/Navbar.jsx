import React, { useState, useEffect } from 'react';
import { Sun, Moon, Dots } from './Icons';

const THEME_STORAGE_KEY = 'brac_courseflow_theme';
const DARK = 'cflow-dark';
const LIGHT = 'cflow-light';

const Navbar = ({ effectsOn, onToggleEffects }) => {
    const [theme, setTheme] = useState(() => {
        try {
            const saved = localStorage.getItem(THEME_STORAGE_KEY);
            // 'emerald' was the old light theme name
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

    return (
        <header className="print:hidden sticky top-0 z-50 border-b border-base-300/70 bg-base-100/80 backdrop-blur-md">
            <nav className="navbar max-w-7xl mx-auto px-4 min-h-16">
                <div className="navbar-start">
                    <a href="/" className="flex items-center">
                        <img
                            src="./logo.png"
                            alt="BRAC-COURSEFLOW"
                            className={`h-10 sm:h-12 w-auto object-contain transition-all duration-200 ${theme === DARK ? 'invert hue-rotate-180 brightness-110' : ''
                                }`}
                        />
                    </a>
                </div>

                <div className="navbar-end gap-1">
                    {onToggleEffects && (
                        <button
                            type="button"
                            onClick={onToggleEffects}
                            aria-pressed={effectsOn}
                            aria-label="Toggle background animation"
                            title={effectsOn ? 'Turn off background animation' : 'Turn on background animation'}
                            className="btn btn-ghost btn-circle"
                        >
                            <Dots className={`w-5 h-5 ${effectsOn ? 'text-primary' : 'opacity-50'}`} />
                        </button>
                    )}
                    <label
                        className="btn btn-ghost btn-circle swap swap-rotate"
                        title={theme === LIGHT ? 'Switch to dark theme' : 'Switch to light theme'}
                    >
                        <input
                            type="checkbox"
                            checked={theme === LIGHT}
                            onChange={handleToggle}
                            aria-label="Toggle between dark and light theme"
                        />
                        {/* swap-on: shown in light (emerald) */}
                        <Sun className="swap-on w-5 h-5" />
                        {/* swap-off: shown in dark (forest) */}
                        <Moon className="swap-off w-5 h-5" />
                    </label>
                </div>
            </nav>
        </header>
    );
};

export default Navbar;