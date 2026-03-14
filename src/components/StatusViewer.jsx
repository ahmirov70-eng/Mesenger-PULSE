import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaArrowLeft, FaPaperPlane, FaHeart, FaEllipsisV } from 'react-icons/fa';

const StatusViewer = ({ status, onClose }) => {
    const [replyText, setReplyText] = useState('');
    const [liked, setLiked] = useState(false);
    const [paused, setPaused] = useState(false);

    useEffect(() => {
        if (paused) return;
        // Auto close after 10 seconds for statuses
        const timer = setTimeout(onClose, status.type === 'video' ? 15000 : 8000);
        return () => clearTimeout(timer);
    }, [onClose, paused, status.type]);

    const handleReply = () => {
        if (!replyText.trim()) return;
        setReplyText('');
        // Simulate reply sent
    };

    const mediaUrl = status.content || status.contentImg || status.user.avatar;
    const isVideo = status.type === 'video';

    return (
        <AnimatePresence>
            <motion.div
                key="status-viewer"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[100] bg-black flex items-center justify-center p-0 md:p-6"
                onMouseDown={() => setPaused(true)}
                onMouseUp={() => setPaused(false)}
                onTouchStart={() => setPaused(true)}
                onTouchEnd={() => setPaused(false)}
            >
                <div className="relative w-full h-full md:max-w-[420px] md:max-h-[850px] md:rounded-[40px] bg-black overflow-hidden flex flex-col shadow-2xl border border-white/5">
                    {/* Media Display */}
                    <div className="absolute inset-0 w-full h-full bg-black">
                        {isVideo ? (
                            <video
                                src={mediaUrl}
                                autoPlay
                                loop
                                muted={false}
                                playsInline
                                className="w-full h-full object-cover"
                            />
                        ) : (
                            <img
                                src={mediaUrl}
                                alt="Status"
                                className="w-full h-full object-cover"
                            />
                        )}
                    </div>

                    {/* Overlay Gradient */}
                    <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/80 to-transparent pointer-events-none z-10" />
                    <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-black/80 to-transparent pointer-events-none z-10" />

                    {/* Progress Bar */}
                    <div className="absolute top-6 left-6 right-6 flex gap-1.5 z-20">
                        <div className="flex-1 h-[2px] bg-white/20 rounded-full overflow-hidden">
                            {!paused && (
                                <motion.div
                                    initial={{ width: '0%' }}
                                    animate={{ width: '100%' }}
                                    transition={{ duration: isVideo ? 15 : 8, ease: "linear" }}
                                    className="h-full bg-white rounded-full"
                                />
                            )}
                            {paused && (
                                <div className="h-full bg-white rounded-full opacity-50" style={{ width: '40%' }} />
                            )}
                        </div>
                    </div>

                    {/* User Info & Actions */}
                    <div className="absolute top-12 left-6 right-6 flex items-center justify-between z-20">
                        <div className="flex items-center gap-3">
                            <button
                                onClick={(e) => { e.stopPropagation(); onClose(); }}
                                className="p-2 -ml-2 text-white/80 hover:text-white transition-colors"
                            >
                                <FaArrowLeft size={18} />
                            </button>
                            <img
                                src={status.user.avatar}
                                alt={status.user.name}
                                className="w-10 h-10 rounded-full border-2 border-emerald-500/30 object-cover shadow-lg"
                            />
                            <div>
                                <h3 className="text-white font-bold text-[15px] drop-shadow-md">{status.user.name}</h3>
                                <p className="text-white/60 text-[10px] uppercase font-bold tracking-widest drop-shadow-md">{status.timestamp}</p>
                            </div>
                        </div>

                        <button className="p-2 text-white/60 hover:text-white transition-colors">
                            <FaEllipsisV size={16} />
                        </button>
                    </div>

                    {/* Caption area */}
                    {status.caption && (
                        <div className="absolute bottom-24 left-6 right-6 z-20 text-center">
                            <p className="text-white text-base font-medium leading-relaxed drop-shadow-lg [text-shadow:_0_2px_4px_rgb(0_0_0_/_60%)]">
                                {status.caption}
                            </p>
                        </div>
                    )}

                    {/* Pause/Play Feedback Overlay */}
                    <AnimatePresence>
                        {paused && (
                            <motion.div
                                initial={{ opacity: 0, scale: 0.8 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.8 }}
                                className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none"
                            >
                                <div className="w-20 h-20 bg-black/40 backdrop-blur-md rounded-full flex items-center justify-center border border-white/10">
                                    <div className="flex gap-2">
                                        <div className="w-2.5 h-8 bg-white rounded-full shadow-lg"></div>
                                        <div className="w-2.5 h-8 bg-white rounded-full shadow-lg"></div>
                                    </div>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Reply Bar */}
                    <div className="absolute bottom-6 left-6 right-6 p-0 z-30">
                        <div className="flex gap-3 items-center">
                            <div className="flex-1 flex items-center bg-white/10 backdrop-blur-2xl rounded-2xl border border-white/20 overflow-hidden shadow-2xl transition-all focus-within:border-emerald-500/50">
                                <input
                                    type="text"
                                    placeholder="Type a reply..."
                                    value={replyText}
                                    onChange={(e) => setReplyText(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && handleReply()}
                                    onClick={(e) => e.stopPropagation()}
                                    className="flex-1 bg-transparent px-5 py-4 text-white placeholder-white/40 focus:outline-none text-sm font-medium"
                                />
                            </div>

                            <motion.button
                                whileTap={{ scale: 0.9 }}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setLiked(prev => !prev);
                                }}
                                className={`p-4 rounded-2xl transition-all ${liked ? 'bg-red-500 text-white shadow-lg shadow-red-500/40' : 'bg-white/10 text-white hover:bg-white/20'}`}
                            >
                                <FaHeart size={18} />
                            </motion.button>
                        </div>
                    </div>
                </div>
            </motion.div>
        </AnimatePresence>
    );
};

export default StatusViewer;
