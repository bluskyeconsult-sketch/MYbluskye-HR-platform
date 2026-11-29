// src/App.jsx - UNIFIED & OPTIMIZED FOR MOBILE WITH FIXED ANIMATIONS
// ODUSBABA v13.2 - Complete Production Ready with Mobile-First Layout
//
// FIXED (2026-08-07):
// 0a. Added the missing /jobs/:id route — JobDetailPage.jsx was fixed back
//     in Phase 3+4 (disconnected client, race condition, wrong insert
//     fields) but was NEVER actually imported or routed anywhere in this
//     file. Every "View Details" link to a job has 404'd this entire time.
// 0b. Added the missing /learning/:id route — CoursesPage.jsx and
//    LearnerDashboard.jsx have always linked here, but nothing was routed
//    to it, so every "Start Course"/"Continue Learning" click 404'd. See
//    the new src/pages/CourseDetail.jsx.
// 1. Navbar.checkAuth, ProtectedRoute.checkAuth, and handleLogout all called
//    /api/index?action=session, ?action=profile, ?action=logout — none of
//    which exist in api/index.js. Unknown actions return HTTP 200 with
//    harmless metadata (not an error), so the try/catch fallback to direct
//    Supabase never triggered. Result: every logged-in user appeared logged
//    out, every protected route redirected real users to sign-in, and
//    logout never actually called supabase.auth.signOut(). Rewired all
//    three to use direct Supabase calls only — same fix originally applied
//    in Phase 1, re-applied here since this version had reverted to the
//    broken API-first approach.
// 2. /workforce/proposals and /workforce/engagements rendered <ProposalsList />
//    and <EngagementsDashboard /> with no props — both components require
//    professionalId / userId+userType to ever load data, so both pages
//    showed a permanent stuck loading spinner for every visitor. Added
//    ProposalsListRoute and EngagementsDashboardRoute wrapper components
//    that fetch the current user and pass the right props, and gated all
//    three /workforce/* routes with ProtectedRoute since they only make
//    sense for a logged-in user.

import { BrowserRouter, Routes, Route, useLocation, Navigate } from 'react-router-dom';
import PageAmbience from './components/PageAmbience';
import TurnstileBox from './components/TurnstileBox';
import { lazy, Suspense, useEffect, useState, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';

// ============================================
// SUPABASE CLIENT (Direct import for reliability)
// ============================================
import { supabase } from './lib/supabase';

// ============================================
// COMPONENT IMPORTS
// ============================================
import FraudSafetyBanner from './components/FraudSafetyBanner';
import CookieConsent from './components/CookieConsent';
import ScrollingBanner from './components/ScrollingBanner';
import SeasonalSanta from './components/SeasonalSanta';
import WorkforceConsentPrompt from './components/WorkforceConsentPrompt';
import { useCapability } from './hooks/useCapability';
import { GovernanceProvider } from './contexts/GovernanceContext';
import ErrorBoundary from './components/ErrorBoundary';
// PERF (2026-10-09): these four are not needed to paint the first screen,
// so they load as separate chunks after the page is visible instead of
// inflating the initial download for every visitor. Rendered inside a
// null-fallback Suspense below - behaviour is otherwise unchanged.
const VisitorEngagementPrompt = lazy(() => import('./components/VisitorEngagementPrompt'));
const TermsPopup = lazy(() => import('./components/TermsPopup'));
// NEW (2026-10-09): mobile-app install prompt + service worker registration
const InstallAppPrompt = lazy(() => import('./components/InstallAppPrompt'));
const BrainstormPartner = lazy(() => import('./components/BrainstormPartner'));
const ODUSBABAChat = lazy(() => import('./components/ODUSBABAChat'));
// NEW (2026-08-16): every screenshot from this entire session showed
// "ODUSBABA" as plain text — the live Navbar never once attempted to show
// an image logo. Logo.jsx existed as a separate, correctly-built component
// (with its own real bug, fixed alongside this) but was never actually
// wired in here.
import Logo from './components/Logo';

// ============================================
// SIMPLE SCROLL TO TOP
// ============================================
function ScrollToTop() {
    const { pathname } = useLocation();
    useEffect(() => {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }, [pathname]);
    return null;
}

// ============================================
// ANIMATED PAGE WRAPPER (Optimized for mobile - no flickering)
// ============================================
function AnimatedPage({ children }) {
    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="w-full"
        >
            {children}
        </motion.div>
    );
}

// ============================================
// NEWSLETTER SIGNUP (Fully Functional)
// ============================================
function NewsletterSignup() {
    const [email, setEmail] = useState('');
    const [name, setName] = useState('');
    const [status, setStatus] = useState(null);
    const [loading, setLoading] = useState(false);

    const newsletterCaptcha = useRef(null); // human check; does nothing until VITE_TURNSTILE_SITE_KEY is set

    const handleSubscribe = async (e) => {
        e.preventDefault();
        const trapValue = (e.target && e.target.elements && e.target.elements.company_website && e.target.elements.company_website.value) || '';
        if (!email) {
            setStatus({ type: 'error', message: 'Email is required' });
            return;
        }
        
        setLoading(true);
        setStatus(null);
        
        try {
            const captchaToken = await newsletterCaptcha.current?.getToken();
            newsletterCaptcha.current?.reset();
            const response = await fetch('/api/index?action=newsletter-subscribe', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, name, captchaToken: captchaToken || undefined, company_website: trapValue })
            });
            const data = await response.json();
            
            if (data.success) {
                setStatus({ type: 'success', message: data.message || 'Please check your email and click the confirmation link.' });
                setEmail('');
                setName('');
            } else {
                setStatus({ type: 'error', message: data.error || 'Subscription failed' });
            }
        } catch (error) {
            setStatus({ type: 'error', message: 'Network error. Please try again.' });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="bg-slate-900 border-y border-slate-800 py-8 mt-8">
            <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="text-center">
                    <h3 className="text-white font-semibold mb-2">Subscribe to Newsletter</h3>
                    <p className="text-slate-400 text-sm mb-4">Get latest jobs, courses, and career tips</p>
                    <form onSubmit={handleSubscribe} className="max-w-2xl mx-auto flex flex-col sm:flex-row gap-3">
                        <input type="text" name="company_website" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, opacity: 0 }} />
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Your name (optional)"
                            className="flex-1 min-w-0 px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-primary-500"
                        />
                        <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="Your email *"
                            required
                            className="flex-1 min-w-0 px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-primary-500"
                        />
                            <TurnstileBox ref={newsletterCaptcha} action="newsletter" className="flex justify-center" />
                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full sm:w-auto shrink-0 whitespace-nowrap px-6 py-2 bg-primary-600 text-white font-medium rounded-lg hover:bg-primary-700 disabled:opacity-50 transition"
                        >
                            {loading ? '...' : 'Subscribe'}
                        </button>
                    </form>
                    {status && (
                        <p className={`mt-3 text-sm ${status.type === 'success' ? 'text-emerald-400' : 'text-red-400'}`}>
                            {status.message}
                        </p>
                    )}
                </div>
            </div>
        </div>
    );
}

// ============================================
// AI CHAT (Legacy - kept for backward compatibility)
// ============================================
function AIChat() {
    return <Suspense fallback={null}><ODUSBABAChat /></Suspense>;
}

// ============================================
// TESTER VISIBILITY (NEW — 2026-08-07)
// TesterVisibilitySettings.jsx already saves these settings correctly to
// system_config, but nothing anywhere read them — the tester login/register
// links didn't exist in Navbar/Footer at all, shown or hidden. This hook
// fetches the config (system_config already has a public read policy, so
// this works for logged-out visitors too) and both components below now
// conditionally render real links based on it.
// ============================================
function useTesterVisibility() {
    const [settings, setSettings] = useState(null);

    useEffect(() => {
        async function load() {
            try {
                const { data } = await supabase
                    .from('system_config')
                    .select('config_value')
                    .eq('config_key', 'tester_visibility')
                    .maybeSingle();
                if (data?.config_value) setSettings(data.config_value);
            } catch (err) {
                console.warn('Failed to load tester visibility settings:', err);
            }
        }
        load();
    }, []);

    return settings;
}

