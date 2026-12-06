import React, { useEffect, useRef } from 'react';
import { GRADE_POINTS } from '../../data/cseData';
import { ChevronDown } from '../Icons';

export default function GradePicker({ courseCode, value, open, setOpen, onChange }) {
    const ref = useRef(null);

    useEffect(() => {
        if (!open) return;
        const handleOutside = (e) => {
            if (ref.current && !ref.current.contains(e.target)) setOpen(false);
        };
        const handleKey = (e) => {
            if (e.key === 'Escape') setOpen(false);
        };
        document.addEventListener('mousedown', handleOutside);
        document.addEventListener('keydown', handleKey);
        return () => {
            document.removeEventListener('mousedown', handleOutside);
            document.removeEventListener('keydown', handleKey);
        };
    }, [open, setOpen]);

    return (
        <div ref={ref} className="relative" onClick={(e) => e.stopPropagation()}>
            <button
                type="button"
                aria-haspopup="listbox"
                aria-expanded={open}
                aria-label={`Grade for ${courseCode}: ${value}. Change grade`}
                onClick={() => setOpen(!open)}
                className="btn btn-xs h-6 min-h-6 gap-1 px-2 font-mono font-bold bg-base-100 text-base-content border-base-300 hover:border-primary"
            >
                {value}
                <ChevronDown className="w-3 h-3 opacity-60" />
            </button>

            {open && (
                <div
                    role="listbox"
                    aria-label={`Choose grade for ${courseCode}`}
                    className="absolute right-0 bottom-full mb-1.5 w-48 rounded-xl bg-base-100 text-base-content border border-base-300 shadow-2xl z-40 p-2"
                >
                    <div className="px-1 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-base-content/60">
                        Select grade
                    </div>
                    <div className="grid grid-cols-4 gap-1">
                        {Object.entries(GRADE_POINTS).map(([g, pts]) => (
                            <button
                                key={g}
                                type="button"
                                role="option"
                                aria-selected={g === value}
                                title={`${pts.toFixed(1)} points`}
                                onClick={() => {
                                    onChange(g);
                                    setOpen(false);
                                }}
                                className={`py-1 rounded-md font-mono text-xs font-semibold cursor-pointer transition-colors ${g === value
                                    ? 'bg-primary text-primary-content'
                                    : g === 'F'
                                        ? 'text-error hover:bg-error/10'
                                        : 'hover:bg-base-200'
                                    }`}
                            >
                                {g}
                            </button>
                        ))}
                    </div>
                    <button
                        type="button"
                        onClick={() => {
                            onChange('');
                            setOpen(false);
                        }}
                        className="mt-2 w-full text-left px-2 py-1 rounded-md text-xs text-error hover:bg-error/10 font-medium cursor-pointer"
                    >
                        Remove grade
                    </button>
                </div>
            )}
        </div>
    );
}