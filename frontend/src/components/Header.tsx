import React, { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { FaPlaneDeparture, FaBars, FaTimes } from 'react-icons/fa';
import { gsap } from 'gsap';
import ThemeToggle from './ThemeToggle';

const Header: React.FC = () => {
    const headerRef = useRef<HTMLHeadingElement>(null);
    const [scrolled, setScrolled] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    useEffect(() => {
        // Initial entrance animation
        if (headerRef.current) {
            gsap.fromTo(headerRef.current,
                { y: -100, opacity: 0 },
                { y: 0, opacity: 1, duration: 1.2, ease: "power4.out", delay: 0.2 }
            );
        }

        const handleScroll = () => {
            setScrolled(window.scrollY > 50);
        };

        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    return (
        <>
            <header
                ref={headerRef}
                className={`fixed top-0 left-0 w-full z-50 transition-all duration-500 py-4 ${
                    scrolled ? 'portal-header border-b' : 'bg-transparent'
                }`}
            >
                {/* Aurora Subtle Glow Behind Header when Scrolled */}
                {scrolled && (
                    <div className="absolute inset-0 -z-10 pointer-events-none overflow-hidden">
                        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-4xl h-full bg-emerald-500/10 blur-[100px]" />
                    </div>
                )}

                <div className="max-w-7xl mx-auto px-6 flex justify-between items-center">
                    {/* Logo */}
                    <Link to="/" className="flex items-center gap-2 text-2xl font-bold tracking-tighter cursor-pointer drop-shadow-md z-50" style={{ color: 'var(--color-text-primary)' }}>
                        <FaPlaneDeparture className="text-emerald-400" />
                        <span>Voyage<span style={{ color: 'var(--color-text-secondary)' }} className="font-light">Gen</span></span>
                    </Link>

                    {/* Desktop Nav Links */}
                    <nav className="hidden lg:flex gap-10 text-sm font-medium" style={{ color: 'var(--color-text-secondary)' }}>
                        <a href="#how-it-works" className="hover:text-emerald-400 transition-colors relative group">
                            How It Works
                            <span className="absolute -bottom-1 left-0 w-0 h-[1.5px] bg-emerald-400 transition-all duration-300 group-hover:w-full" />
                        </a>
                        <a href="#features" className="hover:text-emerald-400 transition-colors relative group">
                            Features
                            <span className="absolute -bottom-1 left-0 w-0 h-[1.5px] bg-emerald-400 transition-all duration-300 group-hover:w-full" />
                        </a>
                        <a href="#comparison" className="hover:text-emerald-400 transition-colors relative group">
                            Compare
                            <span className="absolute -bottom-1 left-0 w-0 h-[1.5px] bg-emerald-400 transition-all duration-300 group-hover:w-full" />
                        </a>
                        <a href="#destinations" className="hover:text-emerald-400 transition-colors relative group">
                            Destinations
                            <span className="absolute -bottom-1 left-0 w-0 h-[1.5px] bg-emerald-400 transition-all duration-300 group-hover:w-full" />
                        </a>
                    </nav>

                    {/* CTAs */}
                    <div className="hidden lg:flex items-center gap-4 z-50">
                        <Link to="/login" className="text-sm font-medium transition-colors" style={{ color: 'var(--color-text-secondary)' }} onMouseOver={(e) => e.currentTarget.style.color = 'var(--color-text-primary)'} onMouseOut={(e) => e.currentTarget.style.color = 'var(--color-text-secondary)'}>
                            Login
                        </Link>
                        <Link to="/plan-journey" className="px-6 py-2.5 rounded-full text-sm font-bold hover:scale-105 transition-transform" style={{ backgroundColor: 'var(--color-text-primary)', color: 'var(--color-text-inverse)' }}>
                            Plan Your Trip
                        </Link>
                        <ThemeToggle className="ml-2" />
                    </div>

                    {/* Mobile Menu Toggle */}
                    <button 
                        className="lg:hidden z-50 hover:text-emerald-400 transition-colors" style={{ color: 'var(--color-text-primary)' }}
                        onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                    >
                        {mobileMenuOpen ? <FaTimes size={24} /> : <FaBars size={24} />}
                    </button>
                </div>
            </header>

            {/* Mobile Menu Overlay */}
            <div className={`fixed inset-0 z-40 lg:hidden transition-opacity duration-300 flex flex-col justify-center items-center gap-8 ${
                mobileMenuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
            }`} style={{ backgroundColor: 'color-mix(in srgb, var(--color-bg-base) 96%, transparent)' }}>
                <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)} className="text-xl font-medium hover:text-emerald-400" style={{ color: 'var(--color-text-secondary)' }}>How It Works</a>
                <a href="#features" onClick={() => setMobileMenuOpen(false)} className="text-xl font-medium hover:text-emerald-400" style={{ color: 'var(--color-text-secondary)' }}>Features</a>
                <a href="#comparison" onClick={() => setMobileMenuOpen(false)} className="text-xl font-medium hover:text-emerald-400" style={{ color: 'var(--color-text-secondary)' }}>Compare</a>
                <a href="#destinations" onClick={() => setMobileMenuOpen(false)} className="text-xl font-medium hover:text-emerald-400" style={{ color: 'var(--color-text-secondary)' }}>Destinations</a>
                
                <div className="flex flex-col gap-4 mt-8 w-64 items-center">
                    <ThemeToggle className="mb-4" />
                    <Link to="/plan-journey" onClick={() => setMobileMenuOpen(false)} className="w-full py-3 text-center rounded-full font-bold" style={{ backgroundColor: 'var(--color-text-primary)', color: 'var(--color-text-inverse)' }}>
                        Plan Your Trip
                    </Link>
                    <Link to="/login" onClick={() => setMobileMenuOpen(false)} className="w-full py-3 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-center rounded-full font-bold">
                        Login
                    </Link>
                </div>
            </div>
        </>
    );
};

export default Header;
