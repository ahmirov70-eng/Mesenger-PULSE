import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaMicrophone, FaMicrophoneSlash, FaVideo, FaVideoSlash, FaPhoneSlash, FaVolumeUp, FaExpand, FaCompress } from 'react-icons/fa';

const VideoCallScreen = ({ contact, onClose }) => {
    const [callTime, setCallTime] = useState(0);
    const [isMuted, setIsMuted] = useState(false);
    const [isCamOff, setIsCamOff] = useState(false);
    const [isConnected, setIsConnected] = useState(false);

    // Simulate connection after 2 seconds
    useEffect(() => {
        const connectTimer = setTimeout(() => setIsConnected(true), 2000);
        return () => clearTimeout(connectTimer);
    }, []);

    // Call timer
    useEffect(() => {
        if (!isConnected) return;
        const interval = setInterval(() => setCallTime(t => t + 1), 1000);
        return () => clearInterval(interval);
    }, [isConnected]);

    const formatTime = (seconds) => {
        const m = Math.floor(seconds / 60).toString().padStart(2, '0');
        const s = (seconds % 60).toString().padStart(2, '0');
        return `${m}:${s}`;
    };

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-0 z-50 bg-black flex flex-col items-center justify-between overflow-hidden"
        >
            {/* Background Video/Image */}
            <img
                src={contact.user.avatar}
                alt={contact.user.name}
                className="absolute inset-0 w-full h-full object-cover blur-2xl opacity-30 scale-125"
            />

            {/* Overlay */}
            <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/30 to-black/80 pointer-events-none" />

            {/* Floating Particles Effect */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
                {[...Array(6)].map((_, i) => (
                    <motion.div
                        key={i}
                        className="absolute w-1 h-1 bg-emerald-500/20 rounded-full"
                        initial={{ x: `${20 + i * 15}%`, y: '100%', opacity: 0 }}
                        animate={{
                            y: '-10%',
                            opacity: [0, 0.5, 0],
                            x: `${20 + i * 15 + Math.sin(i) * 5}%`
                        }}
                        transition={{
                            duration: 4 + i,
                            repeat: Infinity,
                            delay: i * 0.8,
                            ease: 'linear'
                        }}
                    />
                ))}
            </div>

            {/* Header Info */}
            <div className="relative z-10 pt-16 flex flex-col items-center">
                <div className="relative w-28 h-28 mb-5">
                    {/* Pulsing ring */}
                    {!isConnected && (
                        <div className="absolute inset-[-8px] rounded-full border-2 border-emerald-500/30 animate-ping opacity-50"></div>
                    )}
                    {isConnected && (
                        <div className="absolute inset-[-6px] rounded-full border-2 border-emerald-500/20"></div>
                    )}
                    <img
                        src={contact.user.avatar}
                        alt="User"
                        className="w-full h-full rounded-full object-cover border-4 border-emerald-500/80 shadow-[0_0_40px_rgba(16,185,129,0.3)]"
                    />
                </div>
                <h2 className="text-3xl font-bold text-white drop-shadow-lg mb-1.5">{contact.user.name}</h2>

                <AnimatePresence mode="wait">
                    {isConnected ? (
                        <motion.div
                            key="connected"
                            initial={{ opacity: 0, y: 5 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="flex items-center gap-2"
                        >
                            <span className="w-2 h-2 bg-emerald-500 rounded-full shadow-[0_0_8px_#10b981]"></span>
                            <span className="text-emerald-400 font-mono font-bold text-lg tracking-wider">{formatTime(callTime)}</span>
                        </motion.div>
                    ) : (
                        <motion.p
                            key="calling"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="text-emerald-400 font-medium tracking-wide"
                        >
                            <span className="inline-flex items-center gap-1">
                                Connecting
                                <motion.span
                                    animate={{ opacity: [1, 0.3, 1] }}
                                    transition={{ duration: 1.5, repeat: Infinity }}
                                >...</motion.span>
                            </span>
                        </motion.p>
                    )}
                </AnimatePresence>

                {/* Encryption badge */}
                <div className="mt-4 flex items-center gap-1.5 px-3 py-1.5 bg-white/5 rounded-full border border-white/5">
                    <span className="text-[10px]">🔒</span>
                    <span className="text-[10px] text-gray-500 uppercase tracking-wider font-bold">End-to-end encrypted</span>
                </div>
            </div>

            {/* Self View */}
            <motion.div
                drag
                dragConstraints={{ left: -150, right: 150, top: -200, bottom: 100 }}
                whileDrag={{ scale: 1.05 }}
                className="absolute right-4 top-20 w-28 h-40 bg-gray-900 rounded-2xl border border-white/10 shadow-2xl overflow-hidden cursor-grab active:cursor-grabbing z-20"
            >
                {isCamOff ? (
                    <div className="w-full h-full flex flex-col items-center justify-center text-gray-500 bg-gray-900">
                        <FaVideoSlash size={20} className="mb-2 opacity-50" />
                        <span className="text-[10px] font-medium">Camera off</span>
                    </div>
                ) : (
                    <div className="w-full h-full bg-gradient-to-br from-gray-800 to-gray-900 flex items-center justify-center">
                        <div className="w-10 h-10 bg-emerald-500/10 rounded-full flex items-center justify-center">
                            <span className="text-emerald-400 text-lg font-bold">A</span>
                        </div>
                    </div>
                )}
                {/* Active indicator */}
                <div className="absolute top-2 right-2 w-2 h-2 bg-emerald-500 rounded-full shadow-[0_0_6px_#10b981]"></div>
            </motion.div>

            {/* Controls */}
            <div className="relative z-10 w-full pb-12 px-6">
                <div className="bg-black/40 backdrop-blur-2xl rounded-[28px] p-5 flex justify-between items-center max-w-sm mx-auto shadow-2xl shadow-black/50 border border-white/5">

                    <button className="w-13 h-13 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-all active:scale-90 backdrop-blur-md p-3.5">
                        <FaVolumeUp size={18} />
                    </button>

                    <button
                        onClick={() => setIsCamOff(prev => !prev)}
                        className={`w-13 h-13 rounded-full flex items-center justify-center transition-all active:scale-90 backdrop-blur-md p-3.5 ${isCamOff ? 'bg-red-500/20 text-red-400' : 'bg-white/10 hover:bg-white/20 text-white'
                            }`}
                    >
                        {isCamOff ? <FaVideoSlash size={18} /> : <FaVideo size={18} />}
                    </button>

                    <button
                        onClick={() => setIsMuted(prev => !prev)}
                        className={`w-13 h-13 rounded-full flex items-center justify-center transition-all active:scale-90 backdrop-blur-md p-3.5 ${isMuted ? 'bg-red-500/20 text-red-400' : 'bg-white/10 hover:bg-white/20 text-white'
                            }`}
                    >
                        {isMuted ? <FaMicrophoneSlash size={18} /> : <FaMicrophone size={18} />}
                    </button>

                    <button
                        onClick={onClose}
                        className="w-14 h-14 rounded-full bg-red-500 hover:bg-red-600 flex items-center justify-center text-white transition-all active:scale-90 shadow-lg shadow-red-500/30"
                    >
                        <FaPhoneSlash size={20} />
                    </button>

                </div>
            </div>

        </motion.div>
    );
};

export default VideoCallScreen;
