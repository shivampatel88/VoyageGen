import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import { FaFilter, FaSearch, FaCheckCircle, FaSpinner, FaMapMarkerAlt, FaStar, FaEye, FaTimes, FaCalendarAlt, FaUserFriends, FaMoneyBillWave, FaCopy, FaLink, FaCheck } from 'react-icons/fa';
import { motion, AnimatePresence } from 'framer-motion';
import HotelSelectionModal from '../../components/agent/HotelSelectionModal';

const RequirementDetails: React.FC = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    const [requirement, setRequirement] = useState<any>(null);
    const [partners, setPartners] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [generating, setGenerating] = useState(false);
    const [viewingPartner, setViewingPartner] = useState<any>(null);
    const [modalOpen, setModalOpen] = useState(false);
    const [selectedPartner, setSelectedPartner] = useState<any>(null);
    const [compareUrl, setCompareUrl] = useState<string | null>(null);
    const [generatingCompareLink, setGeneratingCompareLink] = useState(false);
    const [copied, setCopied] = useState(false);

    // Filter State
    const [filters, setFilters] = useState({
        destination: '',
        budget: '',
        startDate: '',
        duration: '',
        adults: 1,
        hotelStar: 4,
        searchQuery: '',
    });

    useEffect(() => {
        const fetchData = async () => {
            try {
                const config = { headers: { Authorization: `Bearer ${user?.token} ` } };

                // Fetch Requirement
                const reqRes = await axios.get(`${import.meta.env.VITE_API_URL}/api/requirements/${id}`, config);
                setRequirement(reqRes.data);

                // Auto-fill filters
                setFilters({
                    destination: reqRes.data.destination,
                    budget: reqRes.data.budget,
                    startDate: reqRes.data.startDate ? reqRes.data.startDate.split('T')[0] : '',
                    duration: reqRes.data.duration,
                    adults: reqRes.data.pax.adults,
                    hotelStar: reqRes.data.hotelStar,
                    searchQuery: reqRes.data.description || '',
                });

                // Initial Partner Fetch
                fetchPartners({
                    destination: reqRes.data.destination,
                    tripType: reqRes.data.tripType,
                    budget: reqRes.data.budget,
                    startDate: reqRes.data.startDate,
                    duration: reqRes.data.duration,
                    adults: reqRes.data.pax.adults,
                    hotelStar: reqRes.data.hotelStar,
                    searchQuery: reqRes.data.description || '',
                }, config);

            } catch (error) {
                console.error('Error fetching data:', error);
            } finally {
                setLoading(false);
            }
        };

        if (user) {
            fetchData();
        }
    }, [id, user]);

    const fetchPartners = async (filterParams: any, config: any) => {
        try {
            const res = await axios.post(`${import.meta.env.VITE_API_URL}/api/partners/filter`, filterParams, config);
            setPartners(res.data);
        } catch (error) {
            console.error('Error filtering partners:', error);
        }
    };

    const handleFilter = (e: React.FormEvent) => {
        e.preventDefault();
        const config = { headers: { Authorization: `Bearer ${user?.token}` } };
        fetchPartners(filters, config);
    };

    // Open modal for partner selection
    const openPartnerModal = (partner: any) => {
        setSelectedPartner(partner);
        setModalOpen(true);
    };

    // Handle quote generation from modal
    const handleGenerateQuote = async (selection: {
        partnerId: string;
        roomTypeName: string;
        activities: string[];
        sightSeeings: string[];
    }) => {
        setGenerating(true);
        try {
            const config = { headers: { Authorization: `Bearer ${user?.token}` } };
            await axios.post(`${import.meta.env.VITE_API_URL}/api/quotes/generate`, {
                requirementId: id,
                partnerId: selection.partnerId,
                roomTypeName: selection.roomTypeName,
                activities: selection.activities,
                sightSeeings: selection.sightSeeings,
            }, config);

            setModalOpen(false);
            navigate('/agent/quotes');
        } catch (error) {
            console.error('Error generating quote:', error);
            alert('Failed to generate quote');
        } finally {
            setGenerating(false);
        }
    };

    const handleGenerateCompareLink = async () => {
        setGeneratingCompareLink(true);
        try {
            const config = { headers: { Authorization: `Bearer ${user?.token}` } };
            const res = await axios.post(
                `${import.meta.env.VITE_API_URL}/api/quotes/compare/generate-token/${id}`,
                {},
                config
            );
            setCompareUrl(res.data.compareUrl);
        } catch (err) {
            alert('Failed to generate comparison link. Make sure quotes have been sent to the traveler first.');
        } finally {
            setGeneratingCompareLink(false);
        }
    };

    const handleCopyLink = () => {
        if (compareUrl) {
            navigator.clipboard.writeText(compareUrl);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        }
    };

    if (loading || !requirement) return (
        <div className="min-h-screen bg-[var(--color-bg-base)] flex items-center justify-center">
            <FaSpinner className="animate-spin text-4xl text-emerald-400" />
        </div>
    );

    return (
        <div className="min-h-screen bg-[var(--color-bg-base)] text-[var(--color-text-primary)] font-sans selection:bg-[var(--color-accent)] selection:text-[var(--color-text-primary)]">


            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
                {/* Header Section */}
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-12 gap-6">
                    <div>
                        <div className="flex items-center gap-3 mb-2">
                            <h1 className="text-4xl font-serif font-bold bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
                                Requirement Details
                            </h1>
                            <span className={`px-3 py-1 rounded-full text-xs font-bold tracking-wider uppercase border ${requirement.status === 'PENDING' ? 'border-yellow-500/50 text-yellow-500 bg-yellow-500/10' :
                                    requirement.status === 'QUOTED' ? 'border-blue-500/50 text-blue-500 bg-blue-500/10' :
                                        'border-emerald-500/50 text-emerald-500 bg-emerald-500/10'
                                }`}>
                                {requirement.status}
                            </span>
                        </div>
                        <p className="text-[var(--color-text-secondary)] font-mono text-sm">ID: {requirement._id}</p>
                    </div>

                    {/* Compare Link Button — visible once quotes are ready/sent */}
                    {['QUOTES_READY', 'SENT_TO_USER', 'COMPLETED'].includes(requirement.status) && (
                        <div className="flex flex-col items-end gap-3">
                            <button
                                onClick={handleGenerateCompareLink}
                                disabled={generatingCompareLink}
                                className="flex items-center gap-2 px-5 py-3 bg-blue-600 hover:bg-blue-500 text-[var(--color-text-primary)] font-bold rounded-xl transition-all shadow-lg shadow-blue-500/20 active:scale-95 disabled:opacity-60"
                            >
                                {generatingCompareLink
                                    ? <FaSpinner className="animate-spin" />
                                    : <FaLink />
                                }
                                {compareUrl ? 'Regenerate Compare Link' : 'Share Comparison Link'}
                            </button>

                            {/* Copy-to-clipboard panel */}
                            <AnimatePresence>
                                {compareUrl && (
                                    <motion.div
                                        initial={{ opacity: 0, y: -8 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -8 }}
                                        className="flex items-center gap-2 bg-[var(--color-bg-surface)] border border-blue-500/30 rounded-xl px-4 py-3 shadow-xl max-w-sm w-full"
                                    >
                                        <FaLink className="text-blue-400 flex-shrink-0 text-sm" />
                                        <input
                                            readOnly
                                            value={compareUrl}
                                            className="flex-1 bg-transparent text-blue-300 text-xs font-mono truncate outline-none"
                                            onClick={(e) => (e.target as HTMLInputElement).select()}
                                        />
                                        <button
                                            onClick={handleCopyLink}
                                            className="flex-shrink-0 p-1.5 rounded-lg bg-blue-500/20 hover:bg-blue-500/40 text-blue-400 transition-colors"
                                            title="Copy link"
                                        >
                                            {copied ? <FaCheck className="text-emerald-400" /> : <FaCopy />}
                                        </button>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    )}
                </div>

                {/* Info Cards Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
                    {/* Traveler Info */}
                    <div className="group bg-[var(--color-bg-surface)] backdrop-blur-sm border border-[var(--color-border)] p-8 rounded-3xl hover:border-emerald-500/30 transition-all duration-300 hover:shadow-2xl hover:shadow-emerald-500/10 hover:-translate-y-1">
                        <div className="w-12 h-12 bg-emerald-500/10 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                            <FaUserFriends className="text-emerald-400 text-xl" />
                        </div>
                        <h3 className="text-lg font-bold mb-4 text-[var(--color-text-primary)]">Traveler Info</h3>
                        <div className="space-y-3 text-[var(--color-text-secondary)]">
                            <p className="flex justify-between"><span className="text-[var(--color-text-muted)]">Name</span> <span className="text-[var(--color-text-primary)] font-medium">{requirement.contactInfo.name}</span></p>
                            <p className="flex justify-between"><span className="text-[var(--color-text-muted)]">Email</span> <span className="text-[var(--color-text-primary)] font-medium">{requirement.contactInfo.email}</span></p>
                            <p className="flex justify-between"><span className="text-[var(--color-text-muted)]">Phone</span> <span className="text-[var(--color-text-primary)] font-medium">{requirement.contactInfo.phone}</span></p>
                        </div>
                    </div>

                    {/* Trip Details */}
                    <div className="group bg-[var(--color-bg-surface)] backdrop-blur-sm border border-[var(--color-border)] p-8 rounded-3xl hover:border-blue-500/30 transition-all duration-300 hover:shadow-2xl hover:shadow-blue-500/10 hover:-translate-y-1">
                        <div className="w-12 h-12 bg-blue-500/10 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                            <FaMapMarkerAlt className="text-blue-400 text-xl" />
                        </div>
                        <h3 className="text-lg font-bold mb-4 text-[var(--color-text-primary)]">Trip Details</h3>
                        <div className="space-y-3 text-[var(--color-text-secondary)]">
                            <p className="flex justify-between"><span className="text-[var(--color-text-muted)]">Destination</span> <span className="text-[var(--color-text-primary)] font-medium">{requirement.destination}</span></p>
                            <p className="flex justify-between"><span className="text-[var(--color-text-muted)]">Type</span> <span className="text-[var(--color-text-primary)] font-medium">{requirement.tripType}</span></p>
                            <p className="flex justify-between"><span className="text-[var(--color-text-muted)]">Duration</span> <span className="text-[var(--color-text-primary)] font-medium">{requirement.duration} Days</span></p>
                            <p className="flex justify-between"><span className="text-[var(--color-text-muted)]">Pax</span> <span className="text-[var(--color-text-primary)] font-medium">{requirement.pax.adults} Ad, {requirement.pax.children} Ch</span></p>
                        </div>
                    </div>

                    {/* Preferences */}
                    <div className="group bg-[var(--color-bg-surface)] backdrop-blur-sm border border-[var(--color-border)] p-8 rounded-3xl hover:border-purple-500/30 transition-all duration-300 hover:shadow-2xl hover:shadow-purple-500/10 hover:-translate-y-1">
                        <div className="w-12 h-12 bg-purple-500/10 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                            <FaStar className="text-purple-400 text-xl" />
                        </div>
                        <h3 className="text-lg font-bold mb-4 text-[var(--color-text-primary)]">Preferences</h3>
                        <div className="space-y-3 text-[var(--color-text-secondary)]">
                            <p className="flex justify-between"><span className="text-[var(--color-text-muted)]">Budget</span> <span className="text-[var(--color-text-primary)] font-medium">₹{requirement.budget.toLocaleString()}</span></p>
                            <p className="flex justify-between"><span className="text-[var(--color-text-muted)]">Hotel</span> <span className="text-[var(--color-text-primary)] font-medium">{requirement.hotelStar} Star</span></p>
                            <div className="pt-2 flex flex-wrap gap-2">
                                {requirement.preferences.map((pref: string, i: number) => (
                                    <span key={i} className="text-xs bg-[var(--color-bg-surface-2)] border border-[var(--color-border)] px-2 py-1 rounded-lg text-[var(--color-text-secondary)]">{pref}</span>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Smart Query Description */}
                {requirement.description && (
                    <div className="bg-[var(--color-bg-surface)] backdrop-blur-sm border border-emerald-500/20 p-8 rounded-3xl mb-12 hover:border-emerald-500/40 transition-all">
                        <h3 className="text-lg font-bold mb-4 text-emerald-400 flex items-center gap-2">
                            <span className="w-1 h-6 bg-emerald-500 rounded-full"></span>
                            User Requirements
                        </h3>
                        <p className="text-[var(--color-text-secondary)] italic leading-relaxed">"{requirement.description}"</p>
                    </div>
                )}

                {/* Match Partners Section */}
                <div className="bg-[var(--color-bg-surface)] backdrop-blur-xl border border-[var(--color-border)] rounded-3xl p-8 shadow-2xl">
                    <div className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
                        <div>
                            <h2 className="text-2xl font-serif font-bold text-[var(--color-text-primary)] mb-2">Match Partners</h2>
                            <p className="text-[var(--color-text-secondary)]">Click "Select" on a partner to customize and generate quote</p>
                        </div>
                    </div>

                    {/* Filter Bar - Fixed Overlapping Stars */}
                    <form onSubmit={handleFilter} className="space-y-6 mb-8 bg-[var(--color-bg-surface)] p-6 rounded-2xl border border-[var(--color-border-subtle)]">
                        {/* Main Filters Row */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                        <div className="space-y-2">
                            <label className="text-xs font-medium text-[var(--color-text-muted)] uppercase tracking-wider">Destination</label>
                            <div className="relative">
                                <FaMapMarkerAlt className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
                                <input
                                    type="text"
                                    value={filters.destination}
                                    onChange={(e) => setFilters({ ...filters, destination: e.target.value })}
                                    className="w-full bg-[var(--color-bg-surface-2)] border border-[var(--color-border)] rounded-lg py-2 pl-9 pr-3 text-sm text-[var(--color-text-primary)] focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none transition-all"
                                    placeholder="Anywhere"
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-xs font-medium text-[var(--color-text-muted)] uppercase tracking-wider">Budget</label>
                            <div className="relative">
                                <FaMoneyBillWave className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
                                <input
                                    type="number"
                                    value={filters.budget}
                                    onChange={(e) => setFilters({ ...filters, budget: e.target.value })}
                                    className="w-full bg-[var(--color-bg-surface-2)] border border-[var(--color-border)] rounded-lg py-2 pl-9 pr-3 text-sm text-[var(--color-text-primary)] focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none transition-all"
                                    placeholder="Max Budget"
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-xs font-medium text-[var(--color-text-muted)] uppercase tracking-wider">Start Date</label>
                            <div className="relative">
                                <FaCalendarAlt className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
                                <input
                                    type="date"
                                    value={filters.startDate}
                                    onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
                                    className="w-full bg-[var(--color-bg-surface-2)] border border-[var(--color-border)] rounded-lg py-2 pl-9 pr-3 text-sm text-[var(--color-text-primary)] focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none transition-all"
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-xs font-medium text-[var(--color-text-muted)] uppercase tracking-wider">Duration</label>
                            <div className="relative">
                                <FaCalendarAlt className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
                                <input
                                    type="number"
                                    value={filters.duration}
                                    onChange={(e) => setFilters({ ...filters, duration: e.target.value })}
                                    className="w-full bg-[var(--color-bg-surface-2)] border border-[var(--color-border)] rounded-lg py-2 pl-9 pr-3 text-sm text-[var(--color-text-primary)] focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none transition-all"
                                    placeholder="Days"
                                />
                            </div>
                        </div>

                        <div className="space-y-2 lg:col-span-1">
                            <label className="text-xs font-medium text-[var(--color-text-muted)] uppercase tracking-wider">Hotel Rating</label>
                            <div className="flex gap-2">
                                {[3, 4, 5].map(star => (
                                    <button
                                        key={star}
                                        type="button"
                                        onClick={() => setFilters({ ...filters, hotelStar: star })}
                                        className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg border text-sm font-medium transition-all ${filters.hotelStar === star
                                                ? 'bg-emerald-500 border-emerald-500 text-[var(--color-text-primary)] shadow-lg shadow-emerald-500/20'
                                                : 'bg-[var(--color-bg-surface-2)] border-[var(--color-border)] text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-surface-hover)] hover:text-[var(--color-text-primary)]'
                                            }`}
                                    >
                                        <span>{star}</span>
                                        <FaStar className={filters.hotelStar === star ? 'text-[var(--color-text-primary)]' : 'text-[var(--color-text-muted)]'} size={12} />
                                    </button>
                                ))}
                            </div>
                        </div>
                        </div>

                        {/* Smart Search Row */}
                        <div className="flex flex-col md:flex-row gap-4 items-end">
                            <div className="flex-1 w-full space-y-2">
                                <label className="text-xs font-medium text-[var(--color-text-muted)] uppercase tracking-wider">Smart Search (AI Powered)</label>
                                <div className="relative">
                                    <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
                                    <input
                                        type="text"
                                        value={filters.searchQuery}
                                        onChange={(e) => setFilters({ ...filters, searchQuery: e.target.value })}
                                        className="w-full bg-[var(--color-bg-surface-2)] border border-[var(--color-border)] rounded-lg py-3 pl-10 pr-4 text-sm text-[var(--color-text-primary)] focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none transition-all placeholder:text-[var(--color-text-muted)]"
                                        placeholder="Ex: 'Luxury villas with private pool and ocean view' or 'Family friendly resorts with kids club'..."
                                    />
                                </div>
                            </div>
                            <button
                                type="submit"
                                className="w-full md:w-auto px-8 py-3 bg-white hover:bg-emerald-400 text-black font-bold rounded-xl flex items-center justify-center gap-2 transition-all hover:shadow-lg hover:shadow-emerald-500/20 active:scale-95 group"
                            >
                                <FaFilter size={14} className="group-hover:rotate-12 transition-transform" />
                                Search Partners
                            </button>
                        </div>
                    </form>


                    {/* Partners Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {partners.map(partner => (
                            <div
                                key={partner._id}
                                className="group relative bg-[var(--color-bg-surface)] border border-[var(--color-border)] rounded-2xl overflow-hidden transition-all duration-300 hover:border-white/30 hover:shadow-xl hover:-translate-y-1"
                            >
                                {/* Image */}
                                <div className="h-56 overflow-hidden relative">
                                    <img
                                        src={partner.images && partner.images.length > 0 ? partner.images[0] : 'https://placehold.co/600x400?text=No+Image'}
                                        alt={partner.companyName}
                                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                                    />
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />

                                    <div className="absolute top-3 right-3 bg-[var(--color-bg-overlay)] backdrop-blur-md px-2 py-1 rounded-lg text-xs font-bold text-yellow-400 flex items-center gap-1 border border-[var(--color-border)]">
                                        <FaStar /> {partner.rating}
                                    </div>


                                    <div className="absolute bottom-4 left-4 right-4">
                                        <h3 className="text-xl font-serif font-bold text-[var(--color-text-primary)] mb-1">{partner.companyName}</h3>
                                        <p className="text-xs text-[var(--color-text-secondary)] flex items-center gap-1">
                                            <FaMapMarkerAlt className="text-emerald-400" /> 
                                            {partner.address?.city ? `${partner.address.city}${partner.address?.country ? ', ' + partner.address.country : ''}` : 'Location not specified'}
                                        </p>
                                    </div>
                                </div>

                                {/* Content */}
                                <div className="p-5">
                                    <p className="text-sm text-[var(--color-text-secondary)] line-clamp-2 mb-4 h-10 leading-relaxed">{partner.description}</p>

                                    <div className="flex flex-wrap gap-2 mb-6 h-16 overflow-hidden content-start">
                                        {partner.amenities && partner.amenities.slice(0, 4).map((am: string, i: number) => (
                                            <span key={i} className="text-[10px] uppercase tracking-wider bg-[var(--color-bg-surface-2)] px-2 py-1 rounded-md text-[var(--color-text-secondary)] border border-[var(--color-border-subtle)]">{am}</span>
                                        ))}
                                    </div>

                                    <div className="flex items-center justify-between pt-4 border-t border-[var(--color-border)]">
                                        <div>
                                            <p className="text-[10px] uppercase tracking-wider text-[var(--color-text-muted)] mb-0.5">Starting from</p>
                                            <p className="text-lg font-bold text-emerald-400">₹{partner.startingPrice ? partner.startingPrice.toLocaleString() : 'N/A'}</p>
                                        </div>
                                        <div className="flex gap-2">
                                            <button
                                                onClick={() => setViewingPartner(partner)}
                                                className="p-2.5 rounded-xl bg-[var(--color-bg-surface-2)] hover:bg-[var(--color-bg-surface-hover)] text-[var(--color-text-primary)] transition-colors border border-[var(--color-border-subtle)]"
                                                title="View Details"
                                            >
                                                <FaEye />
                                            </button>
                                            <button
                                                onClick={() => openPartnerModal(partner)}
                                                className="px-5 py-2.5 rounded-xl font-bold text-sm transition-all bg-emerald-500 text-[var(--color-text-primary)] hover:bg-emerald-600 shadow-lg shadow-emerald-500/20"
                                            >
                                                Select
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    {partners.length === 0 && (
                        <div className="text-center py-20">
                            <div className="w-16 h-16 bg-[var(--color-bg-surface-2)] rounded-full flex items-center justify-center mx-auto mb-4">
                                <FaFilter className="text-[var(--color-text-muted)] text-2xl" />
                            </div>
                            <h3 className="text-xl font-bold text-[var(--color-text-primary)] mb-2">No Partners Found</h3>
                            <p className="text-[var(--color-text-muted)]">Try adjusting your filters to see more results.</p>
                        </div>
                    )}
                </div>
            </div>

            {/* Partner Details Modal */}
            <AnimatePresence>
                {viewingPartner && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[var(--color-bg-overlay)] backdrop-blur-md"
                        onClick={() => setViewingPartner(null)}
                    >
                        <motion.div
                            initial={{ scale: 0.95, opacity: 0, y: 20 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.95, opacity: 0, y: 20 }}
                            className="bg-[var(--color-bg-surface)] border border-[var(--color-border)] rounded-3xl w-full max-w-4xl max-h-[90vh] overflow-y-auto shadow-2xl scrollbar-thin scrollbar-thumb-emerald-500 scrollbar-track-zinc-800"
                            onClick={e => e.stopPropagation()}
                        >
                            <div className="relative h-72 md:h-96">
                                <img
                                    src={viewingPartner.images && viewingPartner.images.length > 0 ? viewingPartner.images[0] : 'https://placehold.co/800x400'}
                                    alt={viewingPartner.companyName}
                                    className="w-full h-full object-cover"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-zinc-900 via-transparent to-transparent" />
                                <button
                                    onClick={() => setViewingPartner(null)}
                                    className="absolute top-6 right-6 bg-[var(--color-bg-surface-hover)] hover:bg-[var(--color-bg-base)]/ text-[var(--color-text-primary)] p-3 rounded-full backdrop-blur-md transition-all border border-[var(--color-border)] hover:rotate-90"
                                >
                                    <FaTimes />
                                </button>
                                <div className="absolute bottom-0 left-0 right-0 p-8">
                                    <h2 className="text-4xl md:text-5xl font-serif font-bold text-[var(--color-text-primary)] mb-2">{viewingPartner.companyName}</h2>
                                    <div className="flex items-center gap-4 text-sm">
                                        <p className="text-emerald-400 flex items-center gap-1 bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20">
                                            <FaMapMarkerAlt /> {viewingPartner.address?.city || 'Location not specified'}
                                        </p>
                                        <p className="text-yellow-400 flex items-center gap-1 bg-yellow-500/10 px-3 py-1 rounded-full border border-yellow-500/20">
                                            <FaStar /> {viewingPartner.rating} Rating
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="p-8 grid grid-cols-1 md:grid-cols-3 gap-8">
                                <div className="md:col-span-2 space-y-8">
                                    <div>
                                        <h3 className="text-xl font-bold mb-4 text-[var(--color-text-primary)] flex items-center gap-2">
                                            <span className="w-1 h-6 bg-emerald-500 rounded-full"></span>
                                            About Partner
                                        </h3>
                                        <p className="text-[var(--color-text-secondary)] leading-relaxed text-lg">{viewingPartner.description}</p>
                                    </div>

                                    <div>
                                        <h3 className="text-xl font-bold mb-4 text-[var(--color-text-primary)] flex items-center gap-2">
                                            <span className="w-1 h-6 bg-blue-500 rounded-full"></span>
                                            Amenities
                                        </h3>
                                        <div className="flex flex-wrap gap-3">
                                            {viewingPartner.amenities && viewingPartner.amenities.map((am: string, i: number) => (
                                                <span key={i} className="bg-[var(--color-bg-surface-2)] border border-[var(--color-border)] px-4 py-2 rounded-xl text-sm text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-surface-hover)] transition-colors">
                                                    {am}
                                                </span>
                                            ))}
                                        </div>
                                    </div>

                                    <div>
                                        <h3 className="text-xl font-bold mb-4 text-[var(--color-text-primary)] flex items-center gap-2">
                                            <span className="w-1 h-6 bg-purple-500 rounded-full"></span>
                                            Nearby Sightseeing
                                        </h3>
                                        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                            {viewingPartner.sightSeeings && viewingPartner.sightSeeings.map((sight: any, i: number) => (
                                                <li key={i} className="flex items-center gap-2 text-[var(--color-text-secondary)]">
                                                    <span className="w-1.5 h-1.5 bg-purple-500 rounded-full"></span>
                                                    {sight.name || sight}
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                </div>

                                <div className="space-y-6">
                                    <div className="bg-[var(--color-bg-surface-2)] p-6 rounded-2xl border border-[var(--color-border)] sticky top-6">
                                        <p className="text-sm text-[var(--color-text-muted)] mb-1 uppercase tracking-wider">Room Types Available</p>
                                        <p className="text-4xl font-bold text-emerald-400 mb-6">{viewingPartner.roomTypes?.length || 0} Options</p>

                                        <button
                                            onClick={() => {
                                                openPartnerModal(viewingPartner);
                                                setViewingPartner(null);
                                            }}
                                            className="w-full py-4 rounded-xl font-bold text-lg transition-all shadow-lg bg-emerald-500 text-[var(--color-text-primary)] hover:bg-emerald-600 hover:shadow-emerald-500/20"
                                        >
                                            Select Partner
                                        </button>
                                    </div>

                                    <div className="bg-[var(--color-bg-surface-2)] p-6 rounded-2xl border border-[var(--color-border)]">
                                        <h4 className="font-bold mb-4 text-[var(--color-text-primary)]">Specializations</h4>
                                        <div className="flex flex-wrap gap-2">
                                            {viewingPartner.specializations && viewingPartner.specializations.map((spec: string, i: number) => (
                                                <span key={i} className="text-xs bg-emerald-500/10 text-emerald-400 px-3 py-1.5 rounded-lg border border-emerald-500/20">
                                                    {spec}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Hotel Selection Modal */}
            <HotelSelectionModal
                partner={selectedPartner}
                requirement={requirement}
                isOpen={modalOpen}
                onClose={() => setModalOpen(false)}
                onGenerateQuote={handleGenerateQuote}
                isGenerating={generating}
            />
        </div>
    );
};

export default RequirementDetails;
