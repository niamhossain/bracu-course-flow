import React from 'react';

// TODO: replace every placeholder below with your real details.
const CONTACT = {
    email: 'hello@courseflow.example',
    phone: '+880 1700-000000',
    location: 'Dhaka, Bangladesh',
    github: 'https://github.com/your-username/brac-courseflow',
    facebook: 'https://facebook.com/your-page',
    linkedin: 'https://linkedin.com/in/your-name',
};

const DATA_LAST_UPDATED = 'December 2026';

function Icon({ children }) {
    return (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4 shrink-0" aria-hidden="true">
            {children}
        </svg>
    );
}

export default function Footer() {
    const linkClass = 'inline-flex items-center gap-2 text-base-content/70 hover:text-primary transition-colors';

    return (
        <footer className="mt-12 border-t border-base-300 bg-base-100/80 backdrop-blur">
            <div className="max-w-7xl mx-auto px-4 py-10 grid gap-8 md:grid-cols-3">
                <div className="space-y-3">
                    <h2 className="font-extrabold text-lg tracking-tight">BRAC CourseFlow</h2>
                    <p className="text-sm text-base-content/70 leading-relaxed">
                        An interactive course planner that shows prerequisites, tracks your credits and
                        calculates your CGPA as you go.
                    </p>
                    <p className="text-xs text-base-content/55">Curriculum data last updated: {DATA_LAST_UPDATED}</p>
                </div>

                <div className="space-y-3">
                    <h3 className="text-sm font-semibold uppercase tracking-wide text-base-content/60">Contact</h3>
                    <ul className="space-y-2 text-sm">
                        <li>
                            <a href={`mailto:${CONTACT.email}`} className={linkClass}>
                                <Icon><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></Icon>
                                {CONTACT.email}
                            </a>
                        </li>
                        <li>
                            <a href={`tel:${CONTACT.phone.replace(/[^+\d]/g, '')}`} className={linkClass}>
                                <Icon><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z" /></Icon>
                                {CONTACT.phone}
                            </a>
                        </li>
                        <li className="inline-flex items-center gap-2 text-base-content/70">
                            <Icon><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0z" /><circle cx="12" cy="10" r="3" /></Icon>
                            {CONTACT.location}
                        </li>
                    </ul>
                </div>

                <div className="space-y-3">
                    <h3 className="text-sm font-semibold uppercase tracking-wide text-base-content/60">Links</h3>
                    <ul className="space-y-2 text-sm">
                        <li>
                            <a href={CONTACT.github} target="_blank" rel="noreferrer" className={linkClass}>
                                <Icon><path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.9a3.4 3.4 0 0 0-1-2.6c3.3-.4 6.8-1.6 6.8-7.3A5.7 5.7 0 0 0 19.3 4.8 5.3 5.3 0 0 0 19.2 1S17.9.6 15 2.5a13.4 13.4 0 0 0-7 0C5.1.6 3.8 1 3.8 1a5.3 5.3 0 0 0-.1 3.8A5.7 5.7 0 0 0 2.2 8.8c0 5.7 3.5 6.9 6.8 7.3a3.4 3.4 0 0 0-1 2.6V22" /></Icon>
                                GitHub
                            </a>
                        </li>
                        <li>
                            <a href={CONTACT.facebook} target="_blank" rel="noreferrer" className={linkClass}>
                                <Icon><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" /></Icon>
                                Facebook
                            </a>
                        </li>
                        <li>
                            <a href={CONTACT.linkedin} target="_blank" rel="noreferrer" className={linkClass}>
                                <Icon><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6zM2 9h4v12H2z" /><circle cx="4" cy="4" r="2" /></Icon>
                                LinkedIn
                            </a>
                        </li>
                    </ul>
                </div>
            </div>

            <div className="border-t border-base-300">
                <div className="max-w-7xl mx-auto px-4 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-base-content/60">
                    <p>© {new Date().getFullYear()} BRAC CourseFlow. Made by students, for students.</p>
                    <p className="text-center sm:text-right">
                        Unofficial tool. Always verify prerequisites with your academic advisor.
                    </p>
                </div>
            </div>
        </footer>
    );
}