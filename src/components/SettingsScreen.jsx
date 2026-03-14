import { useRef, useState, useEffect } from 'react';
import { motion, useScroll, useTransform, AnimatePresence } from 'framer-motion';
import {
    FaUserCircle, FaCog, FaSignOutAlt, FaMoon, FaArrowLeft,
    FaGlobe, FaChevronRight, FaEdit, FaChevronLeft,
    FaCheck, FaCircle, FaFont, FaImage, FaTimes, FaQuestionCircle,
    FaSearch, FaChevronDown, FaChevronUp, FaShieldAlt, FaUserShield,
    FaBan, FaLockOpen
} from 'react-icons/fa';
import { CURRENT_USER } from '../data/mockData';
import { translations } from '../data/translations';
import { supabase } from '../lib/supabase';
import { AdminPanel } from './AdminPanel';

// Reusable SubPage Component
const SubPage = ({ title, onBack, children }) => (
    <motion.div
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        className="absolute inset-0 z-30 bg-dark-bg flex flex-col"
    >
        <div className="px-4 py-3 flex items-center gap-4 border-b border-white/5 bg-dark-bg shrink-0">
            <button
                onClick={onBack}
                className="p-2 text-gray-400 hover:text-white rounded-full transition-colors hover:bg-white/5"
            >
                <FaArrowLeft size={16} />
            </button>
            <h2 className="text-lg font-bold text-text-main">{title}</h2>
        </div>
        <div className="flex-1 overflow-y-auto scrollbar-hide p-4">
            {children}
        </div>
    </motion.div>
);

