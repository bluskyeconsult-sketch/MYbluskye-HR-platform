// src/components/SeasonalSanta.jsx
// Seasonal decoration: a small animated Santa sleigh that glides across a slim
// strip at the top of every page. Shows 25 Nov to 6 Jan only, hides itself on
// admin pages, can be closed by the visitor (stays closed for that visit), and
// stands still for anyone whose device is set to reduce motion.
import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import './SeasonalSanta.css';

// Santa's full team: eight reindeer in four pairs, then Rudolph leading the way.
// "far" row is drawn first, a little higher and darker, so the pairs look side by side.
const NEAR = { coat: '#8b5a2b', legs: '#6b4423' };
const FAR = { coat: '#6e4720', legs: '#4f3218' };
const DULL = '#374151';
const TEAM = [
    { id: 'p1-far', x: 142, y: -5, ...FAR, nose: DULL, delay: '0.3s' },
    { id: 'p2-far', x: 188, y: -5, ...FAR, nose: DULL, delay: '0.1s' },
    { id: 'p3-far', x: 234, y: -5, ...FAR, nose: DULL, delay: '0.4s' },
    { id: 'p4-far', x: 280, y: -5, ...FAR, nose: DULL, delay: '0.2s' },
    { id: 'p1-near', x: 128, y: 0, ...NEAR, nose: DULL, delay: '0s' },
    { id: 'p2-near', x: 174, y: 0, ...NEAR, nose: DULL, delay: '0.2s' },
    { id: 'p3-near', x: 220, y: 0, ...NEAR, nose: DULL, delay: '0.1s' },
    { id: 'p4-near', x: 266, y: 0, ...NEAR, nose: DULL, delay: '0.3s' },
    { id: 'rudolph', x: 312, y: 0, ...NEAR, nose: '#e11d48', delay: '0s' },
];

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
                <svg className="ob-santa-svg" viewBox="0 -6 372 62" xmlns="http://www.w3.org/2000/svg">
                    {/* sleigh and Santa at the back, reindeer team out in front (all facing right) */}
                    <path d="M64 30 H116 Q124 30 124 22 V19 L129 19 Q127 41 112 42 H70 Q62 42 64 30 Z" fill="#c81e2b" />
                    <path d="M66 36 H118" stroke="#e8b923" strokeWidth="1.4" fill="none" />
                    <path d="M58 48 H120 Q133 48 133 37" stroke="#d4a017" strokeWidth="3" strokeLinecap="round" fill="none" />
                    <path d="M74 42 V48 M108 42 V48" stroke="#d4a017" strokeWidth="2" />
                    {/* sack of gifts at the back */}
                    <path d="M66 31 Q64 17 74 16 Q84 17 81 31 Z" fill="#b45309" />
                    <path d="M70 17 Q74 13 78 17" stroke="#7c3a06" strokeWidth="1.6" fill="none" />
                    <rect x="68" y="21" width="4" height="4" fill="#38bdf8" />
                    <rect x="74" y="24" width="4" height="4" fill="#22c55e" />
                    {/* Santa */}
                    <g transform="translate(14 0)">
                        <circle cx="90" cy="27" r="11" fill="#d62839" />
                        <path d="M99 24 L108 28" stroke="#d62839" strokeWidth="5" strokeLinecap="round" />
                        <circle cx="90" cy="14" r="6" fill="#f4c7a1" />
                        <ellipse cx="90" cy="19" rx="6" ry="5" fill="#ffffff" />
                        <circle cx="91.5" cy="13" r="0.9" fill="#1f2937" />
                        <circle cx="95" cy="13" r="0.9" fill="#1f2937" />
                        <circle cx="94" cy="15.5" r="1.2" fill="#e8a07a" />
                        <path d="M83 11 L91 -2 Q98 -2 100 7 L97 11 Z" fill="#d62839" />
                        <ellipse cx="90" cy="11.5" rx="8" ry="2.6" fill="#ffffff" />
                        <circle cx="100" cy="7" r="2.8" fill="#ffffff" />
                    </g>
                    {/* harness reaching the whole team */}
                    <path d="M128 34 L340 33" stroke="#d4a017" strokeWidth="1.4" fill="none" />
                    {/* the full team: four pairs (far row drawn first, slightly higher and darker) and Rudolph out in front */}
                    {TEAM.map((d) => (
                        <g key={d.id} transform={`translate(${d.x} ${d.y})`}>
                            <g className="ob-santa-deer" style={{ animationDelay: d.delay }}>
                                <ellipse cx="28" cy="34" rx="14" ry="7" fill={d.coat} />
                                <path d="M38 31 L44 25" stroke={d.coat} strokeWidth="5" strokeLinecap="round" />
                                <circle cx="45" cy="24" r="5" fill={d.coat} />
                                <circle cx="50" cy="25.5" r="2.2" fill={d.nose} />
                                <circle cx="46" cy="22.5" r="0.9" fill="#1f2937" />
                                <path d="M43 20 L40 11 M41.5 15.5 L37 13 M45 19 L49 11 M47 15 L51.5 13.5" stroke="#d6b88a" strokeWidth="1.6" strokeLinecap="round" fill="none" />
                                <path d="M14 32 L10 30" stroke={d.coat} strokeWidth="3" strokeLinecap="round" />
                                <path d="M20 39 L17 50 M25 40 L27 50 M32 40 L30 50 M37 39 L41 48" stroke={d.legs} strokeWidth="2.6" strokeLinecap="round" />
                                <path d="M36 30 L41 33" stroke="#d4a017" strokeWidth="1.6" strokeLinecap="round" />
                            </g>
                        </g>
                    ))}
                </svg>
            </div>

            <button type="button" className="ob-santa-close" onClick={close} aria-label="Hide the Santa decoration">
                ×
            </button>
        </div>
    );
}
