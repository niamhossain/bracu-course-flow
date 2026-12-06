import React from 'react';
import { Mail, Phone, MapPin, Github, Facebook, Linkedin } from './Icons';

// TODO: replace every placeholder below with your real details.
const CONTACT = {
    email: 'niamhossain469@gmail.com',
    phone: '+880 1400-041214',
    location: 'Dhaka, Bangladesh',
    github: 'https://github.com/niamhossain/bracu-course-flow',
    facebook: 'https://facebook.com/portgas.shanks.503',
    linkedin: 'https://www.linkedin.com/in/niam-hossain/',
};

const DATA_LAST_UPDATED = 'December 2026';

export default function Footer() {
    const linkClass = 'inline-flex items-center gap-2 text-base-content/70 hover:text-primary transition-colors';

    return (
        <footer className="print:hidden mt-12 border-t border-base-300 bg-base-100/80 backdrop-blur">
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
                                <Mail className="w-4 h-4 shrink-0" />
                                {CONTACT.email}
                            </a>
                        </li>
                        <li>
                            <a href={`tel:${CONTACT.phone.replace(/[^+\d]/g, '')}`} className={linkClass}>
                                <Phone className="w-4 h-4 shrink-0" />
                                {CONTACT.phone}
                            </a>
                        </li>
                        <li className="inline-flex items-center gap-2 text-base-content/70">
                            <MapPin className="w-4 h-4 shrink-0" />
                            {CONTACT.location}
                        </li>
                    </ul>
                </div>

                <div className="space-y-3">
                    <h3 className="text-sm font-semibold uppercase tracking-wide text-base-content/60">Links</h3>
                    <ul className="space-y-2 text-sm">
                        <li>
                            <a href={CONTACT.github} target="_blank" rel="noreferrer" className={linkClass}>
                                <Github className="w-4 h-4 shrink-0" />
                                GitHub
                            </a>
                        </li>
                        <li>
                            <a href={CONTACT.facebook} target="_blank" rel="noreferrer" className={linkClass}>
                                <Facebook className="w-4 h-4 shrink-0" />
                                Facebook
                            </a>
                        </li>
                        <li>
                            <a href={CONTACT.linkedin} target="_blank" rel="noreferrer" className={linkClass}>
                                <Linkedin className="w-4 h-4 shrink-0" />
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