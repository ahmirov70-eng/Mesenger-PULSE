import { useRef, useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import clsx from 'clsx';
import {
    FaPhone, FaVideo, FaSearch, FaArrowLeft, FaEllipsisV, FaPaperPlane,
    FaMicrophone, FaSmile, FaPaperclip, FaChevronDown, FaTimes, FaBell,
    FaImage, FaLink, FaUsers, FaTrashAlt, FaBan, FaClock, FaGift,
    FaCheckSquare, FaShareAlt, FaVolumeMute, FaChevronRight, FaBellSlash, FaCheck, FaPlus
} from 'react-icons/fa';
import { CHAT_MESSAGES } from '../data/mockData';
import { translations } from '../data/translations';
import { supabase } from '../lib/supabase';

const ContactInfoPanel = ({ chat, onClose, t, members, onAddMember }) => (
    <motion.div
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        className="absolute inset-y-0 right-0 w-full sm:w-[340px] bg-[#161d24]/98 backdrop-blur-xl z-30 border-l border-white/5 flex flex-col overflow-y-auto scrollbar-hide"
    >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/5">
            <h3 className="text-white font-bold text-lg">{t.contact_info}</h3>
            <button onClick={onClose} className="p-2 text-gray-400 hover:text-white rounded-full hover:bg-white/5 transition-all">
                <FaTimes size={16} />
            </button>
        </div>

        {/* Avatar + Name */}
        <div className="flex flex-col items-center py-8 px-6">
            <div className="relative mb-4">
                <img
                    src={chat.user.avatar}
                    alt={chat.user.name}
                    className="w-28 h-28 rounded-full object-cover ring-4 ring-emerald-500/20 shadow-2xl shadow-emerald-500/10"
                />
                {!chat.isGroup && chat.online && (
                    <span className="absolute bottom-2 right-2 w-4 h-4 bg-emerald-500 border-3 border-[#161d24] rounded-full shadow-lg"></span>
                )}
            </div>
            <h2 className="text-2xl font-bold text-white mb-1 text-center">{chat.user.name}</h2>
            <p className="text-emerald-400/80 text-sm font-medium">
                {chat.isGroup ? `${members.length} members` : (chat.online ? t.online : `${t.last_seen} ${chat.time}`)}
            </p>
        </div>

        {/* Info Cards */}
        <div className="px-4 space-y-2">
            {chat.isGroup && (
                <div className="bg-white/5 rounded-xl p-4 border border-white/5">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                            <FaUsers size={14} className="text-emerald-400" />
                            <p className="text-[10px] text-gray-500 uppercase tracking-wider font-bold">{t.members}</p>
                        </div>
                        <button 
                            onClick={onAddMember}
                            className="p-1.5 bg-emerald-500/10 text-emerald-500 rounded-lg hover:bg-emerald-500 hover:text-dark-bg transition-all active:scale-95"
                        >
                            <FaPlus size={10} />
                        </button>
                    </div>
                    <div className="space-y-3">
                        {members.map((member, i) => (
                            <div key={i} className="flex items-center gap-3 group">
                                <img 
                                    src={member.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(member.full_name || member.username)}&background=random`} 
                                    className="w-8 h-8 rounded-full border border-white/10"
                                    alt=""
                                />
                                <div className="flex-1 min-w-0">
                                    <p className="text-white text-sm truncate font-medium">{member.full_name || `@${member.username}`}</p>
                                    <p className="text-[9px] text-gray-500 uppercase tracking-tighter">{member.role || 'Member'}</p>
                                </div>
                                {member.last_seen && (Date.now() - new Date(member.last_seen).getTime() < 120000) && (
                                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_5px_#10b981]" />
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {!chat.isGroup && (
                <div className="bg-white/5 rounded-xl p-4 border border-white/5">
                    <p className="text-[10px] text-gray-500 uppercase tracking-wider font-bold mb-1">Bio</p>
                    <p className="text-white text-sm">Living life one commit at a time 🚀</p>
                </div>
            )}

            {/* Quick Actions */}
            <div className="flex gap-2 pt-2">
                <button className="flex-1 flex flex-col items-center gap-2 py-4 bg-white/5 rounded-xl border border-white/5 hover:bg-white/10 transition-all group">
                    <FaBell size={16} className="text-gray-400 group-hover:text-emerald-400 transition-colors" />
                    <span className="text-[11px] text-gray-400 group-hover:text-white transition-colors">{t.mute}</span>
                </button>
                <button className="flex-1 flex flex-col items-center gap-2 py-4 bg-white/5 rounded-xl border border-white/5 hover:bg-white/10 transition-all group">
                    <FaImage size={16} className="text-gray-400 group-hover:text-emerald-400 transition-colors" />
                    <span className="text-[11px] text-gray-400 group-hover:text-white transition-colors">{t.media}</span>
                </button>
                <button className="flex-1 flex flex-col items-center gap-2 py-4 bg-white/5 rounded-xl border border-white/5 hover:bg-white/10 transition-all group">
                    <FaLink size={16} className="text-gray-400 group-hover:text-emerald-400 transition-colors" />
                    <span className="text-[11px] text-gray-400 group-hover:text-white transition-colors">{t.links}</span>
                </button>
            </div>

            {/* Shared Media Preview */}
            <div className="pt-2">
                <p className="text-[10px] text-gray-500 uppercase tracking-wider font-bold mb-3 px-1">{t.shared_media}</p>
                <div className="grid grid-cols-3 gap-1.5 rounded-xl overflow-hidden">
                    {[
                        'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=200&h=200&fit=crop',
                        'https://images.unsplash.com/photo-1493246507139-91e8fad9978e?w=200&h=200&fit=crop',
                        'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=200&h=200&fit=crop',
                        'https://images.unsplash.com/photo-1518837695005-2083093ee35b?w=200&h=200&fit=crop',
                        'https://images.unsplash.com/photo-1553877522-43269d4ea984?w=200&h=200&fit=crop',
                        'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=200&h=200&fit=crop',
                    ].map((src, i) => (
                        <img
                            key={i}
                            src={src}
                            alt="Shared media"
                            className="w-full aspect-square object-cover hover:opacity-80 cursor-pointer transition-opacity"
                        />
                    ))}
                </div>
            </div>
        </div>

        <div className="px-4 py-6 mt-auto">
            <button className="w-full py-3 text-red-400 text-sm font-medium hover:bg-red-500/10 rounded-xl transition-all border border-red-500/10">
                {chat.isGroup ? t.leave_group : t.block_user}
            </button>
        </div>
    </motion.div>
);

const AddMemberToGroupOverlay = ({ onClose, handleAdd, t }) => {
    const [search, setSearch] = useState('');
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const fetchUsers = async () => {
            if (search.length < 2) {
                setResults([]);
                return;
            }
            setLoading(true);
            try {
                const { data, error } = await supabase
                    .from('profiles')
                    .select('*')
                    .or(`username.ilike.%${search}%,full_name.ilike.%${search}%,email.eq.${search}`)
                    .limit(10);
                if (!error) setResults(data || []);
            } catch (e) {
                console.error(e);
            } finally {
                setLoading(false);
            }
        };
        const timer = setTimeout(fetchUsers, 400);
        return () => clearTimeout(timer);
    }, [search]);

    return (
        <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            className="absolute inset-0 z-[100] bg-dark-bg flex flex-col"
        >
            <div className="p-4 flex items-center gap-4 border-b border-white/5">
                <button onClick={onClose} className="p-2 text-gray-400 hover:text-white rounded-full">
                    <FaArrowLeft size={16} />
                </button>
                <h2 className="text-lg font-bold text-white">Add Participant</h2>
            </div>
            <div className="p-4">
                <input 
                    autoFocus
                    placeholder="Search by username or email..." 
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white outline-none focus:border-emerald-500 transition-all"
                />
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-2">
                {loading ? (
                    <div className="flex justify-center p-10"><div className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin"></div></div>
                ) : results.map(user => (
                    <button 
                        key={user.id}
                        onClick={() => handleAdd(user)}
                        className="w-full flex items-center gap-3 p-3 hover:bg-white/5 rounded-2xl transition-all text-left"
                    >
                        <img src={user.avatar_url || `https://ui-avatars.com/api/?name=${user.username}&background=random`} className="w-10 h-10 rounded-full" />
                        <div className="flex-1">
                            <p className="text-white font-bold text-sm">{user.full_name || `@${user.username}`}</p>
                            <p className="text-[10px] text-gray-500">{user.email}</p>
                        </div>
                        <FaPlus className="text-emerald-500" size={12} />
                    </button>
                ))}
            </div>
        </motion.div>
    );
};

const EMOJI_CATEGORIES = [
    {
        name: "Smileys",
        icon: "😊",
        emojis: ["😀", "😃", "😄", "😁", "😆", "😅", "😂", "🤣", "😊", "😇", "🙂", "🙃", "😉", "😌", "😍", "🥰", "😘", "😗", "😙", "😚", "😋", "😛", "😝", "😜", "🤪", "🤨", "🧐", "🤓", "😎", "🤩", "🥳", "😏", "😒", "😞", "😔", "😟", "😕", "🙁", "☹️", "😣", "😖", "😫", "😩", "🥺", "😢", "😭", "😤", "😠", "😡", "🤬", "🤯", "😳", "🥵", "🥶", "😱", "😨", "😰", "😥", "😓", "🤔", "🤭", "🤫", "🤥", "😶", "😐", "😑", "😬", "🙄", "😯", "😦", "😧", "😮", "😲", "🥱", "😴", "🤤", "😪", "😵", "🤐", "🥴", "🤢", "🤮", "🤧", "😷", "🤒", "🤕"]
    },
    {
        name: "Gestures",
        icon: "👋",
        emojis: ["👋", "🤚", "🖐️", "✋", "🖖", "👌", "🤌", "🤏", "✌️", "🤞", "🤟", "🤘", "🤙", "👈", "👉", "👆", "🖕", "👇", "☝️", "👍", "👎", "✊", "👊", "🤛", "🤜", "👏", "🙌", "👐", "🤲", "🤝", "🙏", "✍️", "💅", "🤳", "💪"]
    },
    {
        name: "Hearts",
        icon: "❤️",
        emojis: ["❤️", "🧡", "💛", "💚", "💙", "💜", "🖤", "🤍", "🤎", "💔", "❣️", "💕", "💞", "💓", "💗", "💖", "💘", "💝", "💟", "✨", "🌟", "💫", "🔥", "💥", "💢", "💦", "💨", "🕳️", "💣", "💬", "👁️‍🗨️", "🗨️", "🗯️", "💭", "💤"]
    },
    {
        name: "Animals",
        icon: "🐶",
        emojis: ["🐶", "🐱", "🐭", "🐹", "🐰", "🦊", "🐻", "🐼", "🐨", "🐯", "🦁", "🐮", "🐷", "🐽", "🐸", "🐵", "🙈", "🙉", "🙊", "🐒", "🐔", "🐧", "🐦", "🐤", "🐣", "🐥", "🦆", "🦅", "🦉", "🦇", "🐺", "🐗", "🐴", "🦄", "🐝", "🐛", "🦋", "🐌", "🐞", "🐜", "🕷️", "🐢", "🐍", "🦎", "🦖", "🦕", "🐙", "🦑", "🦐", "🦞", "🦀", "🐡", "🐠", "🐟", "🐬", "🐳", "🐋", "🦈", "🐊", "🐅", "🐆", "🦓", "🦍", "🐘", "🦛", "🦏", "🐪", "🐫", "🦒", "🦘", "🐃", "🐂", "🐄", "🐎", "🐖", "🐏", "🐑", "🐐", "🦌", "🐕", "🐈", "🐓", "🦃", "🦚", "🦜", "🕊️", "🐇", "🦝", "🦨", "🦡", "🦦", "🦥", "🐁", "🐀", "🐿️", "🦔"]
    },
    {
        name: "Food",
        icon: "🍎",
        emojis: ["🍏", "🍎", "🍐", "🍊", "🍋", "🍌", "🍉", "🍇", "🍓", "🫐", "🍈", "🍒", "🍑", "🥭", "🍍", "🥥", "🥝", "🍅", "🍆", "🥑", "🥦", "🥬", "🥒", "🌶️", "🌽", "🥕", "🧄", "🧅", "🥔", "🍠", "🥐", "🥯", "🍞", "🥖", "🥨", "🧀", "🥚", "🍳", "🧈", "🥞", "🧇", "🥓", "🥩", "🍗", "🍖", "🦴", "🌭", "🍔", "🍟", "🍕", "🫓", "🥪", "🥙", "🧆", "🌮", "🌯", "🥗", "🥘", "🍝", "🍜", "🍲", "🍛", "🍣", "🍱", "🥟", "🦪", "🍤", "🍙", "🍚", "🍘", "🍥", "🍢", "🧆", "🍧", "🍨", "🍦", "🥧", "🧁", "🍰", "🎂", "🍮", "🍭", "🍬", "🍫", "🍿", "🍩", "🍪", "🌰", "🥜", "🍯", "🥛", "🍼", "☕", "🍵", "🧃", "🥤", "🧋", "🍶", "🍺", "🍻", "🥂", "🍷", "🥃", "🍸", "🍹", "🧉", "🍾", "🧊"]
    }
];

const EmojiPicker = ({ onSelect, onClose }) => {
    const [activeTab, setActiveTab] = useState(EMOJI_CATEGORIES[0].name);

    return (
        <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            className="absolute bottom-full mb-3 left-0 w-80 bg-dark-card/95 backdrop-blur-2xl border border-white/10 rounded-3xl shadow-2xl overflow-hidden z-50 origin-bottom-left"
        >
            {/* Tabs */}
            <div className="flex border-b border-white/5 bg-white/5">
                {EMOJI_CATEGORIES.map(cat => (
                    <button
                        key={cat.name}
                        onClick={() => setActiveTab(cat.name)}
                        className={clsx(
                            "flex-1 py-3 text-lg transition-all relative",
                            activeTab === cat.name ? "bg-white/5 opacity-100" : "opacity-40 hover:opacity-70"
                        )}
                    >
                        {cat.icon}
                        {activeTab === cat.name && (
                            <motion.div layoutId="emoji-tab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-emerald-500" />
                        )}
                    </button>
                ))}
            </div>

            {/* Emoji Grid */}
            <div className="h-64 overflow-y-auto p-3 scrollbar-hide grid grid-cols-8 gap-1">
                {EMOJI_CATEGORIES.find(c => c.name === activeTab).emojis.map((emoji, idx) => (
                    <button
                        key={idx}
                        onClick={() => onSelect(emoji)}
                        className="text-2xl p-1.5 hover:bg-white/10 rounded-xl transition-all active:scale-90"
                    >
                        {emoji}
                    </button>
                ))}
            </div>
        </motion.div>
    );
};

const TypingIndicator = () => (
    <div className="flex items-center gap-1.5 px-4 py-3 bg-dark-card border border-white/5 rounded-2xl rounded-tl-sm w-fit shadow-xl">
        <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
        <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
        <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce"></span>
    </div>
);

const ChatWindow = ({ chat, currentUserId, userProfile, onBack, onStartCall, language, onDeleteChat, onHideChat, isGhostMode }) => {
    const t = translations[language] || translations.English;
    const [inputText, setInputText] = useState('');
    const containerRef = useRef(null);
    const [messages, setMessages] = useState([]);
    const [showScrollBtn, setShowScrollBtn] = useState(false);
    const [showContactInfo, setShowContactInfo] = useState(false);
    const [isTyping, setIsTyping] = useState(false);
    const [searchOpen, setSearchOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [menuOpen, setMenuOpen] = useState(false);
    const [autoDeleteOpen, setAutoDeleteOpen] = useState(false);
    const [showClearModal, setShowClearModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const [showAddMember, setShowAddMember] = useState(false);
    const [groupMembers, setGroupMembers] = useState([]);
    const [isMuted, setIsMuted] = useState(false);
    const [rtStatus, setRtStatus] = useState('connecting');
    const [companionProfile, setCompanionProfile] = useState(chat.user);
    const menuRef = useRef(null);
    const channelRef = useRef(null);

    const fetchGroupMembers = async () => {
        if (!chat.id || !chat.isGroup) return;
        try {
            const { data, error } = await supabase
                .from('conversation_members')
                .select('role, profiles(id, username, full_name, avatar_url, last_seen)')
                .eq('conversation_id', chat.id);
            if (!error) {
                const formatted = data.map(m => ({
                    role: m.role,
                    ...m.profiles
                }));
                setGroupMembers(formatted);
            }
        } catch (e) { console.error(e); }
    };

    // Calculate online status
    const isCompanionOnline = companionProfile?.last_seen
        ? (Date.now() - new Date(companionProfile.last_seen).getTime()) < 120000
        : false;

    const companionLastSeenStr = companionProfile?.last_seen
        ? new Date(companionProfile.last_seen).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        : chat.time;

    // Load messages for this specific chat
    useEffect(() => {
        if (!chat?.id) return;

        // Очищаем сообщения только если мы реально сменили собеседника
        // Это предотвращает "исчезновение" сообщений при обновлении списка чатов
        setMessages(prev => {
            if (prev.length > 0 && prev[0].conversation_id === chat.id) return prev;
            return [];
        });

        setIsTyping(false);

        // Function to mark messages as read
        const markAsRead = async () => {
            const uId = String(currentUserId || '').toLowerCase();
            const cId = chat?.id;
            if (!uId || !cId || !chat.isDb) return;

            try {
                const { error } = await supabase
                    .from('messages')
                    .update({ is_read: true })
                    .eq('conversation_id', cId)
                    .neq('sender_id', uId)
                    .eq('is_read', false);

                if (error) console.error("Read receipt update failed:", error);
            } catch (err) {
                console.error("Critical error in markAsRead:", err);
            }
        };

        const handleFocusMark = () => {
            if (document.visibilityState === 'visible') markAsRead();
        };

        // Function to fetch messages
        const fetchMessages = async () => {
            if (chat.isDb) {
                const { data, error } = await supabase
                    .from('messages')
                    .select('*')
                    .eq('conversation_id', chat.id)
                    .order('created_at', { ascending: true });

                if (data) {
                    const uId = String(currentUserId || '').toLowerCase();
                    const formatted = data.map(m => {
                        const isMe = String(m.sender_id).toLowerCase() === uId;
                        return {
                            id: m.id,
                            sender: isMe ? 'me' : 'them',
                            text: m.text,
                            timestamp: new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                            isMe: isMe,
                            status: m.is_read ? 'read' : 'sent',
                            conversation_id: chat.id
                        };
                    });
                    setMessages(formatted);
                    setTimeout(markAsRead, 200);
                }
                if (chat.isGroup) fetchGroupMembers();
            }
        };

        const handleIncomingMessage = (m, source) => {
            if (!m) return;

            // Логируем ВООБЩЕ ВСЕ входящие данные для отладки
            console.log(`%c [RECV via ${source.toUpperCase()}]:`, "color: #10b981; font-weight: bold;", m);

            // Если в сообщении нет ID чата, и мы сейчас в чате — пробуем обработать как текущий
            const mConvId = m.conversation_id ? String(m.conversation_id).toLowerCase() : null;
            const currentChatId = String(chat.id).toLowerCase();

            if (mConvId && mConvId !== currentChatId) {
                // Если ID не совпали, игнорируем (сообщение для другого окна)
                return;
            }

            const uId = String(currentUserId || '').toLowerCase();
            const sId = String(m.sender_id || '').toLowerCase();
            const isMe = sId === uId;

            const newMessage = {
                id: m.id || `temp-${Date.now()}`,
                sender: isMe ? 'me' : 'them',
                text: m.text || '...',
                timestamp: new Date(m.created_at || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                isMe: isMe,
                status: m.is_read ? 'read' : 'sent',
                conversation_id: chat.id // Принудительно привязываем к текущему чату
            };

            setMessages(prev => {
                // Если сообщение уже есть - обновляем его
                const exists = prev.some(msg => String(msg.id) === String(m.id));
                if (exists) {
                    return prev.map(msg => String(msg.id) === String(m.id) ? newMessage : msg);
                }

                // Если это НАШЕ сообщение (isMe), ищем временное и заменяем
                if (isMe) {
                    const tempIndex = prev.findIndex(msg => msg.text === m.text && (msg.status === 'sending' || String(msg.id).startsWith('temp-')));
                    if (tempIndex !== -1) {
                        const next = [...prev];
                        next[tempIndex] = newMessage;
                        return next;
                    }
                }

                // Добавляем новое сообщение
                return [...prev, newMessage];
            });

            if (!isMe) markAsRead();
        };

        if (chat.isDb) {
            window.addEventListener('visibilitychange', handleFocusMark);
            window.addEventListener('focus', handleFocusMark);
            fetchMessages();

            const roomChannelId = `chat-room-${chat.id}`;
            channelRef.current = supabase
                .channel(roomChannelId)
                .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, (payload) => handleIncomingMessage(payload.new, 'postgres'))
                .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'messages' }, (payload) => {
                    const m = payload.new;
                    if (m) setMessages(prev => prev.map(msg => String(msg.id) === String(m.id) ? { ...msg, status: m.is_read ? 'read' : 'sent' } : msg));
                })
                .subscribe((status) => {
                    setRtStatus(status === 'SUBSCRIBED' ? 'connected' : 'error');
                });
        } else {
            const messagesKey = currentUserId ? `pulse_virtual_messages_${currentUserId}` : 'pulse_virtual_messages_anon';
            const savedMessagesMap = JSON.parse(localStorage.getItem(messagesKey) || '{}');
            const localMsgs = savedMessagesMap[chat.id] || [];
            if (localMsgs.length === 0 && CHAT_MESSAGES[chat.id]) setMessages(CHAT_MESSAGES[chat.id]);
            else setMessages(localMsgs);
        }

        setShowContactInfo(false);
        setSearchOpen(false);
        setSearchQuery('');
        setMenuOpen(false);
        setAutoDeleteOpen(false);

        return () => {
            if (channelRef.current) supabase.removeChannel(channelRef.current);
            window.removeEventListener('visibilitychange', handleFocusMark);
            window.removeEventListener('focus', handleFocusMark);
        };
    }, [chat.id, chat.isDb, currentUserId]);

    // Auto scroll to bottom when messages change
    useEffect(() => {
        if (containerRef.current) {
            containerRef.current.scrollTop = containerRef.current.scrollHeight;
        }
    }, [messages, chat]);

    // Handle scroll to show/hide scroll-to-bottom button
    const handleScroll = useCallback(() => {
        if (containerRef.current) {
            const { scrollTop, scrollHeight, clientHeight } = containerRef.current;
            setShowScrollBtn(scrollHeight - scrollTop - clientHeight > 100);
        }
    }, []);

    const scrollToBottom = () => {
        if (containerRef.current) {
            containerRef.current.scrollTo({ top: containerRef.current.scrollHeight, behavior: 'smooth' });
        }
    };

    const handleAddMember = async (user) => {
        try {
            const { error } = await supabase
                .from('conversation_members')
                .insert({
                    conversation_id: chat.id,
                    user_id: user.id,
                    role: 'member'
                });
            if (error) throw error;
            setShowAddMember(false);
            fetchGroupMembers();
            
            // Send system message
            await supabase.from('messages').insert({
                conversation_id: chat.id,
                sender_id: currentUserId,
                text: `добавил участника ${user.full_name || `@${user.username}`}`,
                is_read: false
            });

        } catch (e) {
            alert(e.message);
        }
    };

    const handleSendMessage = async () => {
        if (!inputText.trim()) return;

        const textToSend = inputText.trim();
        const tempId = 'temp-' + Date.now();
        const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

        if (chat.isDb) {
            // 1. Оптимистичное обновление
            const tempMsg = {
                id: tempId,
                sender: 'me',
                text: textToSend,
                timestamp: timestamp,
                isMe: true,
                status: 'sending'
            };

            setMessages(prev => [...prev, tempMsg]);
            setInputText('');

            try {
                // 2. Отправка в базу
                const { data, error } = await supabase
                    .from('messages')
                    .insert({
                        conversation_id: String(chat.id),
                        sender_id: String(currentUserId),
                        text: textToSend,
                        is_read: false
                    })
                    .select()
                    .single();

                if (error) throw error;

                // 3. Если дошли сюда - значит сообщение точно в базе!
                if (data) {
                    setMessages(prev => prev.map(m => m.id === tempId ? {
                        ...m,
                        id: data.id,
                        status: 'sent'
                    } : m));

                    // Обновляем список чатов "тихо"
                    supabase.from('conversations').update({
                        last_message: textToSend,
                        last_message_time: new Date().toISOString()
                    }).eq('id', chat.id).then();
                }
            } catch (err) {
                console.error("Critical Send Error:", err);
                setMessages(prev => prev.filter(m => m.id !== tempId));
                setInputText(textToSend);
                alert("Ошибка: " + (err.message || "Не удалось сохранить в БД"));
            }
        } else {
            const newMessage = {
                id: Date.now(),
                sender: 'me',
                text: textToSend,
                timestamp: timestamp,
                isMe: true,
                status: 'sent'
            };

            const updatedMessages = [...messages, newMessage];
            setMessages(updatedMessages);
            setInputText('');

            // Save to LocalStorage immediately
            const saveToLocal = (msgs) => {
                const messagesKey = currentUserId ? `pulse_virtual_messages_${currentUserId}` : 'pulse_virtual_messages_anon';
                const savedMessagesMap = JSON.parse(localStorage.getItem(messagesKey) || '{}');
                savedMessagesMap[chat.id] = msgs;
                localStorage.setItem(messagesKey, JSON.stringify(savedMessagesMap));
            };
            saveToLocal(updatedMessages);

            // Simulate typing response
            setIsTyping(true);
            setTimeout(() => {
                setIsTyping(false);
                const replies = [
                    "That sounds great! 😊",
                    "Got it, thanks!",
                    "I'll get back to you on that.",
                    "Interesting, tell me more!",
                    "Sure thing! 👍",
                    "Haha, love that! 😂",
                    "Let me think about it...",
                    "Perfect! 💯",
                ];
                const reply = {
                    id: Date.now() + 1,
                    sender: chat.user.name,
                    text: replies[Math.floor(Math.random() * replies.length)],
                    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                    isMe: false,
                    status: 'read'
                };

                setMessages(prev => {
                    const next = [...prev, reply];
                    saveToLocal(next);
                    return next;
                });
            }, 1500 + Math.random() * 1000);
        }
    };

    const handleClearHistory = async () => {
        if (!chat?.id) return;

        try {
            if (chat.isDb) {
                const { error } = await supabase
                    .from('messages')
                    .delete()
                    .eq('conversation_id', chat.id);

                if (error) throw error;

                await supabase
                    .from('conversations')
                    .update({ last_message: '', last_message_time: null })
                    .eq('id', chat.id);
            } else {
                const messagesKey = currentUserId ? `pulse_virtual_messages_${currentUserId}` : 'pulse_virtual_messages_anon';
                const savedMessagesMap = JSON.parse(localStorage.getItem(messagesKey) || '{}');
                savedMessagesMap[chat.id] = [];
                localStorage.setItem(messagesKey, JSON.stringify(savedMessagesMap));
            }

            setMessages([]);
            setShowClearModal(false);
            setMenuOpen(false);
        } catch (err) {
            console.error("Error clearing history:", err);
            alert("Failed to clear history.");
        }
    };

    // Filter messages by search
    const filteredMessages = searchQuery
        ? messages.filter(msg => msg.text.toLowerCase().includes(searchQuery.toLowerCase()))
        : messages;

    return (
        <div className="flex-1 flex flex-col h-full bg-dark-bg relative border-l border-white/5 overflow-hidden">

            {/* BACKGROUND PATTERN (Telegram Style) */}
            <div className="chat-bg-pattern absolute inset-0 opacity-[0.03] pointer-events-none bg-[url('https://www.transparenttextures.com/patterns/dark-matter.png')] z-0"></div>
            <div className="chat-bg-gradient absolute inset-0 pointer-events-none z-0"></div>

            {/* Header */}
            <div className="px-5 py-3 flex items-center justify-between sticky top-0 z-20 bg-dark-card/90 backdrop-blur-xl border-b border-white/5 shadow-lg">
                <div className="flex items-center gap-3">
                    <button onClick={onBack} className="md:hidden p-2 -ml-2 text-gray-400 hover:text-white rounded-full transition-colors">
                        <FaArrowLeft size={18} />
                    </button>

                    <div
                        className="flex items-center gap-3 cursor-pointer group"
                        onClick={() => setShowContactInfo(prev => !prev)}
                    >
                        <div className="relative">
                            <img
                                src={chat.user.avatar}
                                alt={chat.user.name}
                                className="w-10 h-10 rounded-full object-cover ring-1 ring-white/10 group-hover:ring-emerald-500/50 transition-all"
                            />
                            {!isGhostMode && chat.online && (
                                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 border-2 border-[#161d24] rounded-full shadow-lg"></span>
                            )}
                        </div>
                        <div className="flex flex-col">
                            <h3 className="font-bold text-white text-base leading-tight group-hover:text-emerald-400 transition-colors flex items-center gap-2">
                                {chat.user.name}
                                <div
                                    title={rtStatus === 'connected' ? 'Connected' : 'Connecting...'}
                                    className={`w-1.5 h-1.5 rounded-full ${rtStatus === 'connected' ? 'bg-emerald-500 shadow-[0_0_5px_#10b981]' : 'bg-red-500 animate-pulse'}`}
                                />
                            </h3>
                            <AnimatePresence mode="wait">
                                {isTyping ? (
                                    <motion.p
                                        key="typing"
                                        initial={{ opacity: 0, y: 5 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -5 }}
                                        className="text-[11px] text-emerald-400 font-medium"
                                    >
                                        {t.typing}
                                    </motion.p>
                                ) : (
                                    <motion.p
                                        key="status"
                                        initial={{ opacity: 0, y: 5 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -5 }}
                                        className="text-[11px] text-emerald-400/80 font-medium"
                                    >
                                        {!isGhostMode && isCompanionOnline ? t.online : `${t.last_seen} ${companionLastSeenStr}`}
                                    </motion.p>
                                )}
                            </AnimatePresence>
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-1 text-gray-400">
                    <button
                        onClick={() => { setSearchOpen(prev => !prev); setSearchQuery(''); }}
                        className={`p-2.5 rounded-full transition-all ${searchOpen ? 'bg-emerald-500/10 text-emerald-400' : 'hover:bg-white/5 text-gray-400 hover:text-emerald-400'}`}
                    >
                        {searchOpen ? <FaTimes size={16} /> : <FaSearch size={16} />}
                    </button>
                    {!chat.isGroup && (
                        <>
                        </>
                    )}
                    {/* Menu Button + Dropdown */}
                    <div className="relative" ref={menuRef}>
                        <button
                            onClick={() => { setMenuOpen(prev => !prev); setAutoDeleteOpen(false); }}
                            className={`p-2.5 rounded-full transition-all ${menuOpen ? 'bg-white/10 text-white' : 'hover:bg-white/5 text-gray-400 hover:text-white'}`}
                        >
                            <FaEllipsisV size={16} />
                        </button>

                        <AnimatePresence>
                            {menuOpen && (
                                <>
                                    {/* Backdrop */}
                                    <div
                                        className="fixed inset-0 z-30"
                                        onClick={() => { setMenuOpen(false); setAutoDeleteOpen(false); }}
                                    />

                                    <motion.div
                                        initial={{ opacity: 0, scale: 0.9, y: -5 }}
                                        animate={{ opacity: 1, scale: 1, y: 0 }}
                                        exit={{ opacity: 0, scale: 0.9, y: -5 }}
                                        transition={{ duration: 0.15 }}
                                        className="absolute right-0 top-full mt-2 w-56 bg-[#1c242c] rounded-2xl border border-white/10 shadow-2xl shadow-black/50 z-40 overflow-hidden py-1.5"
                                    >
                                        {/* Auto-delete */}
                                        <div className="relative">
                                            <button
                                                onClick={() => setAutoDeleteOpen(prev => !prev)}
                                                className="w-full flex items-center justify-between px-4 py-2.5 hover:bg-white/5 transition-all text-left group"
                                            >
                                                <div className="flex items-center gap-3">
                                                    <FaClock size={14} className="text-gray-400 group-hover:text-emerald-400 transition-colors" />
                                                    <span className="text-sm text-gray-200 group-hover:text-white transition-colors">{t.auto_delete}</span>
                                                </div>
                                                <FaChevronRight size={10} className={`text-gray-500 transition-transform ${autoDeleteOpen ? 'rotate-90' : ''}`} />
                                            </button>

                                            {/* Auto-delete submenu */}
                                            <AnimatePresence>
                                                {autoDeleteOpen && (
                                                    <motion.div
                                                        initial={{ height: 0, opacity: 0 }}
                                                        animate={{ height: 'auto', opacity: 1 }}
                                                        exit={{ height: 0, opacity: 0 }}
                                                        transition={{ duration: 0.15 }}
                                                        className="overflow-hidden border-t border-white/5 bg-white/[0.02]"
                                                    >
                                                        {[
                                                            { icon: '⏸', label: 'Never' },
                                                            { icon: '1d', label: '1 day' },
                                                            { icon: '1w', label: '1 week' },
                                                            { icon: '1m', label: '1 month' },
                                                            { icon: '⚙', label: 'Other' },
                                                        ].map((opt, i) => (
                                                            <button
                                                                key={i}
                                                                onClick={() => { setAutoDeleteOpen(false); setMenuOpen(false); }}
                                                                className="w-full flex items-center gap-3 px-6 py-2.5 hover:bg-white/5 transition-all text-left group"
                                                            >
                                                                <span className="w-5 text-center text-xs text-gray-500 font-bold group-hover:text-emerald-400 transition-colors">{opt.icon}</span>
                                                                <span className="text-sm text-gray-300 group-hover:text-white transition-colors">{opt.label}</span>
                                                            </button>
                                                        ))}
                                                    </motion.div>
                                                )}
                                            </AnimatePresence>
                                        </div>

                                        {/* Mute */}
                                        <button
                                            onClick={() => { setIsMuted(prev => !prev); setMenuOpen(false); }}
                                            className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-white/5 transition-all text-left group"
                                        >
                                            {isMuted
                                                ? <FaBell size={14} className="text-gray-400 group-hover:text-emerald-400 transition-colors" />
                                                : <FaBellSlash size={14} className="text-gray-400 group-hover:text-emerald-400 transition-colors" />
                                            }
                                            <span className="text-sm text-gray-200 group-hover:text-white transition-colors">
                                                {isMuted ? t.unmute : t.mute}
                                            </span>
                                        </button>


                                        {/* Divider */}
                                        <div className="my-1 border-t border-white/5" />

                                        {/* Select Messages */}
                                        <button
                                            onClick={() => setMenuOpen(false)}
                                            className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-white/5 transition-all text-left group"
                                        >
                                            <FaCheckSquare size={14} className="text-gray-400 group-hover:text-emerald-400 transition-colors" />
                                            <span className="text-sm text-gray-200 group-hover:text-white transition-colors">Select Messages</span>
                                        </button>

                                        {/* Share contact */}
                                        {!chat.isGroup && (
                                            <button
                                                onClick={() => setMenuOpen(false)}
                                                className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-white/5 transition-all text-left group"
                                            >
                                                <FaShareAlt size={14} className="text-gray-400 group-hover:text-emerald-400 transition-colors" />
                                                <span className="text-sm text-gray-200 group-hover:text-white transition-colors">Share Contact</span>
                                            </button>
                                        )}

                                        {/* Send a Gift */}
                                        <button
                                            onClick={() => setMenuOpen(false)}
                                            className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-white/5 transition-all text-left group"
                                        >
                                            <FaGift size={14} className="text-gray-400 group-hover:text-violet-400 transition-colors" />
                                            <span className="text-sm text-gray-200 group-hover:text-white transition-colors">Send a Gift</span>
                                        </button>

                                        {/* Divider */}
                                        <div className="my-1 border-t border-white/5" />

                                        {/* Block user / Leave group */}
                                        <button
                                            onClick={() => setMenuOpen(false)}
                                            className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-white/5 transition-all text-left group"
                                        >
                                            <FaBan size={14} className="text-gray-400 group-hover:text-red-400 transition-colors" />
                                            <span className="text-sm text-gray-200 group-hover:text-red-400 transition-colors">
                                                {chat.isGroup ? 'Leave Group' : 'Block User'}
                                            </span>
                                        </button>

                                        {/* Clear history */}
                                        <button
                                            onClick={() => { setShowClearModal(true); setMenuOpen(false); }}
                                            className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-red-500/10 transition-all text-left group"
                                        >
                                            <FaTrashAlt size={14} className="text-red-400" />
                                            <span className="text-sm text-red-400 font-medium">{t.clear_history}</span>
                                        </button>

                                        {/* Hide Chat */}
                                        <button
                                            onClick={() => { onHideChat(chat.id); setMenuOpen(false); }}
                                            className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-white/5 transition-all text-left group"
                                        >
                                            <FaClock size={14} className="text-gray-400 group-hover:text-emerald-400 transition-colors" />
                                            <span className="text-sm text-gray-200 group-hover:text-white transition-colors">{t.hide_chat}</span>
                                        </button>

                                        {/* Delete chat (for now just closes) */}
                                        <button
                                            onClick={() => { setShowDeleteModal(true); setMenuOpen(false); }}
                                            className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-red-500/10 transition-all text-left group"
                                        >
                                            <FaBan size={14} className="text-red-400" />
                                            <span className="text-sm text-red-400 font-medium">{t.delete_chat}</span>
                                        </button>
                                    </motion.div>
                                </>
                            )}
                        </AnimatePresence>
                    </div>
                </div>
            </div>

            {/* Search Bar */}
            <AnimatePresence>
                {searchOpen && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden z-20 relative"
                    >
                        <div className="px-5 py-2 bg-[#161d24]/90 backdrop-blur-xl border-b border-white/5">
                            <input
                                autoFocus
                                type="text"
                                placeholder={t.search_convo}
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full bg-white/5 border border-white/5 rounded-xl px-4 py-2.5 text-white placeholder-gray-500 text-sm focus:outline-none focus:border-emerald-500/30 transition-all"
                            />
                            {searchQuery && (
                                <p className="text-[11px] text-gray-500 mt-1.5 px-1">
                                    {filteredMessages.length} {t.messages_found}
                                </p>
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Messages Area */}
            <div
                ref={containerRef}
                onScroll={handleScroll}
                className="flex-1 overflow-y-auto p-4 md:px-8 space-y-2 pb-24 scrollbar-hide relative z-10"
            >
                <div className="flex justify-center my-4">
                    <span className="bg-black/30 backdrop-blur-md text-white/50 text-[11px] px-3 py-1 rounded-full uppercase tracking-widest font-bold border border-white/5">
                        {t.today}
                    </span>
                </div>

                <AnimatePresence initial={false}>
                    {filteredMessages.map((msg, index) => {
                        const isPrevFromSame = index > 0 && filteredMessages[index - 1].isMe === msg.isMe;
                        const highlight = searchQuery && msg.text.toLowerCase().includes(searchQuery.toLowerCase());

                        return (
                            <motion.div
                                key={msg.id}
                                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                transition={{ duration: 0.2 }}
                                className={`flex ${msg.isMe ? 'justify-end' : 'justify-start'} ${isPrevFromSame ? 'mt-0.5' : 'mt-3'}`}
                            >
                                <div
                                    className={`relative max-w-[85%] md:max-w-[70%] px-3.5 py-2 shadow-xl ${highlight ? 'ring-2 ring-yellow-400/50' : ''} ${msg.isMe
                                        ? 'bg-emerald-600 text-white rounded-2xl rounded-tr-sm'
                                        : 'bg-dark-card text-text-main rounded-2xl rounded-tl-sm border border-white/5'
                                        }`}
                                >
                                    {/* Sender Name for Groups */}
                                    {chat.isGroup && !msg.isMe && !isPrevFromSame && (
                                        <p className="text-[11px] font-bold text-emerald-400 mb-0.5">{msg.sender}</p>
                                    )}

                                    <div className="flex flex-col">
                                        {msg.file_url ? (
                                            <div className="space-y-2">
                                                {msg.file_type?.startsWith('image/') ? (
                                                    <img 
                                                        src={msg.file_url} 
                                                        alt="attachment" 
                                                        className="max-w-full rounded-lg border border-white/10 hover:opacity-90 transition-opacity cursor-pointer"
                                                        onClick={() => window.open(msg.file_url, '_blank')}
                                                    />
                                                ) : (
                                                    <a 
                                                        href={msg.file_url} 
                                                        download={msg.file_name}
                                                        className="flex items-center gap-3 bg-black/20 p-3 rounded-xl hover:bg-black/30 transition-all border border-white/5"
                                                    >
                                                        <div className="p-2 bg-emerald-500/20 rounded-lg text-emerald-400">
                                                            <FaPaperclip size={14} />
                                                        </div>
                                                        <div className="flex-1 min-w-0">
                                                            <p className="text-xs font-bold text-white truncate">{msg.file_name}</p>
                                                            <p className="text-[10px] text-white/50 uppercase">{msg.file_type?.split('/')[1] || 'FILE'}</p>
                                                        </div>
                                                    </a>
                                                )}
                                                {msg.text && msg.text !== '[Image]' && <p className="text-[14.5px] leading-[1.4] break-words">{msg.text}</p>}
                                            </div>
                                        ) : (
                                            <p className="text-[14.5px] leading-[1.4] break-words">{msg.text}</p>
                                        )}
                                        <div className="flex items-center justify-end gap-1 mt-1 opacity-60">
                                            <span className="text-[10px] uppercase font-bold tracking-tighter">
                                                {msg.timestamp}
                                            </span>
                                            {msg.isMe && (
                                                <div className="flex items-center -ml-0.5">
                                                    {msg.status === 'sending' ? (
                                                        <FaClock size={8} className="text-white/40 animate-pulse" />
                                                    ) : msg.status === 'read' ? (
                                                        <div className="flex -space-x-1">
                                                            <FaCheck size={9} className="text-cyan-300" />
                                                            <FaCheck size={9} className="text-cyan-300" />
                                                        </div>
                                                    ) : (
                                                        <FaCheck size={9} className="text-white/40" />
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* Bubble Tail */}
                                    {!isPrevFromSame && (
                                        <div className={`absolute top-0 w-2 h-2 ${msg.isMe
                                            ? 'right-[-4px] bg-emerald-600 rounded-bl-full'
                                            : 'left-[-4px] bg-[#1c242c] rounded-br-full border-l border-white/5'
                                            }`} style={{ clipPath: 'polygon(0 0, 100% 0, 100% 100%)' }}></div>
                                    )}
                                </div>
                            </motion.div>
                        );
                    })}
                </AnimatePresence>

                {/* Typing Indicator */}
                <AnimatePresence>
                    {isTyping && (
                        <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 10 }}
                        >
                            <TypingIndicator />
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            {/* Scroll to Bottom Button */}
            <AnimatePresence>
                {showScrollBtn && (
                    <motion.button
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.8 }}
                        onClick={scrollToBottom}
                        className="absolute bottom-24 right-6 md:right-10 z-20 w-10 h-10 bg-[#1c242c]/95 backdrop-blur-xl border border-white/10 rounded-full flex items-center justify-center text-gray-400 hover:text-emerald-400 hover:border-emerald-500/30 transition-all shadow-xl"
                    >
                        <FaChevronDown size={14} />
                    </motion.button>
                )}
            </AnimatePresence>

            {/* Input Area */}
            <div className="absolute bottom-4 left-0 right-0 px-4 md:px-8 z-20">
                <motion.div
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    className="flex flex-col gap-2 max-w-4xl mx-auto"
                >
                    <div className="flex items-end gap-2">
                        {userProfile?.is_muted && (!userProfile?.muted_until || new Date(userProfile.muted_until) > new Date()) ? (
                            <div className="flex-1 bg-red-500/10 border border-red-500/20 rounded-2xl py-4 px-6 text-center">
                                <p className="text-red-500 text-xs font-bold uppercase tracking-widest">
                                    {language === 'Russian' ? 'Вы не можете отправлять сообщения (Muted)' : 
                                     language === 'Oʻzbekcha' ? "Siz xabar yubora olmaysiz (Ovoz o'chirilgan)" : 
                                     'You are muted and cannot send messages.'}
                                </p>
                                {userProfile?.muted_until && (
                                    <p className="text-[10px] text-red-500/60 mt-1 uppercase tracking-tighter">
                                        Until: {new Date(userProfile.muted_until).toLocaleString()}
                                    </p>
                                )}
                            </div>
                        ) : (
                            <>
                                <div className="flex-1 bg-dark-card/95 backdrop-blur-2xl rounded-[24px] border border-white/5 shadow-2xl flex items-center p-1.5 focus-within:border-emerald-500/30 transition-all">
                                    <div className="relative">
                                        <button
                                            onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                                            className={clsx(
                                                "p-3 transition-colors",
                                                showEmojiPicker ? "text-emerald-500" : "text-gray-400 hover:text-emerald-400"
                                            )}
                                        >
                                            <FaSmile size={19} />
                                        </button>
                                        <AnimatePresence>
                                            {showEmojiPicker && (
                                                <EmojiPicker
                                                    onSelect={(emoji) => setInputText(prev => prev + emoji)}
                                                    onClose={() => setShowEmojiPicker(false)}
                                                />
                                            )}
                                        </AnimatePresence>
                                    </div>

                                    <textarea
                                        rows="1"
                                        value={inputText}
                                        onFocus={() => setShowEmojiPicker(false)}
                                        onChange={(e) => setInputText(e.target.value)}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter' && !e.shiftKey) {
                                                e.preventDefault();
                                                handleSendMessage();
                                            }
                                        }}
                                        placeholder={t.message_placeholder}
                                        className="flex-1 bg-transparent text-text-main placeholder-text-dim py-3 px-1 focus:outline-none resize-none max-h-32 scrollbar-hide text-[15px]"
                                    />
                                </div>

                                <button
                                    onClick={handleSendMessage}
                                    className={`p-4 rounded-full flex items-center justify-center transition-all shadow-lg active:scale-95 ${inputText.trim()
                                        ? 'bg-emerald-500 text-white shadow-emerald-500/20 hover:bg-emerald-400'
                                        : 'bg-[#1c242c] text-emerald-500 border border-white/5 hover:bg-white/5'
                                        }`}
                                >
                                    <FaPaperPlane size={18} />
                                </button>
                            </>
                        )}
                    </div>
                </motion.div>
            </div>

            {/* Contact Info Panel */}
            <AnimatePresence>
                {showContactInfo && (
                    <ContactInfoPanel 
                        chat={chat} 
                        members={groupMembers}
                        onAddMember={() => { setShowContactInfo(false); setShowAddMember(true); }}
                        onClose={() => setShowContactInfo(false)} 
                        t={t} 
                    />
                )}
            </AnimatePresence>

            {/* Add Member Overlay */}
            <AnimatePresence>
                {showAddMember && (
                    <AddMemberToGroupOverlay 
                        onClose={() => setShowAddMember(false)}
                        handleAdd={handleAddMember}
                        t={t}
                    />
                )}
            </AnimatePresence>

            {/* Clear History Modal */}
            <AnimatePresence>
                {showClearModal && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
                    >
                        <motion.div
                            initial={{ scale: 0.95, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.95, opacity: 0 }}
                            className="bg-[#1c242c] border border-white/5 rounded-2xl p-6 max-w-sm w-full shadow-2xl"
                        >
                            <h3 className="text-lg font-bold text-white mb-2">{t.clear_history}</h3>
                            <p className="text-gray-400 text-sm mb-6 leading-relaxed">
                                {t.confirm_clear_history}
                            </p>
                            <div className="flex justify-end gap-3">
                                <button
                                    onClick={() => setShowClearModal(false)}
                                    className="px-4 py-2 text-sm font-medium text-gray-300 hover:text-white hover:bg-white/5 rounded-xl transition-colors"
                                >
                                    {t.cancel}
                                </button>
                                <button
                                    onClick={handleClearHistory}
                                    className="px-4 py-2 text-sm font-bold text-white bg-red-500/90 hover:bg-red-500 rounded-xl transition-colors shadow-lg shadow-red-500/20"
                                >
                                    {t.clear}
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}

                {showDeleteModal && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
                    >
                        <motion.div
                            initial={{ scale: 0.95, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.95, opacity: 0 }}
                            className="bg-[#1c242c] border border-white/5 rounded-2xl p-6 max-w-sm w-full shadow-2xl"
                        >
                            <h3 className="text-lg font-bold text-white mb-2">{t.delete_chat}</h3>
                            <p className="text-gray-400 text-sm mb-6 leading-relaxed">
                                {t.confirm_delete_chat}
                            </p>
                            <div className="flex justify-end gap-3">
                                <button
                                    onClick={() => setShowDeleteModal(false)}
                                    className="px-4 py-2 text-sm font-medium text-gray-300 hover:text-white hover:bg-white/5 rounded-xl transition-colors"
                                >
                                    {t.cancel}
                                </button>
                                <button
                                    onClick={() => {
                                        onDeleteChat(chat.id);
                                        setShowDeleteModal(false);
                                    }}
                                    className="px-4 py-2 text-sm font-bold text-white bg-red-500/90 hover:bg-red-500 rounded-xl transition-colors shadow-lg shadow-red-500/20"
                                >
                                    {t.delete}
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default ChatWindow;
