import { motion } from 'framer-motion';
import { FaComment, FaCircleNotch, FaUser } from 'react-icons/fa';
import { CHATS } from '../data/mockData';
import { translations } from '../data/translations';

const BottomNavigation = ({ activeTab, onTabChange, language }) => {
    const t = translations[language] || translations.English;
    // Calculate total unread for badge
    const totalUnread = CHATS.reduce((sum, chat) => sum + (chat.unread || 0), 0);

    const tabs = [
        { id: 'chats', icon: FaComment, label: t.chats, badge: totalUnread },
        { id: 'status', icon: FaCircleNotch, label: t.updates, badge: 0 },
        { id: 'settings', icon: FaUser, label: t.profile, badge: 0 },
    ];

    return (
        <div className="w-full px-4 pt-2">
            <div className="glass-heavy rounded-2xl p-1.5 flex justify-between items-center shadow-2xl shadow-black/50 overflow-hidden relative backdrop-blur-3xl border border-dark-border">

                {tabs.map((tab) => {
                    const isActive = activeTab === tab.id;
                    return (
                        <button
                            key={tab.id}
                            onClick={() => onTabChange(tab.id)}
                            className={`relative z-10 flex-1 flex flex-col items-center justify-center py-2.5 rounded-xl transition-all duration-300 ${isActive ? 'text-emerald-400' : 'text-text-dim hover:text-text-main'
                                }`}
                        >
                            {isActive && (
                                <motion.div
                                    layoutId="activeTabBg"
                                    className="absolute inset-0 bg-emerald-500/8 rounded-xl"
                                    initial={false}
                                    transition={{ type: "spring", stiffness: 350, damping: 30 }}
                                />
                            )}

                            <div className="relative">
                                <tab.icon className={`text-lg mb-1 transition-transform ${isActive ? 'scale-110' : 'scale-100'}`} />

                                {/* Unread Badge */}
                                {tab.badge > 0 && (
                                    <motion.div
                                        initial={{ scale: 0 }}
                                        animate={{ scale: 1 }}
                                        className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 flex items-center justify-center bg-emerald-500 text-dark-bg text-[8px] font-black rounded-full shadow-lg shadow-emerald-500/30"
                                    >
                                        {tab.badge > 99 ? '99+' : tab.badge}
                                    </motion.div>
                                )}
                            </div>

                            <span className="text-[10px] font-medium tracking-wide relative z-10">{tab.label}</span>

                            {isActive && (
                                <motion.div
                                    layoutId="activeDot"
                                    className="absolute -bottom-0.5 w-1 h-1 bg-emerald-500 rounded-full shadow-[0_0_8px_#10b981]"
                                />
                            )}
                        </button>
                    );
                })}
            </div>
        </div>
    );
};

export default BottomNavigation;
