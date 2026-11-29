// src/components/SeasonalSanta.jsx
// Seasonal decoration: a small animated Santa sleigh that glides across a slim
// strip at the top of every page. Shows 25 Nov to 6 Jan only, hides itself on
// admin pages, can be closed by the visitor (stays closed for that visit), and
// stands still for anyone whose device is set to reduce motion.
import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import './SeasonalSanta.css';

const HIDE_KEY = 'odusbaba_santa_hidden';

function inSeason(now = new Date()) {
    const m = now.getMonth(); // 0 = Jan
    const d = now.getDate();
    return (m === 10 && d >= 25) || m === 11 || (m === 0 && d <= 6);
}

function readHidden() {
    try { return sessionStorage.getItem(HIDE_KEY) === '1'; } catch { return false; }
}

export default function SeasonalSanta() {
    const { pathname } = useLocation();
    const [hidden, setHidden] = useState(readHidden);

    if (hidden || !inSeason() || pathname.startsWith('/admin')) return null;

    const close = () => {
        try { sessionStorage.setItem(HIDE_KEY, '1'); } catch { /* ignore */ }
        setHidden(true);
    };

    return (
        <div className="ob-santa" role="presentation">
            <span className="ob-santa-star" style={{ left: '8%', top: '30%', animationDelay: '0s' }}>✦</span>
            <span className="ob-santa-star" style={{ left: '22%', top: '62%', animationDelay: '0.7s' }}>✧</span>
            <span className="ob-santa-star" style={{ left: '41%', top: '24%', animationDelay: '1.4s' }}>✦</span>
            <span className="ob-santa-star" style={{ left: '58%', top: '66%', animationDelay: '0.3s' }}>✧</span>
            <span className="ob-santa-star" style={{ left: '73%', top: '28%', animationDelay: '1.1s' }}>✦</span>
            <span className="ob-santa-star" style={{ left: '90%', top: '60%', animationDelay: '1.8s' }}>✧</span>

            <div className="ob-santa-fly" aria-hidden="true">
                <svg className="ob-santa-svg" viewBox="0 -6 150 62" xmlns="http://www.w3.org/2000/svg">
                    {/* reindeer */}
                    <g className="ob-santa-deer">
                        <ellipse cx="28" cy="34" rx="14" ry="7" fill="#8b5a2b" />
                        <path d="M38 31 L44 25" stroke="#8b5a2b" strokeWidth="5" strokeLinecap="round" />
                        <circle cx="45" cy="24" r="5" fill="#8b5a2b" />
                        <circle cx="50" cy="25.5" r="2.2" fill="#e11d48" />
                        <circle cx="46" cy="22.5" r="0.9" fill="#1f2937" />
                        <path d="M43 20 L40 11 M41.5 15.5 L37 13 M45 19 L49 11 M47 15 L51.5 13.5" stroke="#d6b88a" strokeWidth="1.6" strokeLinecap="round" fill="none" />
                        <path d="M14 32 L10 30" stroke="#8b5a2b" strokeWidth="3" strokeLinecap="round" />
                        <path d="M20 39 L17 50 M25 40 L27 50 M32 40 L30 50 M37 39 L41 48" stroke="#6b4423" strokeWidth="2.6" strokeLinecap="round" />
                    </g>
                    {/* harness */}
                    <path d="M40 32 L66 38" stroke="#d4a017" strokeWidth="1.4" fill="none" />
                    {/* sleigh */}
                    <path d="M64 30 H116 Q124 30 124 22 V19 L129 19 Q127 41 112 42 H70 Q62 42 64 30 Z" fill="#c81e2b" />
                    <path d="M66 36 H118" stroke="#e8b923" strokeWidth="1.4" fill="none" />
                    <path d="M58 48 H120 Q133 48 133 37" stroke="#d4a017" strokeWidth="3" strokeLinecap="round" fill="none" />
                    <path d="M74 42 V48 M108 42 V48" stroke="#d4a017" strokeWidth="2" />
                    {/* sack of gifts */}
                    <path d="M104 31 Q102 17 112 16 Q122 17 119 31 Z" fill="#b45309" />
                    <path d="M108 17 Q112 13 116 17" stroke="#7c3a06" strokeWidth="1.6" fill="none" />
                    <rect x="106" y="20" width="4" height="4" fill="#38bdf8" />
                    <rect x="112" y="23" width="4" height="4" fill="#22c55e" />
                    {/* Santa */}
                    <circle cx="90" cy="27" r="11" fill="#d62839" />
                    <path d="M99 24 L106 20" stroke="#d62839" strokeWidth="5" strokeLinecap="round" />
                    <circle cx="90" cy="14" r="6" fill="#f4c7a1" />
                    <path d="M84 16 Q90 25 96 16 Q90 19 84 16 Z" fill="#ffffff" />
                    <ellipse cx="90" cy="19" rx="6" ry="5" fill="#ffffff" />
                    <circle cx="88" cy="13" r="0.9" fill="#1f2937" />
                    <circle cx="93" cy="13" r="0.9" fill="#1f2937" />
                    <circle cx="90.5" cy="15.5" r="1.2" fill="#e8a07a" />
                    <path d="M83 11 L91 -2 Q98 -2 100 7 L97 11 Z" fill="#d62839" />
                    <ellipse cx="90" cy="11.5" rx="8" ry="2.6" fill="#ffffff" />
                    <circle cx="100" cy="7" r="2.8" fill="#ffffff" />
                </svg>
            </div>

            <button type="button" className="ob-santa-close" onClick={close} aria-label="Hide the Santa decoration">
                ×
            </button>
        </div>
    );
}
