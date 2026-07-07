import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FaCompass, FaFileInvoiceDollar, FaSignOutAlt, FaBars, FaTimes, FaPlane, FaPlaneDeparture } from 'react-icons/fa';
import { motion, AnimatePresence } from 'framer-motion';
import ThemeToggle from './ThemeToggle';

const TravelerHeader: React.FC = () => {
    const { user, logout } = useAuth();
    const location = useLocation();
    const navigate = useNavigate();
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const navItems = [
        { path: '/traveler/dashboard', label: 'Dashboard', icon: FaCompass },
        { path: '/traveler/quotes', label: 'My Quotes', icon: FaFileInvoiceDollar },
        { path: '/traveler/plan-journey', label: 'Plan Journey', icon: FaPlane }
    ];

    const isActive = (path: string) => location.pathname === path;

    return (
        <header className="sticky top-0 z-50 w-full portal-header">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex justify-between items-center h-20">
                    {/* Logo */}
                    <Link to="/traveler/dashboard" className="flex items-center gap-2 text-2xl font-bold tracking-tighter cursor-pointer drop-shadow-md z-50 group hover:opacity-90 transition-opacity" style={{ color: 'var(--color-text-primary)' }}>
                        <FaPlaneDeparture className="text-blue-400 group-hover:scale-110 transition-transform" />
                        <span>Voyage<span className="font-light" style={{ color: 'var(--color-text-secondary)' }}>Gen</span></span>
                    </Link>

                    {/* Desktop Navigation */}
                    <nav className="hidden md:flex items-center gap-1">
                        {navItems.map((item) => (
                            <Link
                                key={item.path}
                                to={item.path}
                                className={`relative px-4 py-2 rounded-lg flex items-center gap-2 text-sm font-medium transition-all duration-300 ${isActive(item.path)
                                    ? 'text-blue-400 bg-blue-500/10'
                                    : 'hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-glass)] text-[var(--color-text-muted)]'
                                    }`}
                            >
                                <item.icon className={isActive(item.path) ? 'text-blue-400' : 'text-[var(--color-text-secondary)]'} />
                                {item.label}
                                {isActive(item.path) && (
                                    <motion.div
                                        layoutId="activeTab"
                                        className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-500 rounded-full"
                                    />
                                )}
                            </Link>
                        ))}
                    </nav>

                    {/* User Profile & Logout */}
                    <div className="hidden md:flex items-center gap-4">
                        <div className="flex items-center gap-3 px-4 py-2 rounded-full glass border" style={{ borderColor: 'var(--color-border)' }}>
                            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-500 to-purple-500 flex items-center justify-center text-xs font-bold text-[var(--color-text-primary)]">
                                {user?.name?.charAt(0) || 'T'}
                            </div>
                            <span className="text-sm font-medium" style={{ color: 'var(--color-text-secondary)' }}>{user?.name || 'Traveler'}</span>
                        </div>
                        <ThemeToggle />
                        <button
                            onClick={handleLogout}
                            className="p-2 rounded-lg transition-colors hover:text-red-400 hover:bg-red-500/10" style={{ color: 'var(--color-text-muted)' }}
                            title="Logout"
                        >
                            <FaSignOutAlt size={20} />
                        </button>
                    </div>

                    {/* Mobile Menu Button */}
                    <button
                        onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                        className="md:hidden p-2 text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]"
                    >
                        {isMobileMenuOpen ? <FaTimes size={24} /> : <FaBars size={24} />}
                    </button>
                </div>
            </div>

            {/* Mobile Menu */}
            <AnimatePresence>
                {isMobileMenuOpen && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="md:hidden overflow-hidden"
                        style={{ backgroundColor: 'var(--color-bg-surface-2)', borderBottom: '1px solid var(--color-border)' }}
                    >
                        <div className="px-4 py-4 space-y-2">
                            {navItems.map((item) => (
                                <Link
                                    key={item.path}
                                    to={item.path}
                                    onClick={() => setIsMobileMenuOpen(false)}
                                    className={`block px-4 py-3 rounded-xl flex items-center gap-3 text-base font-medium ${isActive(item.path)
                                        ? 'bg-blue-500/10 text-blue-400'
                                        : 'hover:bg-[var(--color-bg-glass)] hover:text-[var(--color-text-primary)] text-[var(--color-text-muted)]'
                                        }`}
                                >
                                    <item.icon />
                                    {item.label}
                                </Link>
                            ))}
                            <div className="pt-4 mt-4 border-t" style={{ borderColor: 'var(--color-border)' }}>
                                <div className="flex items-center gap-3 px-4 mb-4">
                                    <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-blue-500 to-purple-500 flex items-center justify-center text-sm font-bold text-[var(--color-text-primary)]">
                                        {user?.name?.charAt(0) || 'T'}
                                    </div>
                                    <div>
                                        <p className="font-medium" style={{ color: 'var(--color-text-primary)' }}>{user?.name}</p>
                                        <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>{user?.email}</p>
                                    </div>
                                </div>
                                <div className="flex justify-between items-center px-4 mb-4">
                                    <span style={{ color: 'var(--color-text-secondary)' }}>Theme</span>
                                    <ThemeToggle />
                                </div>
                                <button
                                    onClick={handleLogout}
                                    className="w-full px-4 py-3 rounded-xl flex items-center gap-3 text-red-400 hover:bg-red-500/10 transition-colors"
                                >
                                    <FaSignOutAlt />
                                    Logout
                                </button>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </header>
    );
};

export default TravelerHeader;
