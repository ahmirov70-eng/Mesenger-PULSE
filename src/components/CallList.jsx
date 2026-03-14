import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { FaPhoneAlt, FaVideo, FaSearch, FaUserPlus, FaArrowDown, FaArrowUp, FaPhoneSlash } from 'react-icons/fa';
import { CALL_HISTORY } from '../data/mockData';
import { translations } from '../data/translations';

const CallList = ({ onSelectCall, language }) => {
    const t = translations[language] || translations.English;
    const containerRef = useRef(null);
    const { scrollY } = useScroll({ container: containerRef });
    const opacity = useTransform(scrollY, [0, 50], [1, 0.8]);

    const getCallIcon = (type) => {
        switch (type) {
            case 'incoming':
                return <FaArrowDown size={10} className="text-emerald-400 rotate-[-30deg]" />;
            case 'outgoing':
                return <FaArrowUp size={10} className="text-blue-400 rotate-[30deg]" />;
            case 'missed':
                return <FaPhoneSlash size={10} className="text-red-400" />;
            default:
                return null;
        }
    };

    const getCallLabel = (type) => {
        switch (type) {
            case 'incoming': return 'Incoming';
            case 'outgoing': return 'Outgoing';
            case 'missed': return 'Missed';
            default: return '';
        }
    };

    return (
        <div className="flex-1 bg-dark-bg text-text-main h-full relative overflow-hidden flex flex-col">

            {/* Header */}
            <motion.div
                style={{ opacity }}
                className="px-4 py-3 flex justify-between items-center sticky top-0 z-20 bg-dark-bg border-b border-white/5 shadow-sm shrink-0"
            >
                <h1 className="text-xl font-bold bg-gradient-to-r from-emerald-400 to-teal-500 bg-clip-text text-transparent pl-2">
                    {t.calls}
                </h1>
                <div className="flex gap-2">
                    <button className="text-gray-400 hover:text-white transition-colors p-2 rounded-full hover:bg-white/5 active:scale-95">
                        <FaSearch size={14} />
                    </button>
                    <button className="text-gray-400 hover:text-white transition-colors p-2 rounded-full hover:bg-white/5 active:scale-95">
                        <FaUserPlus size={14} />
                    </button>
                </div>
            </motion.div>

            {/* Link to start new call */}
            <div className="px-2 pt-2 shrink-0">
                <button className="w-full flex items-center gap-4 p-3 rounded-xl hover:bg-white/[0.04] transition-all group">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-500/20">
                        <FaPhoneAlt size={16} className="text-white" />
                    </div>
                    <span className="font-semibold text-sm text-text-main group-hover:text-emerald-400 transition-colors">Create new call</span>
                </button>
            </div>

            {/* Section Label */}
            <div className="px-5 pt-3 pb-1 shrink-0">
                <span className="text-[10px] uppercase tracking-wider font-bold text-gray-500">Recent</span>
            </div>

            {/* Call History */}
            <div
                ref={containerRef}
                className="flex-1 overflow-y-auto scrollbar-hide px-2 pb-4"
            >
                {CALL_HISTORY.map((call, index) => (
                    <motion.div
                        key={call.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.06 }}
                        className="flex items-center gap-4 group cursor-pointer hover:bg-white/[0.04] p-3 rounded-xl transition-all"
                    >
                        {/* Avatar */}
                        <div className="relative shrink-0 w-12 h-12">
                            <img
                                src={call.user.avatar}
                                alt={call.user.name}
                                className="w-full h-full rounded-full object-cover border border-white/10 group-hover:border-emerald-500/50 transition-colors"
                            />
                            {call.isGroup && (
                                <span className="absolute -top-0.5 -left-0.5 w-5 h-5 bg-[#1c242c] border border-white/10 rounded-full flex items-center justify-center text-[8px] text-gray-400 font-bold">
                                    G
                                </span>
                            )}
                        </div>

                        {/* Content */}
                        <div className="flex-1 min-w-0 flex flex-col justify-center">
                            <h3 className={`font-semibold text-sm group-hover:text-emerald-400 transition-colors ${call.type === 'missed' ? 'text-red-400' : 'text-white'}`}>
                                {call.user.name}
                            </h3>
                            <div className="flex items-center gap-1.5 mt-0.5">
                                {getCallIcon(call.type)}
                                <span className={`text-xs font-medium ${call.type === 'missed' ? 'text-red-400/70' : 'text-gray-500'}`}>
                                    {getCallLabel(call.type)}
                                    {call.callType === 'video' ? ' video' : ''}
                                </span>
                                <span className="text-gray-600 text-[10px]">•</span>
                                <span className="text-gray-500 text-xs">{call.time}</span>
                                {call.duration && (
                                    <>
                                        <span className="text-gray-600 text-[10px]">•</span>
                                        <span className="text-gray-500 text-xs">{call.duration}</span>
                                    </>
                                )}
                            </div>
                        </div>

                        {/* Call Action */}
                        <button
                            onClick={(e) => { e.stopPropagation(); onSelectCall(call); }}
                            className={`p-2.5 rounded-full transition-all active:scale-90 ${call.callType === 'video'
                                ? 'text-emerald-400 hover:bg-emerald-500/10'
                                : 'text-emerald-400 hover:bg-emerald-500/10'
                                }`}
                        >
                            {call.callType === 'video' ? <FaVideo size={16} /> : <FaPhoneAlt size={16} />}
                        </button>
                    </motion.div>
                ))}
            </div>
        </div>
    );
};

export default CallList;