const SettingsScreen = ({ onBack, onLogout, language, setLanguage, darkMode, setDarkMode, userProfile, onProfileUpdate, isGhostMode, setIsGhostMode }) => {
    const t = translations[language] || translations.English;
    const containerRef = useRef(null);
    const { scrollY } = useScroll({ container: containerRef });
    const headerOpacity = useTransform(scrollY, [0, 50], [1, 0.9]);

    const [currentSubPage, setCurrentSubPage] = useState(null); // 'appearance', 'notifications', etc.
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [themeColor, setThemeColor] = useState('#10b981'); // Default Emerald
    const [isSaving, setIsSaving] = useState(false);

    // Controlled form state for profile editing
    const [editForm, setEditForm] = useState({
        fullName: '',
        username: '',
        bio: '',
        avatarUrl: ''
    });
    const [usernameError, setUsernameError] = useState(null);

    const [helpSearch, setHelpSearch] = useState('');
    const [expandedHelp, setExpandedHelp] = useState({ type: null, index: null });

    const fileInputRef = useRef(null);

    // Sync form with userProfile when modal opens
    useEffect(() => {
        if (isEditModalOpen && userProfile) {
            setEditForm({
                fullName: userProfile.full_name || '',
                username: userProfile.username || '',
                bio: userProfile.bio || '',
                avatarUrl: userProfile.avatar_url || ''
            });
            setUsernameError(null);
        }
    }, [isEditModalOpen, userProfile]);

    // Dynamic user info from profile
    // If full_name is null, it means the user hasn't set it yet (empty state for new users)
    // Dynamic user info from profile
    const displayName = userProfile?.full_name || (userProfile?.username ? `@${userProfile.username}` : (userProfile?.email ? userProfile.email.split('@')[0] : 'Loading...'));
    const userEmail = userProfile?.email || 'Loading account...';
    const userBio = userProfile?.bio || (userProfile ? 'Set your status...' : 'Loading bio...');
    const userAvatar = userProfile?.avatar_url;

    // Mocking ghostMode for UI display in settings (would come from parent in real app)
    // Ghost mode is now a prop



    const settingsGroups = [
        {
            title: t.general,
            items: [
                { id: 'language', icon: FaGlobe, label: t.language, desc: language, color: 'blue' },
            ]
        },
        {
            title: t.appearance,
            items: [
                {
                    id: 'dark-mode',
                    icon: FaMoon,
                    label: t.dark_mode,
                    desc: darkMode ? 'On' : 'Off',
                    color: 'indigo',
                    isToggle: true,
                    toggled: darkMode,
                    onToggle: () => setDarkMode(prev => !prev)
                },
                {
                    id: 'ghost-mode',
                    icon: FaUserCircle,
                    label: t.ghost_mode || "Ghost Mode",
                    desc: isGhostMode ? 'Active' : 'Hidden',
                    color: 'gray',
                    isToggle: true,
                    toggled: isGhostMode,
                    onToggle: () => setIsGhostMode(!isGhostMode)
                },
            ]
        },
        {
            title: t.support,
            items: [
                { id: 'contact-support', icon: FaQuestionCircle, label: t.contact_support, desc: 'Get help 24/7', color: 'cyan' },
            ]
        }
    ];

    const isAdmin = userProfile?.is_admin || userProfile?.role?.toLowerCase() === 'admin';

    if (isAdmin) {
        settingsGroups.unshift({
            title: "Administrative",
            items: [
                { id: 'admin-panel', icon: FaShieldAlt, label: t.admin_panel, desc: t.user_management, color: 'red' },
            ]
        });
    }

    const colorMap = {
        red: 'bg-red-500/10 text-red-400 group-hover:bg-red-500 group-hover:text-white',
        emerald: 'bg-emerald-500/10 text-emerald-400 group-hover:bg-emerald-500 group-hover:text-white',
        blue: 'bg-blue-500/10 text-blue-400 group-hover:bg-blue-500 group-hover:text-white',
        violet: 'bg-violet-500/10 text-violet-400 group-hover:bg-violet-500 group-hover:text-white',
        amber: 'bg-amber-500/10 text-amber-400 group-hover:bg-amber-500 group-hover:text-white',
        pink: 'bg-pink-500/10 text-pink-400 group-hover:bg-pink-500 group-hover:text-white',
        indigo: 'bg-indigo-500/10 text-indigo-400 group-hover:bg-indigo-500 group-hover:text-white',
        cyan: 'bg-cyan-500/10 text-cyan-400 group-hover:bg-cyan-500 group-hover:text-white',
        gray: 'bg-gray-500/10 text-gray-400 group-hover:bg-gray-500 group-hover:text-white',
    };

    const handleItemClick = (item) => {
        if (item.isToggle) {
            item.onToggle();
        } else if (item.id === 'contact-support') {
            setCurrentSubPage('help');
        } else if (item.id === 'admin-panel') {
            setCurrentSubPage('admin');
        } else {
            setCurrentSubPage(item.id);
        }
    };

    const handleAvatarChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setEditForm(prev => ({ ...prev, avatarUrl: reader.result }));
            };
            reader.readAsDataURL(file);
        }
    };

    const handleSaveProfile = async () => {
        setIsSaving(true);
        setUsernameError(null);

        try {
            let finalUserId = userProfile?.id;
            let finalEmail = userProfile?.email;

            // Step 1: Force find our ID from session if missing (with timeout)
            if (!finalUserId) {
                const sessionPromise = supabase.auth.getSession();
                const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error("Timeout")), 3000));

                try {
                    const { data: { session } } = await Promise.race([sessionPromise, timeoutPromise]);
                    if (session?.user) {
                        finalUserId = session.user.id;
                        finalEmail = session.user.email;
                    }
                } catch (tErr) {
                    console.warn("Session lookup timed out or failed, checking localStorage fallback...");
                    // Last resort fallback
                    try {
                        const sbKey = Object.keys(localStorage).find(k => k.includes('auth-token'));
                        if (sbKey) {
                            const localData = JSON.parse(localStorage.getItem(sbKey));
                            finalUserId = localData?.user?.id;
                            finalEmail = localData?.user?.email;
                        }
                    } catch (lsErr) { /* ignore */ }
                }
            }

            // Step 2: Critical validation
            if (!finalUserId) {
                console.error("Save blocked: No active User ID could be found.");
                alert("Please log out and log back in to refresh your profile session.");
                return;
            }

            // Step 3: Local data validation
            if (!editForm.username || editForm.username.length < 4) {
                setUsernameError("Username must be 4-20 characters");
                return;
            }

            console.log("Saving profile for ID:", finalUserId);

            // Step 4: Write to Database
            const { error } = await supabase
                .from('profiles')
                .upsert({
                    id: finalUserId,
                    email: finalEmail || (`user_${finalUserId.slice(0, 5)}@example.com`),
                    full_name: editForm.fullName,
                    username: editForm.username,
                    bio: editForm.bio,
                    avatar_url: editForm.avatarUrl,
                    updated_at: new Date().toISOString()
                }, { onConflict: 'id' });

            if (error) throw error;

            console.log("✓ Profile saved successfully");

            // Step 5: Update the local App state so the UI reflects changes immediately
            onProfileUpdate({
                id: finalUserId,
                email: finalEmail,
                full_name: editForm.fullName,
                username: editForm.username,
                bio: editForm.bio,
                avatar_url: editForm.avatarUrl
            });

            setIsEditModalOpen(false);

        } catch (err) {
            console.error("Critical Save Failure:", err);
            if (err.code === '23505') {
                setUsernameError("This username is already taken");
            } else {
                alert("Database Error: " + (err.message || "Failed to update profile."));
            }
        } finally {
            // ALWAYS reset the button state, even if there was an error
            setIsSaving(false);
        }
    };

    return (
        <div className="flex-1 bg-dark-bg text-text-main h-full relative overflow-hidden flex flex-col">
            <AnimatePresence>
                {/* SUB PAGES */}


                {currentSubPage === 'language' && (
                    <SubPage title={t.language} onBack={() => setCurrentSubPage(null)}>
                        <div className="space-y-2">
                            {['English', 'Русский', 'Oʻzbekcha'].map((lang) => (
                                <button
                                    key={lang}
                                    onClick={() => setLanguage(lang)}
                                    className="w-full flex items-center justify-between p-4 bg-white/[0.02] border border-white/5 rounded-2xl hover:bg-white/[0.05] transition-all"
                                >
                                    <span className={language === lang ? 'text-emerald-400 font-bold' : 'text-white'}>{lang}</span>
                                    {language === lang && <FaCheck size={12} className="text-emerald-400" />}
                                </button>
                            ))}
                        </div>
                    </SubPage>
                )}

                {currentSubPage === 'help' && (
                    <SubPage title={t.support} onBack={() => {
                        setCurrentSubPage(null);
                        setHelpSearch('');
                    }}>
                        {/* Help Search */}
                        <div className="relative mb-8 group">
                            <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
                                <FaSearch size={14} className="text-gray-500 group-focus-within:text-emerald-400 transition-colors" />
                            </div>
                            <input
                                type="text"
                                value={helpSearch}
                                onChange={(e) => setHelpSearch(e.target.value)}
                                placeholder={t.search_contacts + '...'}
                                className="w-full bg-white/[0.03] border border-white/5 rounded-2xl py-4 pl-12 pr-4 text-sm text-white focus:outline-none focus:border-emerald-500/50 focus:bg-white/[0.05] transition-all"
                            />
                        </div>

                        {/* Instructions Section */}
                        <div className="mb-8">
                            <h3 className="text-xs font-bold text-emerald-400 uppercase tracking-widest mb-4 px-1">{t.instructions_title}</h3>
                            <div className="space-y-3">
                                {t.instructions
                                    .filter(item => 
                                        item.title.toLowerCase().includes(helpSearch.toLowerCase()) || 
                                        item.text.toLowerCase().includes(helpSearch.toLowerCase())
                                    )
                                    .map((item, idx) => {
                                        const isExpanded = expandedHelp.type === 'instruction' && expandedHelp.index === idx;
                                        return (
                                            <div 
                                                key={idx} 
                                                onClick={() => setExpandedHelp(isExpanded ? { type: null, index: null } : { type: 'instruction', index: idx })}
                                                className={`bg-white/5 border border-white/5 rounded-2xl overflow-hidden transition-all duration-300 hover:bg-white/10 cursor-pointer ${isExpanded ? 'ring-1 ring-emerald-500/30' : ''}`}
                                            >
                                                <div className="p-4 flex items-center justify-between gap-3">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center text-xs font-bold">
                                                            {idx + 1}
                                                        </div>
                                                        <h4 className={`text-sm font-bold transition-colors ${isExpanded ? 'text-emerald-400' : 'text-gray-200'}`}>
                                                            {item.title}
                                                        </h4>
                                                    </div>
                                                    <motion.div
                                                        animate={{ rotate: isExpanded ? 180 : 0 }}
                                                        transition={{ duration: 0.3 }}
                                                        className="text-gray-500"
                                                    >
                                                        <FaChevronDown size={12} />
                                                    </motion.div>
                                                </div>
                                                
                                                <AnimatePresence>
                                                    {isExpanded && (
                                                        <motion.div
                                                            initial={{ height: 0, opacity: 0 }}
                                                            animate={{ height: 'auto', opacity: 1 }}
                                                            exit={{ height: 0, opacity: 0 }}
                                                            transition={{ duration: 0.3, ease: "easeInOut" }}
                                                        >
                                                            <div className="px-4 pb-4 pl-14">
                                                                <p className="text-xs text-gray-400 leading-relaxed border-l border-emerald-500/20 pl-4 py-1">
                                                                    {item.text}
                                                                </p>
                                                                <div className="mt-4 flex gap-2">
                                                                    <button className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider bg-emerald-500/5 px-3 py-1.5 rounded-lg hover:bg-emerald-500/10 transition-colors">
                                                                        View Details
                                                                    </button>
                                                                    <button className="text-[10px] font-bold text-gray-500 uppercase tracking-wider px-3 py-1.5 rounded-lg hover:bg-white/5 transition-colors">
                                                                        Not helpful?
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        </motion.div>
                                                    )}
                                                </AnimatePresence>
                                            </div>
                                        );
                                    })
                                }
                            </div>
                        </div>

                        {/* FAQ Section */}
                        <div className="mb-6">
                            <h3 className="text-xs font-bold text-teal-400 uppercase tracking-widest mb-4 px-1">{t.faq_title}</h3>
                            <div className="space-y-3">
                                {t.faq
                                    .filter(item => 
                                        item.q.toLowerCase().includes(helpSearch.toLowerCase()) || 
                                        item.a.toLowerCase().includes(helpSearch.toLowerCase())
                                    )
                                    .map((item, idx) => {
                                        const isExpanded = expandedHelp.type === 'faq' && expandedHelp.index === idx;
                                        return (
                                            <div 
                                                key={idx} 
                                                onClick={() => setExpandedHelp(isExpanded ? { type: null, index: null } : { type: 'faq', index: idx })}
                                                className="bg-white/[0.03] border border-white/5 rounded-2xl overflow-hidden cursor-pointer hover:bg-white/[0.05] transition-all"
                                            >
                                                <div className="p-4 flex items-center justify-between gap-3">
                                                    <h4 className={`text-sm font-bold transition-colors ${isExpanded ? 'text-teal-400' : 'text-gray-300'}`}>
                                                        {item.q}
                                                    </h4>
                                                    <motion.div
                                                        animate={{ rotate: isExpanded ? 180 : 0 }}
                                                        transition={{ duration: 0.3 }}
                                                        className="text-gray-500 shrink-0"
                                                    >
                                                        <FaChevronDown size={12} />
                                                    </motion.div>
                                                </div>
                                                
                                                <AnimatePresence>
                                                    {isExpanded && (
                                                        <motion.div
                                                            initial={{ height: 0, opacity: 0 }}
                                                            animate={{ height: 'auto', opacity: 1 }}
                                                            exit={{ height: 0, opacity: 0 }}
                                                            transition={{ duration: 0.3 }}
                                                        >
                                                            <div className="px-4 pb-4">
                                                                <p className="text-xs text-gray-400 leading-relaxed bg-black/20 p-3 rounded-xl border border-white/5">
                                                                    {item.a}
                                                                </p>
                                                            </div>
                                                        </motion.div>
                                                    )}
                                                </AnimatePresence>
                                            </div>
                                        );
                                    })
                                }
                            </div>
                        </div>

                        {/* Telegram QR Section */}
                        <div className="mt-8 bg-white/5 border border-white/5 rounded-[2.5rem] p-8 text-center">
                            <h3 className="text-sm font-bold text-white mb-2">{t.telegram_support}</h3>
                            <p className="text-[10px] text-gray-500 uppercase tracking-widest font-bold mb-6">{t.scan_qr}</p>
                            
                            <div className="relative w-48 h-48 mx-auto p-4 bg-white rounded-3xl shadow-2xl shadow-emerald-500/10 mb-6 group">
                                <div className="absolute inset-0 border-4 border-emerald-500/20 rounded-3xl animate-pulse" />
                                <img 
                                    src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent('https://t.me/your_telegram_username')}&color=10b981&bgcolor=ffffff`}
                                    alt="Telegram QR"
                                    className="w-full h-full object-contain relative z-10"
                                />
                                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-white/90 rounded-3xl z-20">
                                    <button 
                                        onClick={() => window.open('https://t.me/your_telegram_username')}
                                        className="px-4 py-2 bg-emerald-500 text-white text-[10px] font-bold uppercase tracking-wider rounded-xl shadow-lg"
                                    >
                                        Open Link
                                    </button>
                                </div>
                            </div>

                            <p className="text-[11px] text-gray-400 font-medium">@your_telegram_username</p>
                        </div>
                    </SubPage>
                )}


                {currentSubPage === 'admin' && (
                    <SubPage title={t.admin_panel} onBack={() => setCurrentSubPage(null)}>
                        <AdminPanel t={t} onClose={() => setCurrentSubPage(null)} currentUserId={userProfile?.id} />
                    </SubPage>
                )}
            </AnimatePresence>

            {/* Header */}
            <motion.div
                style={{ opacity: headerOpacity }}
                className="px-4 py-3 flex justify-between items-center sticky top-0 z-20 bg-dark-bg border-b border-white/5 shadow-sm shrink-0"
            >
                <h1 className="text-xl font-bold bg-gradient-to-r from-emerald-400 to-teal-500 bg-clip-text text-transparent pl-2">
                    {t.profile}
                </h1>
                <button className="p-2 text-gray-400 hover:text-white rounded-full transition-colors active:scale-95 hover:bg-white/5" onClick={onBack}>
                    <FaArrowLeft size={14} />
                </button>
            </motion.div>

            {/* Main Content */}
            <div
                ref={containerRef}
                className="flex-1 overflow-y-auto scrollbar-hide px-2 pb-6"
            >

                <section
                    onClick={() => setIsEditModalOpen(true)}
                    className="mt-2 mx-1 bg-white/[0.03] rounded-2xl p-5 flex items-center gap-4 border border-white/5 group hover:border-white/10 transition-all cursor-pointer relative overflow-hidden"
                >
                    {isGhostMode && (
                        <div className="absolute top-0 right-0 px-3 py-1 bg-white text-dark-bg text-[8px] font-black uppercase tracking-tighter rounded-bl-xl shadow-lg">
                            {t.ghost_mode_active}
                        </div>
                    )}
                    <div className="relative shrink-0">
                        <div className="relative group-hover:scale-105 transition-transform">
                            {userAvatar ? (
                                <img
                                    src={userAvatar}
                                    alt="My Profile"
                                    className="w-16 h-16 rounded-full object-cover ring-2 ring-white/10 shadow-lg"
                                    style={{ ringColor: isGhostMode ? 'white' : themeColor }}
                                />
                            ) : (
                                <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center ring-2 ring-white/10 shadow-lg">
                                    <FaUserCircle size={32} className="text-gray-600" />
                                </div>
                            )}
                            <div className="absolute bottom-0 right-0 w-5 h-5 bg-emerald-500 rounded-full border-2 border-dark-bg flex items-center justify-center transition-transform hover:scale-110" style={{ backgroundColor: themeColor }}>
                                <FaEdit size={8} className="text-dark-bg" />
                            </div>
                        </div>
                    </div>

                    <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                            <h2 className="text-lg font-bold text-text-main group-hover:text-text-dim transition-colors">
                                {userProfile?.full_name || (userProfile ? `@${userProfile.username}` : 'No Name')}
                            </h2>
                            {isGhostMode && <div className="w-2 h-2 bg-white rounded-full animate-pulse shadow-[0_0_8px_white]" />}
                        </div>
                        <p className="text-xs text-gray-500 mt-0.5 truncate">{userEmail}</p>
                        <p className="text-xs mt-0.5 font-medium" style={{ color: themeColor }}>
                            {isGhostMode ? t.currently_hidden : (userProfile?.bio || 'Set basic info...')}
                        </p>
                    </div>

                    <FaChevronRight size={12} className="text-gray-600 group-hover:text-white group-hover:translate-x-0.5 transition-all" />
                </section>


                {/* Settings Groups */}
                {settingsGroups.map((group, gi) => (
                    <section key={gi} className="mt-4">
                        <h2 className="px-4 text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1.5">
                            {group.title}
                        </h2>
                        <div className="mx-1 bg-white/[0.02] rounded-2xl border border-white/5 overflow-hidden divide-y divide-white/5 shadow-sm">
                            {group.items.map((item, ii) => (
                                <button
                                    key={ii}
                                    onClick={() => handleItemClick(item)}
                                    className="w-full flex items-center justify-between p-3.5 hover:bg-white/[0.04] transition-all group"
                                >
                                    <div className="flex items-center gap-3.5">
                                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all ${colorMap[item.color]}`}>
                                            <item.icon size={14} />
                                        </div>
                                        <div className="text-left">
                                            <span className="font-medium text-sm text-gray-200 group-hover:text-white block transition-colors">{item.label}</span>
                                            <span className="text-[11px] text-gray-500">{item.desc}</span>
                                        </div>
                                    </div>

                                    {item.isToggle ? (
                                        <div className={`w-10 h-6 rounded-full transition-all relative ${item.toggled ? '' : 'bg-gray-700'}`} style={{ backgroundColor: item.toggled ? themeColor : undefined }}>
                                            <motion.div
                                                animate={{ x: item.toggled ? 17 : 3 }}
                                                transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                                                className="absolute top-1 w-4 h-4 bg-white rounded-full shadow-md"
                                            />
                                        </div>
                                    ) : (
                                        <div className="flex items-center gap-2">
                                            {item.id === 'language' && <span className="text-[10px] text-gray-600 font-bold uppercase">{language}</span>}
                                            <FaChevronRight size={10} className="text-gray-600 group-hover:text-gray-400 group-hover:translate-x-0.5 transition-all" />
                                        </div>
                                    )}
                                </button>
                            ))}
                        </div>
                    </section>
                ))}



                {/* Logout */}
                <section className="mt-6 mx-1 mb-2">
                    <button
                        onClick={onLogout}
                        className="w-full flex items-center gap-3.5 p-3.5 bg-red-500/5 hover:bg-red-500/10 rounded-2xl transition-all group border border-red-500/10"
                    >
                        <div className="w-8 h-8 rounded-xl bg-red-500/10 text-red-400 flex items-center justify-center group-hover:bg-red-500 group-hover:text-white transition-all shadow-sm">
                            <FaSignOutAlt size={14} />
                        </div>
                        <span className="font-medium text-sm text-red-400 group-hover:text-red-300 transition-colors">{t.logout}</span>
                    </button>
                </section>

                {/* Version */}
                <p className="text-center text-[10px] text-gray-600 mt-4 mb-2 uppercase tracking-widest font-bold opacity-60">
                    Pulse Messenger v2.1.0 • Built with Love
                </p>
            </div>
            {/* Profile Edit Modal */}
            <AnimatePresence>
                {isEditModalOpen && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setIsEditModalOpen(false)}
                            className="absolute inset-0 bg-black/80 backdrop-blur-sm"
                        />
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0, y: 20 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.9, opacity: 0, y: 20 }}
                            className="relative w-full max-w-sm bg-[#161b22] border border-white/10 rounded-[2.5rem] overflow-hidden shadow-2xl"
                        >
                            <div className="p-6">
                                <div className="flex items-center justify-between mb-8">
                                    <h2 className="text-xl font-bold text-white">Edit Profile</h2>
                                    <button
                                        onClick={() => setIsEditModalOpen(false)}
                                        className="p-2 hover:bg-white/5 rounded-full transition-colors"
                                    >
                                        <FaTimes className="text-gray-500" />
                                    </button>
                                </div>

                                <div className="flex flex-col items-center mb-8">
                                    <div className="relative group">
                                        <input
                                            type="file"
                                            ref={fileInputRef}
                                            className="hidden"
                                            accept="image/*"
                                            onChange={handleAvatarChange}
                                        />
                                        <div
                                            onClick={() => fileInputRef.current?.click()}
                                            className="w-24 h-24 rounded-full overflow-hidden ring-4 ring-emerald-500/20 group-hover:ring-emerald-500/40 transition-all cursor-pointer relative"
                                        >
                                            {editForm.avatarUrl ? (
                                                <img src={editForm.avatarUrl} alt="" className="w-full h-full object-cover" />
                                            ) : (
                                                <div className="w-full h-full bg-white/5 flex items-center justify-center">
                                                    <FaUserCircle size={48} className="text-gray-700" />
                                                </div>
                                            )}
                                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                                                <FaEdit className="text-white" size={20} />
                                            </div>
                                        </div>
                                        <div className="absolute -bottom-1 -right-1 w-8 h-8 bg-emerald-500 rounded-xl flex items-center justify-center border-4 border-[#161b22]">
                                            <FaImage size={12} className="text-dark-bg" />
                                        </div>
                                    </div>
                                    <p className="text-[10px] text-gray-500 mt-3 font-bold uppercase tracking-widest">Change Photo</p>
                                </div>

                                <div className="space-y-4">
                                    <div className="space-y-1.5">
                                        <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider ml-1">Display Name</label>
                                        <div className="relative group">
                                            <div className="absolute inset-y-0 left-4 flex items-center text-gray-500 group-focus-within:text-emerald-500 transition-colors">
                                                <FaUserCircle size={14} />
                                            </div>
                                            <input
                                                type="text"
                                                value={editForm.fullName}
                                                onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
                                                placeholder="Your display name"
                                                className="w-full bg-white/[0.03] border border-white/5 rounded-2xl py-3.5 pl-11 pr-4 text-sm focus:outline-none focus:border-emerald-500/50 focus:bg-white/[0.05] transition-all"
                                            />
                                        </div>
                                    </div>

                                    <div className="space-y-1.5">
                                        <div className="flex justify-between items-center ml-1">
                                            <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Username</label>
                                            {usernameError && <span className="text-[9px] text-red-400 font-bold">{usernameError}</span>}
                                        </div>
                                        <div className="relative group">
                                            <div className={`absolute inset-y-0 left-4 flex items-center transition-colors ${usernameError ? 'text-red-400' : 'text-gray-500 group-focus-within:text-emerald-500'}`}>
                                                <span className="text-sm font-bold">@</span>
                                            </div>
                                            <input
                                                type="text"
                                                value={editForm.username}
                                                onChange={(e) => {
                                                    const val = e.target.value.replace(/[^a-zA-Z0-9_]/g, '');
                                                    setEditForm({ ...editForm, username: val });
                                                    if (usernameError) setUsernameError(null);
                                                }}
                                                placeholder="username"
                                                className={`w-full bg-white/[0.03] border rounded-2xl py-3.5 pl-11 pr-4 text-sm focus:outline-none focus:bg-white/[0.05] transition-all ${usernameError ? 'border-red-400/50' : 'border-white/5 focus:border-emerald-500/50'
                                                    }`}
                                            />
                                        </div>
                                    </div>

                                    <div className="space-y-1.5">
                                        <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider ml-1">Bio / Status</label>
                                        <div className="relative group">
                                            <div className="absolute top-4 left-4 text-gray-500 group-focus-within:text-emerald-500 transition-colors">
                                                <FaEdit size={14} />
                                            </div>
                                            <textarea
                                                value={editForm.bio}
                                                onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
                                                placeholder="Write something about yourself..."
                                                rows={3}
                                                className="w-full bg-white/[0.03] border border-white/5 rounded-2xl py-3.5 pl-11 pr-4 text-sm focus:outline-none focus:border-emerald-500/50 focus:bg-white/[0.05] transition-all resize-none"
                                            />
                                        </div>
                                    </div>
                                </div>

                                <div className="mt-8 flex gap-3">
                                    <button
                                        onClick={() => setIsEditModalOpen(false)}
                                        className="flex-1 py-4 bg-white/5 text-white font-bold rounded-2xl border border-white/10 hover:bg-white/10 transition-all text-sm"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        disabled={isSaving}
                                        onClick={handleSaveProfile}
                                        className="flex-1 py-4 bg-emerald-500 disabled:opacity-50 text-dark-bg font-bold rounded-2xl shadow-lg shadow-emerald-500/20 hover:bg-emerald-400 transition-all text-sm flex items-center justify-center gap-2"
                                    >
                                        {isSaving ? (
                                            <div className="w-4 h-4 border-2 border-dark-bg/20 border-t-dark-bg rounded-full animate-spin" />
                                        ) : 'Save'}
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default SettingsScreen;