// ============================================
// COMPLETE NAVBAR (All Links Functional)
// ============================================
function Navbar() {
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [isAdmin, setIsAdmin] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [adminDropdownOpen, setAdminDropdownOpen] = useState(false);
    const [accountDropdownOpen, setAccountDropdownOpen] = useState(false);
    const [userName, setUserName] = useState('');
    const testerVisibility = useTesterVisibility();
    // NEW (2026-09-23): used to hide the redundant "Dashboard" link
    // below while already on an admin page - the left AdminLayout
    // sidebar already covers all admin navigation there, so this
    // top-dropdown link was genuine, confirmed duplication.
    const { pathname } = useLocation();
    const isOnAdminPage = pathname.startsWith('/admin');
    
    const adminDropdownRef = useRef(null);
    const accountDropdownRef = useRef(null);
    const navRef = useRef(null);

    // NEW (2026-09-20): confirmed the earlier hardcoded pt-16 offset
    // was genuinely too small - ScrollingBanner (the element right
    // after the fixed navbar) was still partially hidden behind it,
    // while FraudSafetyBanner (further down) wasn't. Rather than keep
    // guessing at a pixel value, this measures the navbar's real,
    // actual height (which can genuinely vary - this navbar has many
    // links that could wrap on smaller screens) and writes it to a
    // CSS variable the page-offset wrapper reads directly, so it's
    // always correct regardless of screen size or content changes.
    useEffect(() => {
        if (!navRef.current) return;
        const updateHeight = () => {
            document.documentElement.style.setProperty('--navbar-height', `${navRef.current.offsetHeight}px`);
        };
        updateHeight();
        const observer = new ResizeObserver(updateHeight);
        observer.observe(navRef.current);
        return () => observer.disconnect();
    }, []);
    
    const checkAuth = useCallback(async () => {
        try {
            const { data: { user } } = await supabase.auth.getUser();
            setIsLoggedIn(!!user);
            
            if (user) {
                const { data: profile } = await supabase
                    .from('profiles')
                    .select('full_name, user_type')
                    .eq('id', user.id)
                    .single();
                setUserName(profile?.full_name || user.email?.split('@')[0] || 'User');
                const isAdminUser = profile?.user_type === 'admin' || profile?.user_type === 'super_admin';
                setIsAdmin(isAdminUser);
            } else {
                setIsAdmin(false);
            }
        } catch (error) {
            console.error('Auth check error:', error);
            setIsLoggedIn(false);
            setIsAdmin(false);
        }
    }, []);

    useEffect(() => {
        checkAuth();
        
        const { data: { subscription } } = supabase.auth.onAuthStateChange(() => {
            checkAuth();
        });
        
        return () => subscription?.unsubscribe();
    }, [checkAuth]);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (adminDropdownRef.current && !adminDropdownRef.current.contains(event.target)) {
                setAdminDropdownOpen(false);
            }
            if (accountDropdownRef.current && !accountDropdownRef.current.contains(event.target)) {
                setAccountDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleLogout = async () => {
        try {
            // NEW (2026-09-24): logged before signOut() specifically -
            // the real session/token is still genuinely valid right
            // here, but wouldn't be immediately after signing out.
            // Fire-and-forget, never awaited.
            const { data: { session } } = await supabase.auth.getSession();
            if (session?.user) {
                fetch('/api/index?action=log-user-activity', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                    body: JSON.stringify({ userId: session.user.id, userEmail: session.user.email, actionType: 'logout' })
                }).catch(() => {});
            }
            await supabase.auth.signOut();
        } catch (error) {
            console.error('Logout error:', error);
        } finally {
            window.location.href = '/';
        }
    };

    const navLinks = [
        { name: 'Home', path: '/' },
        { name: 'Jobs', path: '/jobs' },
        { name: 'Assessments', path: '/assessments' },
        { name: 'Courses', path: '/courses' },
        { name: 'Workforce', path: '/workforce' },
        { name: 'Hire VA', path: '/hire-va' },
        { name: 'Books', path: '/books' },
        { name: 'Blog', path: '/blog' },
        { name: 'HR Tools', path: '/hr-tools' },
        { name: 'Contact', path: '/contact' },
    ];

    return (
        <nav ref={navRef} className="bg-slate-900 border-b border-slate-800 fixed top-0 left-0 right-0 z-50">
            {/* FIXED (2026-09-18): confirmed via direct inspection that
                App.jsx never imports the separate Navbar.jsx file at
                all - this local, inline function is the ONLY navbar
                ever actually rendered on the live site, meaning every
                earlier fix to Navbar.jsx was genuinely irrelevant.
                position: sticky only sticks within its own parent's
                scroll bounds and breaks if that ancestor has any
                restricted height - position: fixed doesn't have this
                weakness at all. */}
            <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex justify-between items-center py-1">
                    {/* UPDATE (2026-10-09): wordmark moved UNDER the logo as a
                        small, widely-spaced caption, centred on the logo so the
                        pair reads as one lockup. Navbar height is measured
                        dynamically (ResizeObserver) so the page offset adjusts
                        by itself. */}
                    {/* EXPERIMENT (2026-10-09): wordmark now OVERLAYS the empty
                        lower edge of the logo instead of sitting under it. The
                        SVG text uses textLength=100 in a 100-wide viewBox, so
                        the word always stretches to exactly the logo's width
                        at any size. Dark outline (paint-order stroke) keeps it
                        readable over the artwork. To go back to the stacked
                        version, restore the previous <a> block. */}
                    <div className="flex flex-col items-center shrink-0 mr-6">
                        <Logo size="2xl" showText={false} />
                        {/* Platform name under the logo: a tiny "by" then ODUSBABA, in white,
                            centred so the pair reads as one lockup. */}
                        <a href="/" className="-mt-0.5 flex items-baseline justify-center gap-1.5 text-white hover:text-primary-400 transition leading-none" aria-label="ODUSBABA home">
                            <span className="text-[9px] font-normal normal-case tracking-normal opacity-80">by</span>
                            <span className="text-[11px] sm:text-xs font-extrabold tracking-[0.3em]">ODUSBABA</span>
                        </a>
                    </div>

                    <div className="hidden md:flex items-center gap-5">
                        {navLinks.map(link => (
                            <a key={link.path} href={link.path} className="text-slate-300 hover:text-white transition text-sm lg:text-[15px] font-medium whitespace-nowrap">
                                {link.name}
                            </a>
                        ))}
                        
                        {isAdmin && (
                            <div className="relative" ref={adminDropdownRef}>
                                <button 
                                    onClick={() => setAdminDropdownOpen(!adminDropdownOpen)}
                                    className="text-amber-400 hover:text-amber-300 text-sm flex items-center gap-1"
                                >
                                    Admin 
                                    <svg className={`w-3 h-3 transition-transform ${adminDropdownOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                    </svg>
                                </button>
                                {adminDropdownOpen && (
                                    <div className="absolute right-0 mt-2 bg-slate-800 rounded-lg shadow-lg py-2 w-56 z-50 border border-slate-700">
                                        <a href="/admin/dashboard" className="block px-4 py-2 text-slate-300 hover:bg-slate-700 text-sm">Dashboard</a>
                                        <a href="/admin/users" className="block px-4 py-2 text-slate-300 hover:bg-slate-700 text-sm">Users</a>
                                        <a href="/admin/jobs" className="block px-4 py-2 text-slate-300 hover:bg-slate-700 text-sm">Jobs</a>
                                        <a href="/admin/courses" className="block px-4 py-2 text-slate-300 hover:bg-slate-700 text-sm">Courses</a>
                                        <a href="/admin/assessments" className="block px-4 py-2 text-slate-300 hover:bg-slate-700 text-sm">Assessments</a>
                                        <a href="/admin/ai-course-builder" className="block px-4 py-2 text-slate-300 hover:bg-slate-700 text-sm">AI Course Builder</a>
                                        <a href="/admin/virtual-assistants" className="block px-4 py-2 text-slate-300 hover:bg-slate-700 text-sm">Virtual Assistants</a>
                                        <a href="/admin/hr-tool-builder" className="block px-4 py-2 text-slate-300 hover:bg-slate-700 text-sm">HR Tool Builder</a>
                                        <a href="/admin/health" className="block px-4 py-2 text-slate-300 hover:bg-slate-700 text-sm">System Health</a>
                                    </div>
                                )}
                            </div>
                        )}
                        
                        {isLoggedIn ? (
                            <div className="relative" ref={accountDropdownRef}>
                                <button 
                                    onClick={() => setAccountDropdownOpen(!accountDropdownOpen)}
                                    className="text-primary-400 hover:text-primary-300 text-sm flex items-center gap-1"
                                >
                                    👤 {userName}
                                    <svg className={`w-3 h-3 transition-transform ${accountDropdownOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                    </svg>
                                </button>
                                {accountDropdownOpen && (
                                    <div className="absolute right-0 mt-2 bg-slate-800 rounded-lg shadow-lg py-2 w-48 z-50 border border-slate-700">
                                        {!isOnAdminPage && <a href="/dashboard" className="block px-4 py-2 text-slate-300 hover:bg-slate-700 text-sm">Dashboard</a>}
                                        <a href="/support-tickets" className="block px-4 py-2 text-slate-300 hover:bg-slate-700 text-sm">Support Tickets</a>
                                        <a href="/profile" className="block px-4 py-2 text-slate-300 hover:bg-slate-700 text-sm">Profile</a>
                                        <a href="/applications" className="block px-4 py-2 text-slate-300 hover:bg-slate-700 text-sm">Applications</a>
                                        <a href="/career-coach" className="block px-4 py-2 text-slate-300 hover:bg-slate-700 text-sm">Career Coach</a>
                                        <a href="/saved-jobs" className="block px-4 py-2 text-slate-300 hover:bg-slate-700 text-sm">Saved Jobs</a>
                                        <a href="/learning" className="block px-4 py-2 text-slate-300 hover:bg-slate-700 text-sm">My Learning</a>
                                        <hr className="border-slate-700 my-1" />
                                        <button onClick={handleLogout} className="w-full text-left px-4 py-2 text-red-400 hover:bg-slate-700 text-sm">Logout</button>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div className="flex items-center gap-3">
                                {testerVisibility?.show_login_button && (
                                    <a href="/tester-login" className="text-slate-400 hover:text-white text-sm">Tester Login</a>
                                )}
                                {testerVisibility?.show_register_button && (
                                    <a href="/sign-up" className="text-amber-400 hover:text-amber-300 text-sm font-medium">Become a Tester</a>
                                )}
                                <a href="/sign-in" className="text-slate-300 hover:text-white text-sm">Sign In</a>
                                <a href="/sign-up" className="bg-primary-600 px-4 py-1.5 rounded-lg text-white hover:bg-primary-700 text-sm">Sign Up</a>
                            </div>
                        )}
                    </div>

                    <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="md:hidden text-white">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={mobileMenuOpen ? "M6 18L18 6M6 6l12 12" : "M4 6h16M4 12h16M4 18h16"} />
                        </svg>
                    </button>
                </div>

                {mobileMenuOpen && (
                    <div className="md:hidden py-3 border-t border-slate-800 max-h-80 overflow-y-auto">
                        {navLinks.map(link => (
                            <a key={link.path} href={link.path} className="block py-2 text-slate-300 hover:text-white" onClick={() => setMobileMenuOpen(false)}>
                                {link.name}
                            </a>
                        ))}
                        {isAdmin && (
                            <>
                                <div className="text-amber-400 font-semibold pt-2 pb-1">Admin</div>
                                <a href="/admin/dashboard" className="block py-2 text-slate-300 hover:text-white">Dashboard</a>
                                <a href="/admin/users" className="block py-2 text-slate-300 hover:text-white">Users</a>
                                <a href="/admin/courses" className="block py-2 text-slate-300 hover:text-white">Courses</a>
                                <a href="/admin/assessments" className="block py-2 text-slate-300 hover:text-white">Assessments</a>
                            </>
                        )}
                        {isLoggedIn ? (
                            <>
                                <div className="text-primary-400 font-semibold pt-2 pb-1">Account</div>
                                {!isOnAdminPage && <a href="/dashboard" className="block py-2 text-slate-300 hover:text-white">Dashboard</a>}
                                <a href="/support-tickets" className="block py-2 text-slate-300 hover:text-white">Support Tickets</a>
                                <a href="/profile" className="block py-2 text-slate-300 hover:text-white">Profile</a>
                                <a href="/applications" className="block py-2 text-slate-300 hover:text-white">Applications</a>
                                <a href="/career-coach" className="block py-2 text-slate-300 hover:text-white">Career Coach</a>
                                <button onClick={handleLogout} className="block w-full text-left py-2 text-red-400">Logout</button>
                            </>
                        ) : (
                            <div className="pt-2">
                                {testerVisibility?.show_login_button && (
                                    <a href="/tester-login" className="block py-2 text-slate-400 hover:text-white">Tester Login</a>
                                )}
                                {testerVisibility?.show_register_button && (
                                    <a href="/sign-up" className="block py-2 text-amber-400 hover:text-amber-300 font-medium">Become a Tester</a>
                                )}
                                <a href="/sign-in" className="block py-2 text-slate-300 hover:text-white">Sign In</a>
                                <a href="/sign-up" className="block py-2 text-primary-400 hover:text-primary-300">Sign Up</a>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </nav>
    );
}

// ============================================
// FOOTER (All Links Functional)
// ============================================
function Footer() {
    const testerVisibility = useTesterVisibility();

    return (
        <footer className="bg-slate-900 border-t border-slate-800 py-8 mt-8">
            <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-6">
                    <div>
                        <h4 className="text-white font-semibold mb-3">ODUSBABA</h4>
                        <p className="text-slate-400 text-sm">AI-Powered Career Platform</p>
                        <p className="text-slate-500 text-xs mt-2">© {new Date().getFullYear()} All rights reserved</p>
                    </div>
                    <div>
                        <h4 className="text-white font-semibold mb-3">Quick Links</h4>
                        <ul className="space-y-1">
                            <li><a href="/jobs" className="text-slate-400 text-sm hover:text-white transition">Browse Jobs</a></li>
                            <li><a href="/courses" className="text-slate-400 text-sm hover:text-white transition">Take Courses</a></li>
                            <li><a href="/assessments" className="text-slate-400 text-sm hover:text-white transition">Take Assessments</a></li>
                            <li><a href="/hire-va" className="text-slate-400 text-sm hover:text-white transition">Hire Virtual Assistant</a></li>
                            {testerVisibility?.show_footer_link && (
                                <li><a href="/tester-login" className="text-amber-400 text-sm hover:text-amber-300 transition">Tester Portal</a></li>
                            )}
                        </ul>
                    </div>
                    <div>
                        <h4 className="text-white font-semibold mb-3">Resources</h4>
                        <ul className="space-y-1">
                            <li><a href="/blog" className="text-slate-400 text-sm hover:text-white transition">Career Blog</a></li>
                            <li><a href="/faq" className="text-slate-400 text-sm hover:text-white transition">FAQ</a></li>
                            <li><a href="/visa-pathways" className="text-slate-400 text-sm hover:text-white transition">Visa Pathways</a></li>
                            <li><a href="/care-relocation" className="text-slate-400 text-sm hover:text-white transition">Care Relocation</a></li>
                            <li><a href="/career-coach" className="text-slate-400 text-sm hover:text-white transition">Career Coach</a></li>
                            <li><a href="/career-coach-notice" className="text-slate-400 text-sm hover:text-white transition">Career Coach Privacy &amp; Terms</a></li>
                            <li><a href="/pricing" className="text-slate-400 text-sm hover:text-white transition">Pricing Plans</a></li>
                            <li><a href="/pricing-explained" className="text-slate-400 text-sm hover:text-white transition">Pricing & Credits Explained</a></li>
                            {/* NEW (2026-08-16): the real, live footer had
                                no affiliate link anywhere at all — the
                                separate, unused Footer.jsx component had
                                one, but App.jsx uses its own inline Footer
                                instead, which never had it. */}
                            <li><a href="/affiliate" className="text-slate-400 text-sm hover:text-white transition">Affiliate Program</a></li>
                            <li><a href="/about" className="text-slate-400 text-sm hover:text-white transition">About Us</a></li>
                            <li><a href="/contact" className="text-slate-400 text-sm hover:text-white transition">Contact Support</a></li>
                        </ul>
                    </div>
                    <div>
                        <h4 className="text-white font-semibold mb-3">Legal</h4>
                        <ul className="space-y-1">
                            <li><a href="/legal/terms" className="text-slate-400 text-sm hover:text-white transition">Terms of Service</a></li>
                            <li><a href="/legal/privacy" className="text-slate-400 text-sm hover:text-white transition">Privacy Policy</a></li>
                            <li><a href="/legal/cookies" className="text-slate-400 text-sm hover:text-white transition">Cookie Policy</a></li>
                            <li><a href="/report-fraud" className="text-slate-400 text-sm hover:text-white transition">Report Fraud</a></li>
                            <li><a href="/safety-tips" className="text-slate-400 text-sm hover:text-white transition">Safety Tips</a></li>
                        </ul>
                    </div>
                </div>
                <div className="text-center pt-4 border-t border-slate-800">
                    <p className="text-slate-500 text-sm">Questions? Contact us at <a href="mailto:support@bluskyeconsult.com" className="text-primary-400 hover:underline">support@bluskyeconsult.com</a></p>
                </div>
            </div>
        </footer>
    );
}

// ============================================
// LOADING COMPONENT
// ============================================
const PageLoader = () => (
    <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500 mx-auto mb-4"></div>
            <p className="text-slate-400 animate-pulse">Loading...</p>
        </div>
    </div>
);

// ============================================
// PROTECTED ROUTE WRAPPER
// ============================================
function ProtectedRoute({ children, requireAdmin = false }) {
    const [authState, setAuthState] = useState({ loading: true, isAuthenticated: false, isAdmin: false });
    
    useEffect(() => {
        const checkAuth = async () => {
            try {
                const { data: { user } } = await supabase.auth.getUser();
                
                if (!user) {
                    setAuthState({ loading: false, isAuthenticated: false, isAdmin: false });
                    return;
                }
                
                let isAdmin = false;
                if (requireAdmin) {
                    const { data: profile } = await supabase
                        .from('profiles')
                        .select('user_type')
                        .eq('id', user.id)
                        .single();
                    isAdmin = profile?.user_type === 'admin' || profile?.user_type === 'super_admin';
                }
                
                setAuthState({ loading: false, isAuthenticated: true, isAdmin });
            } catch (error) {
                console.error('Protected route auth error:', error);
                setAuthState({ loading: false, isAuthenticated: false, isAdmin: false });
            }
        };
        checkAuth();
    }, [requireAdmin]);
    
    if (authState.loading) return <PageLoader />;
    if (!authState.isAuthenticated) return <Navigate to={`/sign-in?redirect=${window.location.pathname}`} replace />;
    if (requireAdmin && !authState.isAdmin) return <Navigate to="/dashboard" replace />;
    
    return children;
}

// ============================================
// LAZY LOADED PAGES (All from 1st code)
// ============================================
const HomePage = lazy(() => import('./pages/HomePage'));
const MyDocumentsPage = lazy(() => import('./pages/MyDocumentsPage'));
const JobsPage = lazy(() => import('./pages/JobsPage'));
const VerifiedEmployersPage = lazy(() => import('./pages/VerifiedEmployersPage'));
// NEW (2026-08-28): this admin page never existed at all until now - the
// real backend actions (admin-add-employer-source,
// admin-bulk-import-employer-sources, etc.) were built and working, but
// there was no frontend to actually use them.
const EmployerSourcesManager = lazy(() => import('./pages/admin/EmployerSourcesManager'));
const AdminBannerMessages = lazy(() => import('./pages/admin/AdminBannerMessages'));
const AdminDashboardAnnouncements = lazy(() => import('./pages/admin/AdminDashboardAnnouncements'));
const JobDetailPage = lazy(() => import('./pages/JobDetailPage'));
const WorkforceMarketplace = lazy(() => import('./pages/WorkforceMarketplace'));
const CoursesPage = lazy(() => import('./pages/CoursesPage'));
const BooksPage = lazy(() => import('./pages/BooksPage'));
const BookDetailPage = lazy(() => import('./pages/BookDetailPage'));
const NewsletterPage = lazy(() => import('./pages/NewsletterPage'));
const HireVirtualAssistant = lazy(() => import('./pages/HireVirtualAssistant'));
const AboutPage = lazy(() => import('./pages/AboutPage'));
const ContactPage = lazy(() => import('./pages/ContactPage'));
const SupportTicketsPage = lazy(() => import('./pages/SupportTicketsPage'));
const PricingPage = lazy(() => import('./pages/PricingPage'));
const PricingExplained = lazy(() => import('./pages/PricingExplained'));
const SignInPage = lazy(() => import('./pages/SignInPage'));
// NEW (2026-09-09): the genuinely missing page Supabase's own email
// template links to - confirmed the real, live confirmation link uses
// this exact path and was 404ing every single time.
const ConfirmPage = lazy(() => import('./pages/ConfirmPage'));
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage'));
const VerifyCertificatePage = lazy(() => import('./pages/VerifyCertificatePage'));
const SignUpPage = lazy(() => import('./pages/SignUpPage'));
const ProductsPage = lazy(() => import('./pages/ProductsPage'));
const FAQPage = lazy(() => import('./pages/FAQPage'));
const VisaPathwaysPage = lazy(() => import('./pages/VisaPathwaysPage'));
const CareRelocationPage = lazy(() => import('./pages/CareRelocationPage'));
const CareerCoachPage = lazy(() => import('./pages/CareerCoachPage'));
import { ComplianceBanner } from './components/ComplianceGate';
const AppraisalsPage = lazy(() => import('./pages/AppraisalsPage'));
const AppraisalOrgPage = lazy(() => import('./pages/AppraisalOrgPage'));
const AppraisalProgressPage = lazy(() => import('./pages/AppraisalProgressPage'));
const AppraisalReportsPage = lazy(() => import('./pages/AppraisalReportsPage'));
const AppraisalDetailPage = lazy(() => import('./pages/AppraisalDetailPage'));
const CountryRulesPage = lazy(() => import('./pages/CountryRulesPage'));
const AdminComplianceRules = lazy(() => import('./pages/admin/AdminComplianceRules'));
const AdminGeoPricing = lazy(() => import('./pages/admin/AdminGeoPricing'));
const AdminEmployerRegisters = lazy(() => import('./pages/admin/AdminEmployerRegisters'));
const AdminDataFreshness = lazy(() => import('./pages/admin/AdminDataFreshness'));
const AdminLmiaExplorer = lazy(() => import('./pages/admin/AdminLmiaExplorer'));
const AdminFindWebsites = lazy(() => import('./pages/admin/AdminFindWebsites'));
const CareerCoachNoticePage = lazy(() => import('./pages/CareerCoachNoticePage'));
const BlogPage = lazy(() => import('./pages/BlogPage'));
const AssessmentsPage = lazy(() => import('./pages/AssessmentsPage'));
const TakeAssessment = lazy(() => import('./pages/TakeAssessment'));
const AssessmentResults = lazy(() => import('./pages/AssessmentResults'));
const ArticlesPage = lazy(() => import('./pages/ArticlesPage'));
const ArticleDetail = lazy(() => import('./pages/ArticleDetail'));
const UserDashboard = lazy(() => import('./pages/UserDashboard'));
const UserProfile = lazy(() => import('./pages/UserProfile'));
// NEW (2026-09-13): NotificationBell.jsx's "View all" link pointed to
// this route, which never existed anywhere in the app.
const NotificationsPage = lazy(() => import('./pages/NotificationsPage'));
const UserApplications = lazy(() => import('./pages/UserApplications'));
const UserSkills = lazy(() => import('./pages/UserSkills'));
const UserMessages = lazy(() => import('./pages/UserMessages'));
const UserSettings = lazy(() => import('./pages/UserSettings'));
const EditProfilePage = lazy(() => import('./pages/EditProfilePage'));
const SavedJobsPage = lazy(() => import('./pages/SavedJobsPage'));
const JobAlertsPage = lazy(() => import('./pages/JobAlertsPage'));
const AffiliateDashboard = lazy(() => import('./pages/AffiliateDashboard'));
const LearnerDashboard = lazy(() => import('./pages/LearnerDashboard'));
const CourseDetail = lazy(() => import('./pages/CourseDetail'));
const MyLearning = lazy(() => import('./pages/MyLearning'));
const CourseDetailsPage = lazy(() => import('./pages/CourseDetailsPage'));
const CertificatePage = lazy(() => import('./pages/CertificatePage'));
const CompanyProfile = lazy(() => import('./pages/CompanyProfile'));
const WorkforceDashboard = lazy(() => import('./pages/WorkforceDashboard'));
const PostJob = lazy(() => import('./pages/employer/PostJob'));
const EditJob = lazy(() => import('./pages/employer/EditJob'));
const ManageJobs = lazy(() => import('./pages/employer/ManageJobs'));
const TesterLoginPage = lazy(() => import('./pages/tester/TesterLoginPage'));
const TesterRegisterPage = lazy(() => import('./pages/tester/TesterRegisterPage'));
const TesterDashboard = lazy(() => import('./pages/tester/TesterDashboard'));
const HRToolsPage = lazy(() => import('./pages/HRToolsPage'));
const HolidayNoticeCalculator = lazy(() => import('./pages/HolidayNoticeCalculator'));
const AdminLogin = lazy(() => import('./pages/AdminLogin'));
import AdminLayout from './components/admin/AdminLayout';
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const AdminUsers = lazy(() => import('./pages/admin/AdminUsers'));
const AdminJobs = lazy(() => import('./pages/admin/AdminJobs'));
const AdminFraudReports = lazy(() => import('./pages/admin/AdminFraudReports'));
const AdminArticles = lazy(() => import('./pages/admin/AdminArticles'));
const ArticleEditor = lazy(() => import('./pages/admin/ArticleEditor'));
const TestingModeSettings = lazy(() => import('./pages/admin/TestingModeSettings'));
const TesterVisibilitySettings = lazy(() => import('./pages/admin/TesterVisibilitySettings'));
// FIXED (2026-08-27): confirmed real bug - TwoFactorSettings.jsx exists,
// with a fully complete, working backend (setup-2fa/confirm-2fa-setup/
// disable-2fa, all verified correct), but had no route anywhere in this
// file at all. A fully-built security feature was completely unreachable
// by any real user.
const TwoFactorSettings = lazy(() => import('./pages/TwoFactorSettings'));
const EmailTest = lazy(() => import('./pages/admin/EmailTest'));
const ExternalJobs = lazy(() => import('./pages/admin/ExternalJobs'));
const ExternalJobsManager = lazy(() => import('./pages/admin/ExternalJobsManager'));
const PendingJobsV2 = lazy(() => import('./pages/admin/PendingJobsV2'));
const KnowledgeSourceManager = lazy(() => import('./pages/admin/KnowledgeSourceManager'));
const ManageBooks = lazy(() => import('./pages/admin/ManageBooks'));
const NewsletterAdmin = lazy(() => import('./pages/admin/NewsletterAdmin'));
const AdminNewsletterSubscribers = lazy(() => import('./pages/admin/AdminNewsletterSubscribers'));
const AssessmentManager = lazy(() => import('./pages/admin/AssessmentManager'));
const AssessmentEditor = lazy(() => import('./pages/admin/AssessmentEditor'));
const VirtualAssistantManager = lazy(() => import('./pages/admin/VirtualAssistantManager'));
const CustomHRToolManager = lazy(() => import('./pages/admin/CustomHRToolManager'));
const OpenAIUsageMonitor = lazy(() => import('./pages/admin/OpenAIUsageMonitor'));
const VideoCreator = lazy(() => import('./pages/admin/VideoCreator'));
const RenewalsMonitor = lazy(() => import('./pages/admin/RenewalsMonitor'));
const InviteCampaigns = lazy(() => import('./pages/admin/InviteCampaigns'));
const MemberEngagement = lazy(() => import('./pages/admin/MemberEngagement'));
const MediaLibrary = lazy(() => import('./pages/admin/MediaLibrary'));
const AmbienceStudio = lazy(() => import('./pages/admin/AmbienceStudio'));
const PersonalMediaStudio = lazy(() => import('./pages/admin/PersonalMediaStudio'));
const AdminSupportTickets = lazy(() => import('./pages/admin/AdminSupportTickets'));
const AdminInbox = lazy(() => import('./pages/admin/AdminInbox'));
const AICourseBuilder = lazy(() => import('./pages/admin/AICourseBuilder'));
const AdminSkills = lazy(() => import('./pages/admin/AdminSkills'));
const AdminTesterFeedback = lazy(() => import('./pages/admin/AdminTesterFeedback'));
const AdminTesterInvites = lazy(() => import('./pages/admin/AdminTesterInvites'));
const AdminDiagnostics = lazy(() => import('./pages/admin/AdminDiagnostics'));
const AdminWorkforce = lazy(() => import('./pages/admin/AdminWorkforce'));
const AffiliateManagement = lazy(() => import('./pages/admin/AffiliateManagement'));
const UsageMeter = lazy(() => import('./pages/admin/UsageMeter'));
const AdminAudit = lazy(() => import('./pages/admin/AdminAudit'));
const AdminAccessLog = lazy(() => import('./pages/admin/AdminAccessLog'));
const InsightEngine = lazy(() => import('./pages/admin/InsightEngine'));
const EmployerVerification = lazy(() => import('./pages/EmployerVerification'));
const AdminEmployerVerification = lazy(() => import('./pages/admin/AdminEmployerVerification'));
const AdminEmployerJobs = lazy(() => import('./pages/admin/AdminEmployerJobs'));
const AdminOpportunityGaps = lazy(() => import('./pages/admin/AdminOpportunityGaps'));
const AdminPipeline = lazy(() => import('./pages/admin/AdminPipeline'));
const AdminFinance = lazy(() => import('./pages/admin/AdminFinance'));
const AdminRefundRequests = lazy(() => import('./pages/admin/AdminRefundRequests'));
const RequestRefundPage = lazy(() => import('./pages/RequestRefundPage'));
const SystemHealthDashboard = lazy(() => import('./pages/admin/SystemHealthDashboard'));
const ReadinessCheck = lazy(() => import('./pages/admin/ReadinessCheck'));
const SecurityDashboard = lazy(() => import('./pages/admin/SecurityDashboard'));
const AnalyticsDashboard = lazy(() => import('./pages/admin/AnalyticsDashboard'));
const AdminCourses = lazy(() => import('./pages/admin/AdminCourses'));
const CourseEditor = lazy(() => import('./pages/admin/CourseEditor'));
const WorkforceOnboarding = lazy(() => import('./components/workforce/WorkforceOnboarding'));
const ProposalsList = lazy(() => import('./components/workforce/ProposalsList'));
const EngagementsDashboard = lazy(() => import('./components/workforce/EngagementsDashboard'));
const TermsPage = lazy(() => import('./pages/legal/TermsPage'));
import CareerCoachPolicyInsert from './components/CareerCoachPolicyInsert';
import SupportAccessPolicyInsert from './components/SupportAccessPolicyInsert';
// Career Coach policy section shown under the main Terms / Privacy pages (own dark panel so it reads on any page theme)
const CareerCoachPolicyPanel = ({ kind }) => (
    <div className="max-w-4xl mx-auto px-4 pb-12">
        <div className="bg-slate-900 border border-slate-700 rounded-xl p-6">
            <CareerCoachPolicyInsert kind={kind} />
            {kind === 'privacy' && <SupportAccessPolicyInsert />}
        </div>
    </div>
);
const PrivacyPage = lazy(() => import('./pages/legal/PrivacyPage'));
const CookiesPage = lazy(() => import('./pages/legal/CookiesPage'));
const DisclaimerPage = lazy(() => import('./pages/legal/DisclaimerPage'));
const AcceptableUsePage = lazy(() => import('./pages/legal/AcceptableUsePage'));
const FraudPreventionPage = lazy(() => import('./pages/legal/FraudPreventionPage'));
const SafetyTipsPage = lazy(() => import('./pages/legal/SafetyTipsPage'));
const ReportFraudPage = lazy(() => import('./pages/ReportFraudPage'));

// ============================================
// WORKFORCE ROUTE WRAPPERS (NEW — 2026-08-07)
// ProposalsList and EngagementsDashboard both require props to ever load
// data (professionalId / userId+userType). These wrappers fetch the current
// user and supply them, since the routes themselves can't pass props.
// ============================================
function ProposalsListRoute() {
    const [professionalId, setProfessionalId] = useState(null);
    const [checked, setChecked] = useState(false);

    useEffect(() => {
        supabase.auth.getUser().then(({ data: { user } }) => {
            setProfessionalId(user?.id || null);
            setChecked(true);
        });
    }, []);

    if (!checked) return <PageLoader />;
    return <ProposalsList professionalId={professionalId} />;
}

function EngagementsDashboardRoute() {
    const [userInfo, setUserInfo] = useState(null);

    useEffect(() => {
        async function load() {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) {
                setUserInfo({ userId: null, userType: null });
                return;
            }
            const { data: profile } = await supabase
                .from('profiles')
                .select('user_type')
                .eq('id', user.id)
                .single();
            const userType = (profile?.user_type === 'employer' || profile?.user_type === 'business_owner')
                ? 'employer'
                : 'professional';
            setUserInfo({ userId: user.id, userType });
        }
        load();
    }, []);

    if (!userInfo) return <PageLoader />;
    return <EngagementsDashboard userId={userInfo.userId} userType={userInfo.userType} />;
}

// 404 Page
const NotFoundPage = () => (
    <div className="min-h-[60vh] flex items-center justify-center px-4">
        <div className="text-center">
            <h1 className="text-6xl font-bold text-white mb-4">404</h1>
            <p className="text-xl text-slate-400 mb-4">Page Not Found</p>
            <p className="text-slate-500 mb-8">The page you're looking for doesn't exist or has been moved.</p>
            <a href="/" className="inline-block px-6 py-3 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors">
                Go Home
            </a>
        </div>
    </div>
);

// ============================================
// ANALYTICS TRACKING (NEW — 2026-08-07)
// Fires ?action=track-page-view on every route change. sessionId lives in
// sessionStorage, scoped to one browser tab/visit — the standard definition
// of a "session." Fails silently; tracking must never affect the app.
// ============================================
function useAnalyticsTracking() {
    const location = useLocation();

    useEffect(() => {
        let sessionId = sessionStorage.getItem('odusbaba_session_id');
        if (!sessionId) {
            sessionId = `${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
            sessionStorage.setItem('odusbaba_session_id', sessionId);
        }

        // PERF (2026-10-09): analytics is not urgent - deferred ~1.5s so it
        // never competes with the page's own first requests. Not cancelled
        // on navigation, so the page view still records.
        const pagePath = location.pathname;
        setTimeout(async () => {
            try {
                const { data: { user } } = await supabase.auth.getUser();
                await fetch('/api/index?action=track-page-view', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        sessionId,
                        pageUrl: pagePath,
                        userId: user?.id || null
                    })
                });
            } catch (err) {
                console.warn('Analytics tracking failed:', err);
            }
        }, 1500);
    }, [location.pathname]);
}

// ============================================
// ACCOUNT HOLD CHECK  (NEW 2026-11-13)
// ============================================
// When the security system has put the signed-in member's account on hold (profiles.account_hold, set by database file 67),
// the whole site is replaced by one "Account on hold" page until an admin releases it. Checked on every page change; if the flag
// cannot be read (not signed in, setting missing, network) the site works as normal. The server enforces the hold separately.
function useAccountHold(pathname) {
    const [held, setHeld] = useState(false);
    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const { data: { session } } = await supabase.auth.getSession();
                if (!session?.user) { if (!cancelled) setHeld(false); return; }
                const { data } = await supabase.from('profiles').select('account_hold').eq('id', session.user.id).maybeSingle();
                if (!cancelled) setHeld(!!(data && data.account_hold));
            } catch { if (!cancelled) setHeld(false); }
        })();
        return () => { cancelled = true; };
    }, [pathname]);
    useEffect(() => {
        const { data: sub } = supabase.auth.onAuthStateChange((event) => { if (event === 'SIGNED_OUT') setHeld(false); });
        return () => { try { sub?.subscription?.unsubscribe(); } catch { /* ignore */ } };
    }, []);
    return held;
}
const HOLD_OPEN_PATHS = /^\/(sign-in|sign-up|contact|legal\/|safety-tips|report-fraud|confirm|reset-password)/;
const AccountOnHoldPage = lazy(() => import('./pages/AccountOnHoldPage'));

// ============================================
// MAIN APP CONTENT
// ============================================
function AppContent() {
    const location = useLocation();
    useAnalyticsTracking();
    const accountHeld = useAccountHold(location.pathname);
    const showHoldPage = accountHeld && !HOLD_OPEN_PATHS.test(location.pathname);
    // NEW (2026-08-16): BrainstormPartner is an internal team tool (its own
    // header calls it out as such), not something to expose to every
    // visitor — gated here rather than inside the component itself.
    // IMPORTANT: useCapability()'s return object defines `isAdmin` twice —
    // once as a boolean (tier helpers) and again later as `() => isAdmin`
    // (backward-compat convenience method). JS keeps the later duplicate
    // key, so destructuring `isAdmin` directly returns a function
    // reference, which is always truthy — that would make this check pass
    // for every visitor. Using capabilities.isAdmin/isSuperAdmin instead,
    // which are unambiguous booleans with no such collision.
    const { capabilities } = useCapability();
    const isTeamMember = capabilities.isAdmin || capabilities.isSuperAdmin;
    
    return (
        <>
            <ScrollToTop />
            <Navbar />
            <ComplianceBanner />
            {/* NEW (2026-08-16): ScrollingBanner and TermsPopup were both
                built but never actually mounted anywhere — wired in here. */}
            {/* FIXED (2026-09-20): confirmed the earlier pt-16 fix was
                still genuinely too small - ScrollingBanner (the very
                first element here) was still partially hidden behind
                the fixed navbar even after being wrapped, while
                FraudSafetyBanner (further down) wasn't. Uses the
                dynamically measured, always-correct real navbar height
                (set by Navbar's own ResizeObserver) instead of a
                guessed, hardcoded pixel value - correct regardless of
                screen size or the navbar wrapping to two lines. */}
            <PageAmbience />
            {/* FIXED (2026-10-16): pop-ups on every page were hiding behind the menu.
                Cause: this wrapper had zIndex: 1, which makes it its own stacking
                layer BELOW the navbar (z-50). Every pop-up inside it, whatever its
                own z-index, was therefore painted under the menu. Without the
                zIndex the wrapper still sits above the fixed background (it comes
                later in the page, so it paints later) and the navbar still covers
                scrolled content, but pop-ups at z-50 now paint above the menu
                because they come later in the page than the navbar. */}
            <div style={{ paddingTop: 'var(--navbar-height, 4rem)', position: 'relative' }}>
                <SeasonalSanta />
                <ScrollingBanner />
                <WorkforceConsentPrompt />
                <FraudSafetyBanner />

                <main className="min-h-screen bg-slate-950 overflow-x-hidden">
                    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <Suspense fallback={<PageLoader />}>
                        {/* ✅ Removed AnimatePresence to prevent flickering (From Code 2) */}
                        {showHoldPage ? <AccountOnHoldPage /> : (
                        <Routes location={location} key={location.pathname}>
                            {/* Public Routes */}
                            <Route path="/" element={<AnimatedPage><HomePage /></AnimatedPage>} />
                            <Route path="/jobs" element={<AnimatedPage><JobsPage /></AnimatedPage>} />
                            <Route path="/verified-employers" element={<AnimatedPage><VerifiedEmployersPage /></AnimatedPage>} />
                            <Route path="/jobs/:id" element={<AnimatedPage><JobDetailPage /></AnimatedPage>} />
                            <Route path="/workforce" element={<AnimatedPage><WorkforceMarketplace /></AnimatedPage>} />
                            <Route path="/courses" element={<AnimatedPage><CoursesPage /></AnimatedPage>} />
                            <Route path="/books" element={<AnimatedPage><BooksPage /></AnimatedPage>} />
                            <Route path="/books/:id" element={<AnimatedPage><BookDetailPage /></AnimatedPage>} />
                            <Route path="/newsletter" element={<AnimatedPage><NewsletterPage /></AnimatedPage>} />
                            <Route path="/hire-va" element={<AnimatedPage><HireVirtualAssistant /></AnimatedPage>} />
                            <Route path="/about" element={<AnimatedPage><AboutPage /></AnimatedPage>} />
                            <Route path="/contact" element={<AnimatedPage><ContactPage /></AnimatedPage>} />
                            <Route path="/support-tickets" element={<ProtectedRoute><SupportTicketsPage /></ProtectedRoute>} />
                            <Route path="/pricing" element={<AnimatedPage><PricingPage /></AnimatedPage>} />
                            <Route path="/pricing-explained" element={<AnimatedPage><PricingExplained /></AnimatedPage>} />
                            <Route path="/sign-in" element={<AnimatedPage><SignInPage /></AnimatedPage>} />
                            <Route path="/confirm" element={<AnimatedPage><ConfirmPage /></AnimatedPage>} />
                            {/* FIXED (2026-09-17): confirmed via the real, live email
                                templates that magiclink/recovery/reauth links all point
                                to /auth/confirm - a route that never existed, meaning
                                every one of those emails led to a genuine 404. Reuses
                                ConfirmPage, which now reads the real type param dynamically. */}
                            <Route path="/auth/confirm" element={<AnimatedPage><ConfirmPage /></AnimatedPage>} />
                            <Route path="/reset-password" element={<AnimatedPage><ResetPasswordPage /></AnimatedPage>} />
                            <Route path="/verify/:code" element={<AnimatedPage><VerifyCertificatePage /></AnimatedPage>} />
                            <Route path="/sign-up" element={<AnimatedPage><SignUpPage /></AnimatedPage>} />
                            <Route path="/products" element={<AnimatedPage><ProductsPage /></AnimatedPage>} />
                            <Route path="/faq" element={<AnimatedPage><FAQPage /></AnimatedPage>} />
                            <Route path="/visa-pathways" element={<AnimatedPage><VisaPathwaysPage /></AnimatedPage>} />
                            <Route path="/care-relocation" element={<AnimatedPage><CareRelocationPage /></AnimatedPage>} />
                            <Route path="/blog" element={<AnimatedPage><BlogPage /></AnimatedPage>} />
                            <Route path="/hr-tools" element={<AnimatedPage><HRToolsPage /></AnimatedPage>} />
                            {/* NEW (2026-10-16): free, no-AI calculator for holiday and notice. Public on purpose. */}
                            <Route path="/hr-tools/holiday-notice-calculator" element={<AnimatedPage><HolidayNoticeCalculator /></AnimatedPage>} />
                            
                            {/* Assessment Routes */}
                            <Route path="/assessments" element={<AnimatedPage><AssessmentsPage /></AnimatedPage>} />
                            <Route path="/assessments/:id" element={<AnimatedPage><TakeAssessment /></AnimatedPage>} />
                            <Route path="/assessment-results/:id" element={<AnimatedPage><AssessmentResults /></AnimatedPage>} />
                            
                            {/* Article Routes */}
                            <Route path="/articles" element={<AnimatedPage><ArticlesPage /></AnimatedPage>} />
                            <Route path="/articles/:slug" element={<AnimatedPage><ArticleDetail /></AnimatedPage>} />
                            
                            {/* Admin Login */}
                            <Route path="/admin-login" element={<AdminLogin />} />
                            
                            {/* Admin Routes - Protected */}
                            <Route path="/admin/dashboard" element={<ProtectedRoute requireAdmin><AdminLayout><AdminDashboard /></AdminLayout></ProtectedRoute>} />
                            <Route path="/admin/users" element={<ProtectedRoute requireAdmin><AdminLayout><AdminUsers /></AdminLayout></ProtectedRoute>} />
                            <Route path="/admin/jobs" element={<ProtectedRoute requireAdmin><AdminLayout><AdminJobs /></AdminLayout></ProtectedRoute>} />
                            <Route path="/admin/courses" element={<ProtectedRoute requireAdmin><AdminLayout><AdminCourses /></AdminLayout></ProtectedRoute>} />
                            <Route path="/admin/courses/new" element={<ProtectedRoute requireAdmin><AdminLayout><CourseEditor /></AdminLayout></ProtectedRoute>} />
                            <Route path="/admin/courses/:id/edit" element={<ProtectedRoute requireAdmin><AdminLayout><CourseEditor /></AdminLayout></ProtectedRoute>} />
                            <Route path="/admin/fraud-reports" element={<ProtectedRoute requireAdmin><AdminLayout><AdminFraudReports /></AdminLayout></ProtectedRoute>} />
                            <Route path="/admin/articles" element={<ProtectedRoute requireAdmin><AdminLayout><AdminArticles /></AdminLayout></ProtectedRoute>} />
                            <Route path="/admin/articles/new" element={<ProtectedRoute requireAdmin><AdminLayout><ArticleEditor /></AdminLayout></ProtectedRoute>} />
                            <Route path="/admin/articles/:id" element={<ProtectedRoute requireAdmin><AdminLayout><ArticleEditor /></AdminLayout></ProtectedRoute>} />
                            <Route path="/admin/testing-mode" element={<ProtectedRoute requireAdmin><AdminLayout><TestingModeSettings /></AdminLayout></ProtectedRoute>} />
                            <Route path="/admin/settings/tester-visibility" element={<ProtectedRoute requireAdmin><AdminLayout><TesterVisibilitySettings /></AdminLayout></ProtectedRoute>} />
                            <Route path="/admin/email-test" element={<ProtectedRoute requireAdmin><AdminLayout><EmailTest /></AdminLayout></ProtectedRoute>} />
                            {/* FIXED (2026-08-27): the real problem behind the "no
                                fetch button, no approval protocol" complaint - this
                                exact URL (the one the admin sidebar actually links to)
                                was rendering ExternalJobs.jsx, a simple read-only
                                viewer with no admin actions at all. The complete,
                                already-correct tool (real Fetch/Force Refresh buttons,
                                real Approve/Reject wired to the real rssJobService.js
                                functions, batch approval, connection testing) already
                                existed the whole time, one URL away and unused. Both
                                routes now point to the real, complete tool. */}
                            <Route path="/admin/external-jobs" element={<ProtectedRoute requireAdmin><AdminLayout><ExternalJobsManager /></AdminLayout></ProtectedRoute>} />
                            <Route path="/admin/external-jobs-manager" element={<ProtectedRoute requireAdmin><AdminLayout><ExternalJobsManager /></AdminLayout></ProtectedRoute>} />
                            <Route path="/admin/pending-jobs-v2" element={<ProtectedRoute requireAdmin><AdminLayout><PendingJobsV2 /></AdminLayout></ProtectedRoute>} />
                            <Route path="/admin/knowledge-sources" element={<ProtectedRoute requireAdmin><AdminLayout><KnowledgeSourceManager /></AdminLayout></ProtectedRoute>} />
                            <Route path="/admin/books" element={<ProtectedRoute requireAdmin><AdminLayout><ManageBooks /></AdminLayout></ProtectedRoute>} />
                            <Route path="/admin/newsletter" element={<ProtectedRoute requireAdmin><AdminLayout><NewsletterAdmin /></AdminLayout></ProtectedRoute>} />
                            <Route path="/admin/newsletter-subscribers" element={<ProtectedRoute requireAdmin><AdminLayout><AdminNewsletterSubscribers /></AdminLayout></ProtectedRoute>} />
                            <Route path="/admin/assessments" element={<ProtectedRoute requireAdmin><AdminLayout><AssessmentManager /></AdminLayout></ProtectedRoute>} />
                            <Route path="/admin/assessments/:id/edit" element={<ProtectedRoute requireAdmin><AdminLayout><AssessmentEditor /></AdminLayout></ProtectedRoute>} />
                            <Route path="/admin/virtual-assistants" element={<ProtectedRoute requireAdmin><AdminLayout><VirtualAssistantManager /></AdminLayout></ProtectedRoute>} />
                            <Route path="/admin/hr-tool-builder" element={<ProtectedRoute requireAdmin><AdminLayout><CustomHRToolManager /></AdminLayout></ProtectedRoute>} />
                            <Route path="/admin/openai-usage" element={<ProtectedRoute requireAdmin><AdminLayout><OpenAIUsageMonitor /></AdminLayout></ProtectedRoute>} />
                            <Route path="/admin/video-creator" element={<ProtectedRoute requireAdmin><AdminLayout><VideoCreator /></AdminLayout></ProtectedRoute>} />
                            <Route path="/admin/renewals" element={<ProtectedRoute requireAdmin><AdminLayout><RenewalsMonitor /></AdminLayout></ProtectedRoute>} />
                            <Route path="/admin/invitations" element={<ProtectedRoute requireAdmin><AdminLayout><InviteCampaigns /></AdminLayout></ProtectedRoute>} />
                            <Route path="/admin/member-engagement" element={<ProtectedRoute requireAdmin><AdminLayout><MemberEngagement /></AdminLayout></ProtectedRoute>} />
                            <Route path="/admin/page-backdrops" element={<ProtectedRoute requireAdmin><AdminLayout><AmbienceStudio /></AdminLayout></ProtectedRoute>} />
                            <Route path="/admin/media-library" element={<ProtectedRoute requireAdmin><AdminLayout><MediaLibrary /></AdminLayout></ProtectedRoute>} />
                            <Route path="/admin/personal-media-studio" element={<ProtectedRoute requireAdmin><AdminLayout><PersonalMediaStudio /></AdminLayout></ProtectedRoute>} />
                            <Route path="/admin/support-tickets" element={<ProtectedRoute requireAdmin><AdminLayout><AdminSupportTickets /></AdminLayout></ProtectedRoute>} />
                            <Route path="/admin/inbox" element={<ProtectedRoute requireAdmin><AdminLayout><AdminInbox /></AdminLayout></ProtectedRoute>} />
                            <Route path="/admin/ai-course-builder" element={<ProtectedRoute requireAdmin><AdminLayout><AICourseBuilder /></AdminLayout></ProtectedRoute>} />
                            <Route path="/admin/skills" element={<ProtectedRoute requireAdmin><AdminLayout><AdminSkills /></AdminLayout></ProtectedRoute>} />
                            <Route path="/admin/tester-feedback" element={<ProtectedRoute requireAdmin><AdminLayout><AdminTesterFeedback /></AdminLayout></ProtectedRoute>} />
                            <Route path="/admin/tester-invites" element={<ProtectedRoute requireAdmin><AdminLayout><AdminTesterInvites /></AdminLayout></ProtectedRoute>} />
                            <Route path="/admin/diagnostics" element={<ProtectedRoute requireAdmin><AdminLayout><AdminDiagnostics /></AdminLayout></ProtectedRoute>} />
                            <Route path="/admin/workforce" element={<ProtectedRoute requireAdmin><AdminLayout><AdminWorkforce /></AdminLayout></ProtectedRoute>} />
                            <Route path="/admin/affiliate-management" element={<ProtectedRoute requireAdmin><AdminLayout><AffiliateManagement /></AdminLayout></ProtectedRoute>} />
                            <Route path="/admin/usage-meter" element={<ProtectedRoute requireAdmin><AdminLayout><UsageMeter /></AdminLayout></ProtectedRoute>} />
                            <Route path="/admin/audit" element={<ProtectedRoute requireAdmin><AdminLayout><AdminAudit /></AdminLayout></ProtectedRoute>} />
                            <Route path="/admin/access-log" element={<ProtectedRoute requireAdmin><AdminLayout><AdminAccessLog /></AdminLayout></ProtectedRoute>} />
                            {/* NEW (2026-11-11): admin's own private word processor and spreadsheet, inside the admin shell */}
                            <Route path="/admin/documents" element={<ProtectedRoute requireAdmin><AdminLayout><MyDocumentsPage /></AdminLayout></ProtectedRoute>} />
                            <Route path="/admin/insight-engine" element={<ProtectedRoute requireAdmin><AdminLayout><InsightEngine /></AdminLayout></ProtectedRoute>} />
                            <Route path="/admin/employer-sources" element={<ProtectedRoute requireAdmin><AdminLayout><EmployerSourcesManager /></AdminLayout></ProtectedRoute>} />
                            <Route path="/admin/banner-messages" element={<ProtectedRoute requireAdmin><AdminLayout><AdminBannerMessages /></AdminLayout></ProtectedRoute>} />
                            <Route path="/admin/dashboard-announcements" element={<ProtectedRoute requireAdmin><AdminLayout><AdminDashboardAnnouncements /></AdminLayout></ProtectedRoute>} />
                            <Route path="/employer-verification" element={<ProtectedRoute><EmployerVerification /></ProtectedRoute>} />
                            <Route path="/admin/employer-verification" element={<ProtectedRoute requireAdmin><AdminLayout><AdminEmployerVerification /></AdminLayout></ProtectedRoute>} />
                            <Route path="/admin/employer-jobs" element={<ProtectedRoute requireAdmin><AdminLayout><AdminEmployerJobs /></AdminLayout></ProtectedRoute>} />
                            <Route path="/admin/pipeline" element={<ProtectedRoute requireAdmin><AdminLayout><AdminPipeline /></AdminLayout></ProtectedRoute>} />
                            <Route path="/admin/finance" element={<ProtectedRoute requireAdmin><AdminLayout><AdminFinance /></AdminLayout></ProtectedRoute>} />
                            <Route path="/admin/opportunity-gaps" element={<ProtectedRoute requireAdmin><AdminLayout><AdminOpportunityGaps /></AdminLayout></ProtectedRoute>} />
                            <Route path="/admin/refund-requests" element={<ProtectedRoute requireAdmin><AdminLayout><AdminRefundRequests /></AdminLayout></ProtectedRoute>} />
                            <Route path="/request-refund" element={<ProtectedRoute><RequestRefundPage /></ProtectedRoute>} />
                            <Route path="/admin/health" element={<ProtectedRoute requireAdmin><AdminLayout><SystemHealthDashboard /></AdminLayout></ProtectedRoute>} />
                            <Route path="/admin/readiness-check" element={<ProtectedRoute requireAdmin><AdminLayout><ReadinessCheck /></AdminLayout></ProtectedRoute>} />
                            <Route path="/admin/security" element={<ProtectedRoute requireAdmin><AdminLayout><SecurityDashboard /></AdminLayout></ProtectedRoute>} />
                            <Route path="/admin/analytics" element={<ProtectedRoute requireAdmin><AdminLayout><AnalyticsDashboard /></AdminLayout></ProtectedRoute>} />
                            
                            {/* User Routes - Protected */}
                            <Route path="/dashboard" element={<ProtectedRoute><UserDashboard /></ProtectedRoute>} />
                            <Route path="/profile" element={<ProtectedRoute><UserProfile /></ProtectedRoute>} />
                            <Route path="/notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />
                            <Route path="/applications" element={<ProtectedRoute><UserApplications /></ProtectedRoute>} />
                            <Route path="/career-coach" element={<ProtectedRoute><CareerCoachPage /></ProtectedRoute>} />
                            {/* NEW (2026-10-23): staff appraisals + country rules. More specific paths come first. */}
                            <Route path="/appraisals/join" element={<AppraisalsPage joinMode />} />
                            <Route path="/appraisals/progress" element={<ProtectedRoute><AppraisalProgressPage /></ProtectedRoute>} />
                            <Route path="/appraisals/org/:orgId/reports" element={<ProtectedRoute><AppraisalReportsPage /></ProtectedRoute>} />
                            <Route path="/appraisals/org/:orgId" element={<ProtectedRoute><AppraisalOrgPage /></ProtectedRoute>} />
                            <Route path="/appraisals/:id" element={<ProtectedRoute><AppraisalDetailPage /></ProtectedRoute>} />
                            <Route path="/appraisals" element={<AppraisalsPage />} />
                            <Route path="/country-rules" element={<CountryRulesPage />} />
 <Route path="/admin/geo-pricing" element={<ProtectedRoute requireAdmin><AdminLayout><AdminGeoPricing /></AdminLayout></ProtectedRoute>} />
 <Route path="/admin/employer-registers" element={<ProtectedRoute requireAdmin><AdminLayout><AdminEmployerRegisters /></AdminLayout></ProtectedRoute>} />
<Route path="/admin/data-freshness" element={<ProtectedRoute requireAdmin><AdminLayout><AdminDataFreshness /></AdminLayout></ProtectedRoute>} />
<Route path="/admin/lmia-explorer" element={<ProtectedRoute requireAdmin><AdminLayout><AdminLmiaExplorer /></AdminLayout></ProtectedRoute>} />
<Route path="/admin/find-websites" element={<ProtectedRoute requireAdmin><AdminLayout><AdminFindWebsites /></AdminLayout></ProtectedRoute>} />
                            <Route path="/admin/compliance-rules" element={<ProtectedRoute requireAdmin><AdminLayout><AdminComplianceRules /></AdminLayout></ProtectedRoute>} />
                            <Route path="/career-coach-notice" element={<AnimatedPage><CareerCoachNoticePage /></AnimatedPage>} />
                            <Route path="/skills" element={<ProtectedRoute><UserSkills /></ProtectedRoute>} />
                            <Route path="/messages" element={<ProtectedRoute><UserMessages /></ProtectedRoute>} />
                            <Route path="/settings" element={<ProtectedRoute><UserSettings /></ProtectedRoute>} />
                            <Route path="/settings/security" element={<ProtectedRoute><TwoFactorSettings /></ProtectedRoute>} />
                            <Route path="/settings/profile" element={<ProtectedRoute><EditProfilePage /></ProtectedRoute>} />
                            <Route path="/saved-jobs" element={<ProtectedRoute><SavedJobsPage /></ProtectedRoute>} />
                            {/* NEW (2026-11-10): private word processor and spreadsheet */}
                            <Route path="/my-documents" element={<ProtectedRoute><MyDocumentsPage /></ProtectedRoute>} />
                            <Route path="/job-alerts" element={<ProtectedRoute><JobAlertsPage /></ProtectedRoute>} />
                            <Route path="/affiliate" element={<ProtectedRoute><AffiliateDashboard /></ProtectedRoute>} />
                            <Route path="/learning" element={<ProtectedRoute><LearnerDashboard /></ProtectedRoute>} />
                            <Route path="/learning/:id" element={<ProtectedRoute><CourseDetail /></ProtectedRoute>} />
                            <Route path="/my-learning" element={<ProtectedRoute><MyLearning /></ProtectedRoute>} />
                            <Route path="/courses/:id" element={<CourseDetailsPage />} />
                            <Route path="/certificate/:id" element={<AnimatedPage><CertificatePage /></AnimatedPage>} />
                            <Route path="/company-profile" element={<ProtectedRoute><CompanyProfile /></ProtectedRoute>} />
                            <Route path="/workforce/dashboard" element={<ProtectedRoute><WorkforceDashboard /></ProtectedRoute>} />
                            
                            {/* Employer Routes - Protected */}
                            <Route path="/post-job" element={<ProtectedRoute><PostJob /></ProtectedRoute>} />
                            <Route path="/edit-job/:id" element={<ProtectedRoute><EditJob /></ProtectedRoute>} />
                            <Route path="/manage-jobs" element={<ProtectedRoute><ManageJobs /></ProtectedRoute>} />
                            
                            {/* Tester Routes */}
                            <Route path="/tester-login" element={<TesterLoginPage />} />
                            <Route path="/tester-register" element={<TesterRegisterPage />} />
                            <Route path="/tester/dashboard" element={<ProtectedRoute><TesterDashboard /></ProtectedRoute>} />
                            
                            {/* Workforce Routes */}
                            <Route path="/workforce/setup" element={<ProtectedRoute><WorkforceOnboarding /></ProtectedRoute>} />
                            <Route path="/workforce/proposals" element={<ProtectedRoute><ProposalsListRoute /></ProtectedRoute>} />
                            <Route path="/workforce/engagements" element={<ProtectedRoute><EngagementsDashboardRoute /></ProtectedRoute>} />
                            
                            {/* Legal Routes */}
                            <Route path="/legal/terms" element={<><TermsPage /><CareerCoachPolicyPanel kind="terms" /></>} />
                            <Route path="/legal/privacy" element={<><PrivacyPage /><CareerCoachPolicyPanel kind="privacy" /></>} />
                            <Route path="/legal/cookies" element={<CookiesPage />} />
                            <Route path="/legal/disclaimer" element={<DisclaimerPage />} />
                            <Route path="/legal/acceptable-use" element={<AcceptableUsePage />} />
                            <Route path="/legal/fraud-prevention" element={<FraudPreventionPage />} />
                            <Route path="/safety-tips" element={<SafetyTipsPage />} />
                            <Route path="/report-fraud" element={<ReportFraudPage />} />
                            
                            {/* 404 */}
                            <Route path="*" element={<NotFoundPage />} />
                        </Routes>
                        )}
                    </Suspense>
                </div>
            </main>
            </div>
            
            {/* FIXED (2026-10-08): the Footer and newsletter block sit OUTSIDE the
                content wrapper above, so they were painted underneath the fixed
                page-backdrop layer and disappeared. Positioned + z-index 1 lifts
                them above it. (Fixed-position popups below already have their own
                z-index.) */}
            <div style={{ position: 'relative', zIndex: 1 }}>
                <NewsletterSignup />
            </div>
            <CookieConsent />
            <Suspense fallback={null}>
                <ODUSBABAChat />
                <VisitorEngagementPrompt />
                <TermsPopup />
                <InstallAppPrompt />
                {isTeamMember && <BrainstormPartner />}
            </Suspense>
            <div style={{ position: 'relative', zIndex: 1 }}>
                <Footer />
            </div>
        </>
    );
}

// ============================================
// MAIN APP (Wrapped with ErrorBoundary & GovernanceProvider)
// ============================================
function App() {
    return (
        <ErrorBoundary>
            <BrowserRouter>
                <GovernanceProvider>
                    <AppContent />
                </GovernanceProvider>
            </BrowserRouter>
        </ErrorBoundary>
    );
}

export default App;
