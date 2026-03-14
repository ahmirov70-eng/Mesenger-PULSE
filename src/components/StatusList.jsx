import { useRef, useState, useEffect } from 'react';
import { motion, useScroll, useTransform, AnimatePresence } from 'framer-motion';
import { FaPlus, FaClock, FaCamera, FaPen, FaTimes, FaVideo, FaImage, FaPaperPlane } from 'react-icons/fa';
import { STATUSES as mockStatuses } from '../data/mockData';
import { translations } from '../data/translations';
import { supabase } from '../lib/supabase';

const CreateStatusModal = ({ onClose, onUpload, t, userProfile }) => {
    const [mediaType, setMediaType] = useState('image');
    const [mediaUrl, setMediaUrl] = useState('');
    const [caption, setCaption] = useState('');
    const [isUploading, setIsUploading] = useState(false);

    const handleSubmit = async () => {
        if (!mediaUrl.trim()) return;
        setIsUploading(true);
        try {
            const { error } = await supabase
                .from('stories')
                .insert({
                    user_id: userProfile.id,
                    media_url: mediaUrl,
                    media_type: mediaType,
                    caption: caption
                });
            if (error) throw error;
            onUpload();
            onClose();
        } catch (err) {
            console.error("Upload error:", err);
            alert("Error uploading status");
        } finally {
            setIsUploading(false);
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-md flex items-center justify-center p-4"
        >
            <div className="w-full max-w-md bg-[#161d24] rounded-3xl border border-white/10 overflow-hidden shadow-2xl">
                <div className="px-6 py-4 flex justify-between items-center border-b border-white/5">
                    <h2 className="text-lg font-bold text-white">New Status</h2>
                    <button onClick={onClose} className="p-2 text-gray-400 hover:text-white rounded-full hover:bg-white/5">
                        <FaTimes size={18} />
                    </button>
                </div>

                <div className="p-6 space-y-6">
                    <div className="flex gap-4 p-1 bg-white/5 rounded-2xl">
                        <button
                            onClick={() => setMediaType('image')}
                            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl transition-all ${mediaType === 'image' ? 'bg-emerald-500 text-dark-bg font-bold' : 'text-gray-400 hover:text-white'}`}
                        >
                            <FaImage /> Image
                        </button>
                        <button
                            onClick={() => setMediaType('video')}
                            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl transition-all ${mediaType === 'video' ? 'bg-emerald-500 text-dark-bg font-bold' : 'text-gray-400 hover:text-white'}`}
                        >
                            <FaVideo /> Video
                        </button>
                    </div>

                    <div className="space-y-4">
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest pl-1">Media URL</label>
                            <input
                                type="text"
                                placeholder="Paste image or video link..."
                                value={mediaUrl}
                                onChange={(e) => setMediaUrl(e.target.value)}
                                className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-3.5 text-white placeholder-gray-600 outline-none focus:border-emerald-500/50 transition-all font-medium"
                            />
                        </div>

                        {mediaUrl && (
                            <div className="aspect-[9/16] max-h-48 rounded-2xl overflow-hidden bg-black/40 border border-white/5">
                                {mediaType === 'image' ? (
                                    <img src={mediaUrl} className="w-full h-full object-cover" />
                                ) : (
                                    <video src={mediaUrl} className="w-full h-full object-cover" />
                                )}
                            </div>
                        )}

                        <div className="space-y-1.5">
                            <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest pl-1">Caption</label>
                            <textarea
                                placeholder="Write something..."
                                value={caption}
                                onChange={(e) => setCaption(e.target.value)}
                                className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-3 text-white placeholder-gray-600 outline-none focus:border-emerald-500/50 transition-all min-h-[80px] resize-none"
                            />
                        </div>
                    </div>
                </div>

                <div className="p-6 pt-0">
                    <button
                        disabled={!mediaUrl || isUploading}
                        onClick={handleSubmit}
                        className="w-full py-4 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 disabled:cursor-not-allowed text-dark-bg font-black rounded-2xl transition-all flex items-center justify-center gap-3 shadow-lg shadow-emerald-500/20"
                    >
                        {isUploading ? (
                            <div className="w-5 h-5 border-3 border-dark-bg/20 border-t-dark-bg rounded-full animate-spin"></div>
                        ) : (
                            <>
                                <FaPaperPlane /> Post Status
                            </>
                        )}
                    </button>
                </div>
            </div>
        </motion.div>
    );
};

