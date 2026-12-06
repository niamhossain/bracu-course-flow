import React, { useState, useEffect } from 'react';

const THEME_STORAGE_KEY = 'brac_courseflow_theme';

const Navbar = () => {
    const [theme, setTheme] = useState(() => {
        try {
            return localStorage.getItem(THEME_STORAGE_KEY) || 'forest';
        } catch {
            return 'forest';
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
        setTheme(e.target.checked ? 'emerald' : 'forest');
    };

    return (
        <header className="sticky top-0 z-50 border-b border-base-300/70 bg-base-100/80 backdrop-blur-md">
            <nav className="navbar max-w-7xl mx-auto px-4 min-h-16">
                <div className="navbar-start">
                    <a href="/" className="flex items-center">
                        <img
                            src="./logo.png"
                            alt="BRAC-COURSEFLOW"
                            className={`h-10 sm:h-12 w-auto object-contain transition-all duration-200 ${theme === 'forest' ? 'invert hue-rotate-180 brightness-110' : ''
                                }`}
                        />
                    </a>
                </div>

                <div className="navbar-end">
                    <label
                        className="btn btn-ghost btn-circle swap swap-rotate"
                        title={theme === 'emerald' ? 'Switch to dark theme' : 'Switch to light theme'}
                    >
                        <input
                            type="checkbox"
                            checked={theme === 'emerald'}
                            onChange={handleToggle}
                            aria-label="Toggle between forest and emerald theme"
                        />
                        {/* swap-on: shown in light (emerald) */}
                        <svg className="swap-on w-5 h-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"
                            fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <circle cx="12" cy="12" r="5" />
                            <path d="M12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4" />
                        </svg>
                        {/* swap-off: shown in dark (forest) */}
                        <svg className="swap-off w-5 h-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"
                            fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                        </svg>
                    </label>
                </div>
            </nav>
        </header>
    );
};

export default Navbar;