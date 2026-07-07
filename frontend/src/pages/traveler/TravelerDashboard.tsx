import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import { FaSpinner } from 'react-icons/fa';
import { motion } from 'framer-motion';
import {
    FaMapMarkerAlt,
    FaUsers,
    FaCalendarAlt,
    FaMoneyBillWave,
    FaSuitcase,
    FaClock,
    FaStar,
    FaArrowRight,
    FaPlane,
    FaEye,
    FaFileInvoiceDollar,
} from 'react-icons/fa';

const TravelerDashboard: React.FC = () => {
    const { user } = useAuth();
    const token = user?.token || '';
    const [requirements, setRequirements] = useState<any[]>([]);
    const [quotes, setQuotes] = useState<any[]>([]);
    const [loading, setLoading] = useState<boolean>(true);

    useEffect(() => {
        const fetchDashboardData = async () => {
            try {
                const headers = { Authorization: `Bearer ${token}` };
                const [requirementsResponse, quotesResponse] = await Promise.all([
                    axios.get(`${import.meta.env.VITE_API_URL}/api/requirements/user`, { headers }),
                    axios.get(`${import.meta.env.VITE_API_URL}/api/quotes/user`, { headers }),
                ]);

                setRequirements(requirementsResponse.data);
                setQuotes(quotesResponse.data);
            } catch (error) {
                console.error('Error fetching traveler dashboard data:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchDashboardData();
    }, [token]);

    const getStatusTheme = (status: string) => {
        switch (status) {
            case 'NEW':
                return 'bg-sky-500/20 text-sky-300 border-sky-500/30';
            case 'IN_PROGRESS':
                return 'bg-amber-500/20 text-amber-300 border-amber-500/30';
            case 'QUOTES_READY':
                return 'bg-violet-500/20 text-violet-300 border-violet-500/30';
            case 'SENT_TO_USER':
                return 'bg-orange-500/20 text-orange-300 border-orange-500/30';
            case 'COMPLETED':
                return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30';
            default:
                return 'bg-gray-500/20 text-gray-300 border-gray-500/30';
        }
    };

    const getRequirementQuoteCount = (requirementId: string) =>
        quotes.filter((quote) => quote.requirementId?._id === requirementId || quote.requirementId === requirementId).length;

    const activeRequestsCount = requirements.filter((requirement) =>
        ['NEW', 'IN_PROGRESS', 'QUOTES_READY', 'SENT_TO_USER'].includes(requirement.status)
    ).length;
    const readyQuotesCount = quotes.filter((quote) => quote.status === 'SENT_TO_USER').length;
    const acceptedQuotesCount = quotes.filter((quote) => quote.status === 'ACCEPTED').length;

    if (loading) {
        return (
            <div className="app-root min-h-screen flex items-center justify-center">
                <div className="text-center">
                    <FaSpinner className="animate-spin text-4xl text-emerald-500 mx-auto mb-4" />
                    <div className="text-xl font-medium" style={{ color: 'var(--color-text-primary)' }}>Loading your dashboard...</div>
                    <div className="text-sm mt-2" style={{ color: 'var(--color-text-secondary)' }}>Fetching your trips and live quote updates</div>
                </div>
            </div>
        );
    }

    return (
        <div className="app-root min-h-screen">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mb-12"
                >
                    <h1 className="text-4xl font-bold shimmer-text mb-2">
                        My Trips
                    </h1>
                    <p className="text-lg" style={{ color: 'var(--color-text-secondary)' }}>
                        Track every request, see how many quotes are ready, and jump straight into the offers that matter.
                    </p>
                </motion.div>

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 mb-12"
                >
                    {[
                        { label: 'Trip Requests', value: requirements.length, icon: <FaSuitcase />, color: 'text-sky-300' },
                        { label: 'Quotes Received', value: quotes.length, icon: <FaFileInvoiceDollar />, color: 'text-emerald-300' },
                        { label: 'Awaiting Review', value: readyQuotesCount, icon: <FaEye />, color: 'text-amber-300' },
                        { label: 'Accepted Trips', value: acceptedQuotesCount, icon: <FaStar />, color: 'text-fuchsia-300' },
                    ].map((stat, index) => (
                        <motion.div
                            key={stat.label}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.15 + index * 0.08 }}
                            className="card-surface overflow-hidden rounded-[28px] p-6"
                        >
                            <div className="mb-4 flex items-center justify-between">
                                <div className={`text-2xl ${stat.color}`}>{stat.icon}</div>
                                <span className="text-3xl font-bold" style={{ color: 'var(--color-text-primary)' }}>{stat.value}</span>
                            </div>
                            <p className="text-sm font-medium" style={{ color: 'var(--color-text-secondary)' }}>{stat.label}</p>
                        </motion.div>
                    ))}
                </motion.div>

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    className="mb-12 grid grid-cols-1 gap-6 lg:grid-cols-[1.45fr_0.95fr]"
                >
                    <div className="card-surface rounded-[32px] p-8">
                        <div className="mb-8 flex items-start justify-between gap-6">
                            <div>
                                <div className="mb-3 inline-flex items-center rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.24em] text-emerald-500">
                                    Returning Traveler
                                </div>
                                <h2 className="text-3xl font-semibold" style={{ color: 'var(--color-text-primary)' }}>
                                    You have {quotes.length} quote{quotes.length === 1 ? '' : 's'} across {requirements.length} trip plan{requirements.length === 1 ? '' : 's'}.
                                </h2>
                                <p className="mt-3 max-w-2xl text-base" style={{ color: 'var(--color-text-secondary)' }}>
                                    Open your latest quotes in one click or send a new trip brief if you want more options.
                                </p>
                            </div>
                            <div className="hidden rounded-3xl px-5 py-4 lg:block" style={{ backgroundColor: 'var(--color-bg-surface-2)', border: '1px solid var(--color-border)' }}>
                                <div className="text-xs uppercase tracking-[0.22em]" style={{ color: 'var(--color-text-secondary)' }}>Open Requests</div>
                                <div className="mt-2 text-4xl font-bold text-center" style={{ color: 'var(--color-text-primary)' }}>{activeRequestsCount}</div>
                            </div>
                        </div>

                        <div className="flex flex-wrap gap-4">
                            <Link
                                to="/traveler/quotes"
                                className="inline-flex items-center gap-3 rounded-full px-6 py-3 font-semibold transition-transform hover:scale-[1.02] bg-[var(--color-text-primary)] text-[var(--color-bg-base)]"
                            >
                                <FaEye />
                                See My Quotes
                            </Link>
                            <Link
                                to="/traveler/plan-journey"
                                className="inline-flex items-center gap-3 rounded-full border px-6 py-3 font-semibold transition-colors hover:border-emerald-500/40 bg-[var(--color-bg-surface-2)] text-[var(--color-text-primary)] border-[var(--color-border)]"
                            >
                                <FaPlane />
                                Plan Another Trip
                            </Link>
                        </div>
                    </div>

                    <div className="card-surface rounded-[32px] p-8">
                        <h3 className="text-sm font-semibold uppercase tracking-[0.24em]" style={{ color: 'var(--color-text-secondary)' }}>Snapshot</h3>
                        <div className="mt-6 space-y-5">
                            <div className="flex items-center justify-between border-b pb-4" style={{ borderColor: 'var(--color-border)' }}>
                                <span style={{ color: 'var(--color-text-secondary)' }}>Requests in motion</span>
                                <span className="text-2xl font-semibold" style={{ color: 'var(--color-text-primary)' }}>{activeRequestsCount}</span>
                            </div>
                            <div className="flex items-center justify-between border-b pb-4" style={{ borderColor: 'var(--color-border)' }}>
                                <span style={{ color: 'var(--color-text-secondary)' }}>Quotes ready to review</span>
                                <span className="text-2xl font-semibold" style={{ color: 'var(--color-text-primary)' }}>{readyQuotesCount}</span>
                            </div>
                            <div className="flex items-center justify-between">
                                <span style={{ color: 'var(--color-text-secondary)' }}>Trips booked</span>
                                <span className="text-2xl font-semibold" style={{ color: 'var(--color-text-primary)' }}>{acceptedQuotesCount}</span>
                            </div>
                        </div>
                    </div>
                </motion.div>

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                >
                    <div className="mb-6 flex items-end justify-between gap-4">
                        <div>
                            <h2 className="text-2xl font-bold" style={{ color: 'var(--color-text-primary)' }}>My Trip Requests</h2>
                            <p className="mt-1 text-sm" style={{ color: 'var(--color-text-secondary)' }}>
                                Every card shows the current trip status and how many quotes have already been generated.
                            </p>
                        </div>
                        <Link
                            to="/traveler/quotes"
                            className="hidden md:inline-flex items-center gap-2 text-sm font-medium text-emerald-500 transition-colors hover:text-emerald-400"
                        >
                            Open all quotes
                            <FaArrowRight />
                        </Link>
                    </div>

                    {requirements.length === 0 ? (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="card-surface rounded-2xl p-12 text-center"
                        >
                            <FaSuitcase className="text-6xl mx-auto mb-4" style={{ color: 'var(--color-text-secondary)' }} />
                            <h3 className="text-xl font-semibold mb-2" style={{ color: 'var(--color-text-primary)' }}>No trips yet</h3>
                            <p className="mb-6" style={{ color: 'var(--color-text-secondary)' }}>Start planning your first journey and your quotes will show up here.</p>
                            <Link
                                to="/traveler/plan-journey"
                                className="inline-flex items-center gap-2 px-6 py-3 bg-emerald-500 text-white font-medium rounded-xl hover:bg-emerald-400 transition-colors"
                            >
                                <FaPlane />
                                Plan Your First Journey
                            </Link>
                        </motion.div>
                    ) : (
                        <div className="grid gap-6">
                            {requirements.map((requirement, index) => {
                                const quoteCount = getRequirementQuoteCount(requirement._id);

                                return (
                                    <motion.div
                                        key={requirement._id}
                                        initial={{ opacity: 0, y: 20 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: 0.35 + index * 0.08 }}
                                    >
                                        <div className="card-surface rounded-[28px] p-8 transition-all duration-300 hover:border-emerald-500/30">
                                            <div className="mb-6 flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
                                                <div className="flex-1">
                                                    <div className="mb-4 flex items-center gap-4">
                                                        <div className="rounded-2xl border border-emerald-500/15 bg-emerald-500/10 p-3">
                                                            <FaMapMarkerAlt className="text-emerald-500 text-lg" />
                                                        </div>
                                                        <div>
                                                            <h3 className="text-2xl font-bold" style={{ color: 'var(--color-text-primary)' }}>{requirement.destination}</h3>
                                                            <p style={{ color: 'var(--color-text-secondary)' }}>{requirement.tripType}</p>
                                                        </div>
                                                    </div>

                                                    <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                                                        <div className="flex items-center gap-2 rounded-xl px-3 py-2" style={{ backgroundColor: 'var(--color-bg-surface-2)' }}>
                                                            <FaUsers className="text-emerald-500 text-sm" />
                                                            <span className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
                                                                {requirement.pax.adults} Adults{requirement.pax.children > 0 ? `, ${requirement.pax.children} Children` : ''}
                                                            </span>
                                                        </div>
                                                        <div className="flex items-center gap-2 rounded-xl px-3 py-2" style={{ backgroundColor: 'var(--color-bg-surface-2)' }}>
                                                            <FaCalendarAlt className="text-emerald-500 text-sm" />
                                                            <span className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>{requirement.duration || 0} Days</span>
                                                        </div>
                                                        <div className="flex items-center gap-2 rounded-xl px-3 py-2" style={{ backgroundColor: 'var(--color-bg-surface-2)' }}>
                                                            <FaMoneyBillWave className="text-emerald-500 text-sm" />
                                                            <span className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>Rs {requirement.budget?.toLocaleString() || 'Not specified'}</span>
                                                        </div>
                                                        <div className="flex items-center gap-2 rounded-xl px-3 py-2" style={{ backgroundColor: 'var(--color-bg-surface-2)' }}>
                                                            <FaStar className="text-emerald-500 text-sm" />
                                                            <span className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>{requirement.hotelStar || 0} Star Hotel</span>
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="flex flex-col items-start gap-3 lg:items-end">
                                                    <span className={`rounded-full border px-4 py-2 text-sm font-bold ${getStatusTheme(requirement.status)}`}>
                                                        {requirement.status.replace(/_/g, ' ')}
                                                    </span>
                                                    <div className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-4 py-2 text-sm font-semibold text-emerald-500">
                                                        {quoteCount} Quote{quoteCount === 1 ? '' : 's'}
                                                    </div>
                                                </div>
                                            </div>

                                            {requirement.description && (
                                                <div className="border-t pt-4" style={{ borderColor: 'var(--color-border)' }}>
                                                    <p className="text-sm line-clamp-2" style={{ color: 'var(--color-text-secondary)' }}>{requirement.description}</p>
                                                </div>
                                            )}

                                            <div className="mt-4 border-t pt-4" style={{ borderColor: 'var(--color-border)' }}>
                                                {quoteCount > 0 ? (
                                                    <Link
                                                        to={`/traveler/quotes/${requirement._id}`}
                                                        className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-2 font-medium text-emerald-500 transition-colors hover:bg-emerald-500/15"
                                                    >
                                                        <FaEye size={14} />
                                                        View {quoteCount} Quote{quoteCount === 1 ? '' : 's'}
                                                    </Link>
                                                ) : (
                                                    <div className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium" style={{ backgroundColor: 'var(--color-bg-surface-2)', color: 'var(--color-text-secondary)' }}>
                                                        <FaClock size={14} />
                                                        Quotes are still being prepared
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </motion.div>
                                );
                            })}
                        </div>
                    )}
                </motion.div>
            </div>
        </div>
    );
};

export default TravelerDashboard;