const StatusList = ({ onSelectStatus, language, userProfile }) => {
    const t = translations[language] || translations.English;
    const containerRef = useRef(null);
    const { scrollY } = useScroll({ container: containerRef });
    const opacity = useTransform(scrollY, [0, 50], [1, 0.8]);

    const [showUpload, setShowUpload] = useState(false);
    const [dbStories, setDbStories] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    const fetchStories = async () => {
        try {
            const { data, error } = await supabase
                .from('stories')
                .select(`
                    id, 
                    user_id, 
                    media_url, 
                    media_type, 
                    caption, 
                    created_at,
                    user:profiles!user_id(id, username, full_name, avatar_url)
                `)
                .order('created_at', { ascending: false });

            if (error) throw error;

            const formatted = (data || []).map(s => ({
                id: s.id,
                user: {
                    id: s.user.id,
                    name: s.user.full_name || `@${s.user.username}`,
                    avatar: s.user.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${s.user.id}`
                },
                content: s.media_url,
                type: s.media_type,
                caption: s.caption,
                timestamp: new Date(s.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                isMe: s.user_id === userProfile?.id,
                viewed: false
            }));

            setDbStories(formatted);
        } catch (err) {
            console.error("Fetch stories error:", err);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchStories();

        const channel = supabase
            .channel('stories-sync')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'stories' }, () => {
                fetchStories();
            })
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, []);

    const myRecentStory = dbStories.find(s => s.isMe);
    const unviewedStatuses = dbStories.filter(s => !s.isMe && !s.viewed);
    const viewedStatuses = dbStories.filter(s => !s.isMe && s.viewed);

    return (
        <div className="flex-1 bg-dark-bg text-text-main h-full relative overflow-hidden flex flex-col">
            <AnimatePresence>
                {showUpload && (
                    <CreateStatusModal
                        t={t}
                        onClose={() => setShowUpload(false)}
                        onUpload={fetchStories}
                        userProfile={userProfile}
                    />
                )}
            </AnimatePresence>

            {/* Header */}
            <motion.div
                style={{ opacity }}
                className="px-4 py-3 flex justify-between items-center sticky top-0 z-20 bg-dark-bg border-b border-white/5 shadow-sm shrink-0"
            >
                <h1 className="text-xl font-bold bg-gradient-to-r from-emerald-400 to-teal-500 bg-clip-text text-transparent pl-2">
                    {t.updates}
                </h1>
                <div className="flex gap-2">
                    <button className="text-gray-400 hover:text-white transition-colors p-2 rounded-full hover:bg-white/5">
                        <FaClock size={14} />
                    </button>
                </div>
            </motion.div>

            {/* Main Content */}
            <div
                ref={containerRef}
                className="flex-1 overflow-y-auto scrollbar-hide px-2 pb-4"
            >
                {/* My Status */}
                <section className="pt-2">
                    <div
                        onClick={() => setShowUpload(true)}
                        className="flex items-center gap-4 group cursor-pointer hover:bg-white/[0.04] p-3 rounded-xl transition-all"
                    >
                        <div className="relative">
                            <div className="w-14 h-14 rounded-full border-2 border-dashed border-emerald-500/40 p-[2px]">
                                <img
                                    src={myRecentStory?.user.avatar || userProfile?.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${userProfile?.id}`}
                                    alt="My status"
                                    className="w-full h-full rounded-full object-cover shadow-lg"
                                />
                            </div>
                            <div className="absolute bottom-0 right-0 w-5 h-5 bg-emerald-500 rounded-full border-2 border-dark-bg flex items-center justify-center text-dark-bg shadow-lg shadow-emerald-500/30">
                                <FaPlus size={8} />
                            </div>
                        </div>

                        <div className="flex-1">
                            <h3 className="font-semibold text-[15px] text-text-main group-hover:text-emerald-400 transition-colors">My Status</h3>
                            <p className="text-xs text-text-dim mt-0.5">
                                {myRecentStory ? `Latest update: ${myRecentStory.timestamp}` : 'Tap to add status update'}
                            </p>
                        </div>

                        <div className="flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button className="p-2.5 bg-white/5 rounded-full hover:bg-emerald-500/10 text-gray-400 hover:text-emerald-400 transition-all">
                                <FaCamera size={12} />
                            </button>
                            <button className="p-2.5 bg-white/5 rounded-full hover:bg-emerald-500/10 text-gray-400 hover:text-emerald-400 transition-all">
                                <FaPen size={12} />
                            </button>
                        </div>
                    </div>
                </section>

                {/* Unviewed Updates */}
                {unviewedStatuses.length > 0 && (
                    <section className="pt-3">
                        <h2 className="px-3 text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-2">
                            Recent Updates
                        </h2>

                        <div className="space-y-0.5">
                            {unviewedStatuses.map((status, index) => (
                                <motion.div
                                    key={status.id}
                                    initial={{ opacity: 0, x: -20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: index * 0.08 }}
                                    onClick={() => onSelectStatus(status)}
                                    className="flex items-center gap-4 group cursor-pointer hover:bg-white/[0.04] p-3 rounded-xl transition-all"
                                >
                                    <div className="relative w-14 h-14 rounded-full p-[2px] bg-gradient-to-tr from-emerald-500 to-teal-400 shadow-lg shadow-emerald-500/10">
                                        <div className="bg-dark-bg w-full h-full rounded-full p-[2px]">
                                            <img
                                                src={status.user.avatar}
                                                alt={status.user.name}
                                                className="w-full h-full rounded-full object-cover"
                                            />
                                        </div>
                                    </div>

                                    <div className="flex-1">
                                        <h3 className="font-semibold text-[15px] text-text-main mb-0.5 group-hover:text-emerald-400 transition-colors">{status.user.name}</h3>
                                        <p className="text-xs text-text-dim font-medium">
                                            {status.timestamp}
                                        </p>
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    </section>
                )}

                {/* Viewed Updates */}
                {viewedStatuses.length > 0 && (
                    <section className="pt-4">
                        <h2 className="px-3 text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-2">
                            Viewed Updates
                        </h2>

                        <div className="space-y-0.5">
                            {viewedStatuses.map((status, index) => (
                                <motion.div
                                    key={status.id}
                                    initial={{ opacity: 0, x: -20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: index * 0.08 }}
                                    onClick={() => onSelectStatus(status)}
                                    className="flex items-center gap-4 group cursor-pointer hover:bg-white/[0.04] p-3 rounded-xl transition-all"
                                >
                                    <div className="relative w-14 h-14 rounded-full p-[2px] bg-gray-700/50">
                                        <div className="bg-dark-bg w-full h-full rounded-full p-[2px]">
                                            <img
                                                src={status.user.avatar}
                                                alt={status.user.name}
                                                className="w-full h-full rounded-full object-cover opacity-70"
                                            />
                                        </div>
                                    </div>

                                    <div className="flex-1">
                                        <h3 className="font-semibold text-[15px] text-gray-400 mb-0.5 group-hover:text-white transition-colors">{status.user.name}</h3>
                                        <p className="text-xs text-gray-600 font-medium">
                                            {status.timestamp}
                                        </p>
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    </section>
                )}

                {dbStories.length === 0 && !isLoading && (
                    <div className="flex flex-col items-center justify-center py-16 opacity-20">
                        <div className="w-16 h-16 border-2 border-dashed border-white rounded-full flex items-center justify-center mb-4">
                            <FaCamera size={24} />
                        </div>
                        <p className="text-xs font-bold uppercase tracking-widest text-white">No updates yet</p>
                    </div>
                )}

                {/* Channels Section Preview */}
                <section className="pt-6">
                    <div className="flex justify-between items-center px-3 mb-3">
                        <h2 className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
                            Channels
                        </h2>
                        <button className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider hover:text-emerald-300 transition-colors">
                            Find
                        </button>
                    </div>
                    <div className="bg-white/[0.03] rounded-2xl p-6 mx-2 border border-white/5 flex flex-col items-center text-center">
                        <div className="w-12 h-12 bg-emerald-500/10 rounded-full flex items-center justify-center mb-3">
                            <span className="text-2xl">📢</span>
                        </div>
                        <p className="text-sm text-gray-400 leading-relaxed">
                            Stay updated with news from<br />your favourite channels
                        </p>
                        <button className="mt-4 px-5 py-2 bg-emerald-500/10 text-emerald-400 text-xs font-bold uppercase tracking-wider rounded-full hover:bg-emerald-500/20 transition-all">
                            Explore Channels
                        </button>
                    </div>
                </section>
            </div>
        </div>
    );
};

export default StatusList;
