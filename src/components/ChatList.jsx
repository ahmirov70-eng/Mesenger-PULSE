import { useRef, useState, useEffect } from 'react';
import { motion, useScroll, useTransform, AnimatePresence } from 'framer-motion';
import { FaSearch, FaEllipsisV, FaPlus, FaTimes, FaThumbtack, FaArrowLeft, FaUserPlus, FaUsers, FaUserCircle, FaCheck, FaShieldAlt } from 'react-icons/fa';
import clsx from 'clsx';
import { CHATS } from '../data/mockData';
import { translations } from '../data/translations';
import { supabase } from '../lib/supabase';
import { AdminPanel } from './AdminPanel';

// Custom Ghost SVG icon
const GhostIcon = ({ filled, size = 16 }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path
            d="M12 2C7.58 2 4 5.58 4 10v10.5c0 .55.45 1 1 1 .28 0 .53-.11.71-.29L7.41 19.5l1.29 1.29c.39.39 1.02.39 1.41 0L11.41 19.5l1.29 1.29c.18.18.43.29.71.29s.53-.11.71-.29L15.41 19.5l1.29 1.29c.39.39 1.02.39 1.41 0L19.29 19.5c.18.18.43.29.71.29.55 0 1-.45 1-1V10c0-4.42-3.58-8-8-8z"
            fill={filled ? 'currentColor' : 'none'}
            stroke="currentColor"
            strokeWidth={filled ? 0 : 1.8}
            strokeLinejoin="round"
        />
        {/* Eyes */}
        <circle cx="9" cy="11" r="1.5" fill={filled ? '#0b0d0f' : 'currentColor'} />
        <circle cx="15" cy="11" r="1.5" fill={filled ? '#0b0d0f' : 'currentColor'} />
    </svg>
);

const ChatList = ({ onSelectChat, activeChatId, currentUserId: parentUserId, userProfile, language, hiddenChatIds = [], onUnhideChat, isGhostMode, setIsGhostMode }) => {
    const t = translations[language] || translations.English;
    const containerRef = useRef(null);
    const { scrollY } = useScroll({ container: containerRef });
    const headerOpacity = useTransform(scrollY, [0, 50], [1, 0.9]);
    const [searchOpen, setSearchOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    // ghostMode is now passed as isGhostMode from parent
    const [isNewChatOpen, setIsNewChatOpen] = useState(false);
    const [isCreateGroupOpen, setIsCreateGroupOpen] = useState(false);
    const [isAddContactOpen, setIsAddContactOpen] = useState(false);
    const [globalUsers, setGlobalUsers] = useState([]);
    const [searchingGlobal, setSearchingGlobal] = useState(false);
    const [currentUserId, setCurrentUserId] = useState(parentUserId || null);
    const [dbChats, setDbChats] = useState([]);
    const [localChats, setLocalChats] = useState([]);
    const [isRestored, setIsRestored] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [showHiddenOnly, setShowHiddenOnly] = useState(false);
    const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);

    // Synchronize currentUserId with parentUserId prop and reset states on user change
    useEffect(() => {
        if (parentUserId && String(parentUserId) !== String(currentUserId)) {
            console.log("SYNC: User switched to", parentUserId);
            setCurrentUserId(parentUserId);
            setDbChats([]);
            setLocalChats([]);
            setIsRestored(false);
            setIsLoading(true);
            fetchConversations(parentUserId);
            loadLocalChats(parentUserId);
        } else if (!currentUserId && !parentUserId) {
            const checkSession = async () => {
                const { data: { session } } = await supabase.auth.getSession();
                if (session?.user?.id) {
                    const uId = session.user.id;
                    setCurrentUserId(uId);
                    fetchConversations(uId);
                    loadLocalChats(uId);
                }
            };
            checkSession();
        } else if (parentUserId && String(parentUserId) === String(currentUserId)) {
            fetchConversations(parentUserId);
            loadLocalChats(parentUserId);
        }
    }, [parentUserId]);

    const loadLocalChats = (userId) => {
        if (!userId) return;
        const storageKey = `pulse_local_chats_${userId}`;
        const saved = localStorage.getItem(storageKey);
        if (saved) {
            try {
                const chats = JSON.parse(saved);
                setLocalChats(chats);
            } catch (e) {
                console.error("Error parsing local chats:", e);
                setLocalChats([]);
            }
        }
    };

    // Save user-specific local chats
    useEffect(() => {
        if (currentUserId) {
            const storageKey = `pulse_local_chats_${currentUserId}`;
            localStorage.setItem(storageKey, JSON.stringify(localChats));
        }
    }, [localChats, currentUserId]);

    // Fetch conversations from Supabase
    const fetchConversations = async (userId) => {
        if (!userId) return;
        try {
            console.log("Fetching conversations for:", userId);

            // Fetch groups where user is a member
            const { data: memberOf } = await supabase
                .from('conversation_members')
                .select('conversation_id')
                .eq('user_id', userId);
            
            const groupIds = memberOf?.map(m => m.conversation_id) || [];

            let query = supabase
                .from('conversations')
                .select(`
                    id, 
                    user1_id, 
                    user2_id, 
                    last_message, 
                    last_message_time,
                    is_group,
                    name,
                    avatar_url,
                    user1:profiles!user1_id(id, username, full_name, avatar_url, email, last_seen),
                    user2:profiles!user2_id(id, username, full_name, avatar_url, email, last_seen)
                `);
            
            if (groupIds.length > 0) {
                // Use a custom or filter for direct chats + groups
                query = query.or(`user1_id.eq.${userId},user2_id.eq.${userId},id.in.(${groupIds.map(id => `"${id}"`).join(',')})`);
            } else {
                query = query.or(`user1_id.eq.${userId},user2_id.eq.${userId}`);
            }

            const { data, error } = await query.order('last_message_time', { ascending: false });

            if (error) {
                console.error("Supabase error fetching conversations:", error);
                return;
            }

            const initialChats = (data || []).map(chat => {
                if (chat.is_group) {
                    return {
                        id: chat.id,
                        isDb: true,
                        isGroup: true,
                        user: {
                            id: chat.id,
                            name: chat.name || 'Название группы',
                            avatar: chat.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(chat.name || 'G')}&background=10b981&color=fff`,
                            email: 'Групповой чат'
                        },
                        lastMessage: chat.last_message || 'Нет сообщений',
                        lastMessageSenderId: null,
                        lastMessageStatus: null,
                        time: chat.last_message_time ? new Date(chat.last_message_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Новый',
                        online: false,
                        unread: 0
                    };
                }

                const companion = String(chat.user1_id).toLowerCase() === String(userId).toLowerCase() ? chat.user2 : chat.user1;
                if (!companion) return null;

                const lastSeen = new Date(companion.last_seen || 0);
                const isOnline = (Date.now() - lastSeen.getTime()) < 120000;

                return {
                    id: chat.id,
                    isDb: true,
                    isGroup: false,
                    user: {
                        id: companion.id,
                        name: companion.full_name || `@${companion.username}` || 'Unknown User',
                        avatar: companion.avatar_url || `https://ui-avatars.com/api/?name=${companion.username || 'User'}&background=random`,
                        email: companion.email,
                        last_seen: companion.last_seen
                    },
                    lastMessage: chat.last_message || 'No messages yet',
                    lastMessageSenderId: null,
                    lastMessageStatus: null,
                    time: chat.last_message_time ? new Date(chat.last_message_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'New',
                    online: isOnline,
                    unread: 0
                };
            }).filter(Boolean);

            setDbChats(initialChats);
            setIsLoading(false);

            // Fetch extra details asynchronously without blocking UI
            const enrichedChats = await Promise.all(initialChats.map(async chatObj => {
                // Count unread messages from them
                const { count } = await supabase
                    .from('messages')
                    .select('*', { count: 'exact', head: true })
                    .eq('conversation_id', chatObj.id)
                    .eq('sender_id', chatObj.user.id)
                    .eq('is_read', false);

                // Get last message details to know if we sent it and if it was read
                const { data: lastMsgData } = await supabase
                    .from('messages')
                    .select('sender_id, is_read')
                    .eq('conversation_id', chatObj.id)
                    .order('created_at', { ascending: false })
                    .limit(1)
                    .maybeSingle();

                return {
                    id: chatObj.id,
                    unread: count || 0,
                    lastMessageSenderId: lastMsgData?.sender_id,
                    lastMessageStatus: lastMsgData ? (lastMsgData.is_read ? 'read' : 'sent') : null
                };
            }));

            // Apply all updates
            setDbChats(prev => prev.map(c => {
                const enriched = enrichedChats.find(ec => ec.id === c.id);
                if (enriched) return { ...c, ...enriched };
                return c;
            }));

            // Auto-restore must be handled by a stable useEffect tracking dbChats, not here.
        } catch (err) {
            console.error("Critical error fetching conversations:", err);
            setIsLoading(false);
        }
    };

    // Realtime sync for conversations
    useEffect(() => {
        if (!currentUserId) return;

        let syncTimer = null;

        const channel = supabase
            .channel(`chat-list-sync-${currentUserId}`)
            .on('postgres_changes', {
                event: '*',
                schema: 'public',
                table: 'conversation_members',
                filter: `user_id=eq.${currentUserId}`
            }, () => {
                console.log("SYNC: Group membership changed");
                fetchConversations(currentUserId);
            })
            .subscribe((status) => {
                if (status === 'SUBSCRIBED') {
                    console.log("%c ChatList Realtime Connected ", "color: #10b981; font-weight: bold;");
                }
            });

        return () => {
            if (syncTimer) clearTimeout(syncTimer);
            supabase.removeChannel(channel);
        };
    }, [currentUserId]);
    // Restore active chat after initial load
    useEffect(() => {
        if (!isLoading && dbChats.length > 0 && !isRestored && !activeChatId) {
            const savedActiveId = localStorage.getItem('pulse_active_chat_id');
            if (savedActiveId) {
                const restoredChat = [...dbChats, ...localChats].find(c => String(c.id) === String(savedActiveId));
                if (restoredChat) {
                    console.log("SYNC: Restoring chat from memory ONCE:", savedActiveId);
                    onSelectChat(restoredChat);
                    setIsRestored(true);
                }
            } else {
                setIsRestored(true); // Nothing to restore, but mark as processed
            }
        }
    }, [isLoading, dbChats, localChats, isRestored, activeChatId, onSelectChat]);

    useEffect(() => {
        const searchGlobal = async () => {
            const trimmedQuery = searchQuery.trim();
            if (!trimmedQuery || trimmedQuery.length < 2) {
                setGlobalUsers([]);
                setSearchingGlobal(false);
                return;
            }

            setSearchingGlobal(true);
            const cleanQuery = trimmedQuery.startsWith('@') ? trimmedQuery.slice(1) : trimmedQuery;

            try {
                const isEmail = cleanQuery.includes('@');
                let queryBuilder = supabase.from('profiles').select('id, username, email, avatar_url, full_name, bio');

                if (isEmail) {
                    queryBuilder = queryBuilder.eq('email', cleanQuery);
                } else {
                    // Исправленный синтаксис: % должны быть внутри строки
                    queryBuilder = queryBuilder.or(`username.ilike.%${cleanQuery}%,full_name.ilike.%${cleanQuery}%`);
                }

                const { data, error } = await queryBuilder
                    .limit(10);

                if (error) throw error;
                setGlobalUsers(data || []);
            } catch (err) {
                console.error("Global search error:", err);
            } finally {
                setSearchingGlobal(false);
            }
        };

        const timer = setTimeout(searchGlobal, 300);
        return () => clearTimeout(timer);
    }, [searchQuery]);

    // Mock contacts from existing chats
    const allContacts = [...new Map(CHATS.map(chat => [chat.user.name, chat.user])).values()];

    // Combine mock chats, database chats, and locally added ones without duplicates
    let allDisplayChats = [...dbChats];

    // Add local chats that aren't already in DB chats
    localChats.forEach(lc => {
        const alreadyInDb = dbChats.some(dc =>
            (dc.user.id && dc.user.id === lc.user.id) ||
            (dc.user.email && dc.user.email === lc.user.email)
        );
        if (!alreadyInDb) allDisplayChats.push(lc);
    });

    // Add mock chats that aren't already in DB or local chats
    CHATS.forEach(mc => {
        const alreadyInAny = allDisplayChats.some(c =>
            (c.user.id && mc.user.id && c.user.id === mc.user.id) ||
            (c.user.name === mc.user.name)
        );
        if (!alreadyInAny) allDisplayChats.push(mc);
    });

    // NOW FILTER based on showHiddenOnly toggle
    if (showHiddenOnly) {
        // Show ONLY hidden chats
        allDisplayChats = allDisplayChats.filter(chat => hiddenChatIds.includes(String(chat.id)));
    } else {
        // Show ONLY visible chats
        allDisplayChats = allDisplayChats.filter(chat => !hiddenChatIds.includes(String(chat.id)));
    }

    const filteredChats = searchQuery
        ? allDisplayChats.filter(chat =>
            chat.user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            (chat.lastMessage && chat.lastMessage.toLowerCase().includes(searchQuery.toLowerCase()))
        )
        : allDisplayChats;

    // Separate pinned and regular chats
    const pinnedChats = filteredChats.filter(c => c.pinned);
    const regularChats = filteredChats.filter(c => !c.pinned);

    // Ensure we show something if it exists
    const displayPinned = pinnedChats;
    const displayRegular = pinnedChats.length > 0 ? regularChats : filteredChats;

    // Updated global handler to ensure ANY email or chat click opens the window
    const handleStartChat = async (target) => {
        // Close overlays immediately to show the chat
        setSearchOpen(false);
        setSearchQuery('');
        setIsAddContactOpen(false);
        setIsNewChatOpen(false);

        let finalTargetUser = target;
        const isStr = typeof target === 'string';

        // If it's an email string, try to find the real profile in Supabase first
        if (isStr) {
            try {
                const { data: profile } = await supabase
                    .from('profiles')
                    .select('*')
                    .or(`email.eq."${target}",username.eq."${target}"`)
                    .maybeSingle();

                if (profile) finalTargetUser = profile;
            } catch (err) {
                console.error("Profile lookup error:", err);
            }
        }

        const isRealUser = typeof finalTargetUser === 'object' && finalTargetUser !== null;
        const tId = isRealUser ? finalTargetUser.id : (isStr ? finalTargetUser : null);
        const tName = isRealUser
            ? (finalTargetUser.full_name || `@${finalTargetUser.username}`)
            : (isStr ? finalTargetUser.split('@')[0] : 'Unknown');
        const tEmail = isRealUser ? finalTargetUser.email : (isStr ? finalTargetUser : '');

        // Persistent Save/Find in Supabase if real user exists and we are logged in
        let dbConversationId = null;
        if (currentUserId && isRealUser) {
            try {
                // ВСЕГДА сортируем ID, чтобы диалог был уникальным
                const sortedIds = [String(currentUserId), String(tId)].sort();
                const u1 = sortedIds[0];
                const u2 = sortedIds[1];

                console.log("SYNC: Searching for conversation between:", u1, u2);

                const { data: matched, error: findError } = await supabase
                    .from('conversations')
                    .select('id')
                    .eq('user1_id', u1)
                    .eq('user2_id', u2)
                    .maybeSingle();

                if (findError) throw findError;

                if (matched) {
                    dbConversationId = matched.id;
                    console.log("SYNC: Found existing ID:", dbConversationId);
                } else {
                    // Create it now to get a permanent ID for messages
                    const { data: newConv, error: createError } = await supabase
                        .from('conversations')
                        .insert({
                            user1_id: u1,
                            user2_id: u2,
                            last_message: 'Started chat',
                            last_message_time: new Date().toISOString()
                        })
                        .select()
                        .maybeSingle(); // Используем maybeSingle для безопасности

                    if (createError) throw createError;
                    if (newConv) {
                        dbConversationId = newConv.id;
                        console.log("SYNC: Created new ID:", dbConversationId);
                    }
                }

                // Call fetchConversations to update the list immediately
                await fetchConversations(currentUserId);
            } catch (e) {
                console.error("SYNC Error:", e);
            }
        }

        const chatObj = {
            id: dbConversationId || (isRealUser ? finalTargetUser.id : `v-${tId}`),
            isDb: !!dbConversationId,
            user: {
                id: isRealUser ? finalTargetUser.id : null,
                name: tName,
                avatar: isRealUser
                    ? (finalTargetUser.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${finalTargetUser.id}`)
                    : `https://ui-avatars.com/api/?name=${tName}&background=random`,
                email: tEmail
            },
            online: true,
            time: 'Now',
            lastMessage: 'Started conversation'
        };

        // If it was hidden, unhide it
        if (dbConversationId && hiddenChatIds.includes(String(dbConversationId))) {
            onUnhideChat(dbConversationId);
        }

        // Always open the window immediately with the best available object
        onSelectChat(chatObj);

        // Update local list for immediate feedback and persistence
        setLocalChats(prev => {
            // Check if user (real or virtual) is already in any list
            const inDb = dbChats.some(c =>
                (chatObj.user.id && c.user?.id === chatObj.user.id) ||
                (chatObj.user.email && c.user?.email === chatObj.user.email)
            );
            const inLocal = prev.some(c =>
                (chatObj.user.id && c.user?.id === chatObj.user.id) ||
                (chatObj.user.email && c.user?.email === chatObj.user.email)
            );

            if (inDb || inLocal) return prev;
            return [chatObj, ...prev];
        });
    };







    return (
        <div className="relative h-full flex flex-col bg-dark-bg text-text-main overflow-hidden">
            {/* Header */}
            <motion.div
                style={{ opacity: headerOpacity }}
                className="px-4 py-3 flex justify-between items-center sticky top-0 z-20 bg-dark-bg border-b border-white/5 shadow-sm"
            >
                <div
                    className="flex items-center gap-2 cursor-pointer group"
                    onClick={() => setShowHiddenOnly(prev => !prev)}
                >
                    <div className="flex flex-col">
                        <div className="flex items-center gap-2">
                            <span className={clsx(
                                "text-xl font-bold bg-gradient-to-r bg-clip-text text-transparent select-none pl-2 transition-all duration-300",
                                showHiddenOnly ? "from-violet-400 to-fuchsia-500" : "from-emerald-400 to-teal-500"
                            )}>
                                {showHiddenOnly ? 'Hidden Chats' : 'Pulse'}
                            </span>
                            {(userProfile?.role?.toLowerCase() === 'admin' || userProfile?.is_admin) && (
                                <span className="bg-red-500/10 text-red-500 text-[8px] font-black uppercase px-1.5 py-0.5 rounded border border-red-500/20 shadow-[0_0_10px_rgba(239,68,68,0.1)]">
                                    Admin
                                </span>
                            )}
                        </div>
                    </div>
                    {showHiddenOnly && (
                        <div className="w-2 h-2 rounded-full bg-violet-500 shadow-[0_0_8px_#8b5cf6] animate-pulse" />
                    )}
                </div>
                <div className="flex items-center gap-1.5">
                    <button
                        onClick={() => { setSearchOpen(prev => !prev); setSearchQuery(''); }}
                        className={clsx(
                            "p-2 rounded-full active:scale-95 transition-all outline-none",
                            searchOpen
                                ? "bg-emerald-500/10 text-emerald-400"
                                : "hover:bg-white/5 text-gray-400 hover:text-white"
                        )}
                    >
                        {searchOpen ? <FaTimes size={14} /> : <FaSearch size={14} />}
                    </button>

                    {/* Ghost Mode Toggle */}
                    <button
                        onClick={() => setIsGhostMode(!isGhostMode)}
                        className={clsx(
                            "w-9 h-9 flex items-center justify-center rounded-full transition-all active:scale-90 outline-none",
                            isGhostMode
                                ? "bg-white text-[#0b0d0f] shadow-lg shadow-white/10"
                                : "text-gray-400 hover:text-white hover:bg-white/5 border border-white/10"
                        )}
                        title={isGhostMode ? 'Disable invisible mode' : 'Enable invisible mode'}
                    >
                        <GhostIcon filled={isGhostMode} size={14} />
                    </button>

                    {/* Admin A Button */}
                    {(userProfile?.role?.toLowerCase() === 'admin' || userProfile?.is_admin) && (
                        <button
                            onClick={() => setIsAdminModalOpen(true)}
                            className="w-9 h-9 flex items-center justify-center bg-red-500/10 text-red-500 rounded-full border border-red-500/20 hover:bg-red-500 hover:text-white transition-all active:scale-90 outline-none shadow-lg shadow-red-500/10"
                            title="Admin Panel"
                        >
                            <span className="text-[10px] font-black italic">A</span>
                        </button>
                    )}

                    <button className="p-2 rounded-full hover:bg-white/5 active:scale-95 transition-all text-gray-400 hover:text-white outline-none">
                        <FaEllipsisV size={14} />
                    </button>
                </div>
            </motion.div>

            {/* Ghost Mode Banner */}
            <AnimatePresence>
                {isGhostMode && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden shrink-0"
                    >
                        <div className="flex items-center gap-2.5 px-4 py-2 bg-white/[0.04] border-b border-white/5">
                            <GhostIcon filled size={12} />
                            <div className="flex-1 min-w-0">
                                <span className="text-[11px] font-semibold text-white">{t.ghost_mode_active}</span>
                                <span className="text-[10px] text-gray-500 ml-1.5">• {t.currently_hidden}</span>
                            </div>
                            <button
                                onClick={() => setIsGhostMode(false)}
                                className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider hover:text-emerald-300 transition-colors"
                            >
                                Turn off
                            </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Search Bar */}
            <AnimatePresence>
                {searchOpen && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden border-b border-white/5"
                    >
                        <div className="px-4 py-2">
                            <input
                                autoFocus
                                type="text"
                                placeholder={t.search + "..."}
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full bg-white/5 border border-white/5 rounded-xl px-4 py-2.5 text-white placeholder-gray-500 text-sm focus:outline-none focus:border-emerald-500/30 transition-all"
                            />
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Chat List */}
            <div
                ref={containerRef}
                className="flex-1 overflow-y-auto scrollbar-hide px-2 pb-4"
            >
                {isLoading && !searchQuery ? (
                    <div className="pt-2 animate-pulse space-y-1">
                        {[1, 2, 3, 4, 5, 6, 7].map((i) => (
                            <div key={i} className="flex items-center gap-3.5 px-3 py-2.5">
                                <div className="w-[50px] h-[50px] bg-white/5 rounded-full shrink-0"></div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex justify-between items-center mb-1.5">
                                        <div className="h-4 bg-white/5 rounded-md w-1/3"></div>
                                        <div className="h-3 bg-white/5 rounded-md w-8"></div>
                                    </div>
                                    <div className="h-3 bg-white/5 rounded-md w-2/3"></div>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <>
                        {/* Pinned Section */}
                        {!searchQuery && pinnedChats.length > 0 && (
                            <div className="pt-2">
                                <div className="flex items-center gap-1.5 px-3 py-2">
                                    <FaThumbtack size={9} className="text-gray-500 rotate-45" />
                                    <span className="text-[10px] uppercase tracking-wider font-bold text-gray-500">Pinned</span>
                                </div>
                                {pinnedChats.map((chat, index) => (
                                    <ChatItem
                                        key={chat.id}
                                        chat={chat}
                                        index={index}
                                        activeChatId={activeChatId}
                                        currentUserId={currentUserId}
                                        onSelectChat={onSelectChat}
                                        isPinned
                                        isGhostMode={isGhostMode}
                                    />
                                ))}
                            </div>
                        )}

                        {/* All Chats Section */}
                        <div className="pt-1">
                            {!searchQuery && displayRegular.length > 0 && (
                                <div className="flex items-center gap-1.5 px-3 py-2">
                                    <span className="text-[10px] uppercase tracking-wider font-bold text-gray-500">
                                        {displayPinned.length > 0 ? "All Chats" : "Recent Messages"}
                                    </span>
                                </div>
                            )}
                            {(searchQuery ? filteredChats : displayRegular).map((chat, index) => (
                                <ChatItem
                                    key={chat.id}
                                    chat={chat}
                                    index={index + (searchQuery ? 0 : displayPinned.length)}
                                    activeChatId={activeChatId}
                                    currentUserId={currentUserId}
                                    onSelectChat={onSelectChat}
                                    onUnhideChat={onUnhideChat}
                                    isHiddenMode={showHiddenOnly}
                                    isGhostMode={isGhostMode}
                                />
                            ))}
                        </div>
                    </>
                )}

                {/* Global Results Section */}
                {searchQuery.trim().length >= 2 && (
                    <div className="mt-4 border-t border-white/5 pt-4">
                        <div className="flex items-center gap-2 px-4 py-2 border-b border-white/[0.03]">
                            <span className="text-[10px] uppercase font-bold text-emerald-500 tracking-widest">Global Results</span>
                        </div>

                        {searchingGlobal ? (
                            <div className="p-8 text-center">
                                <div className="w-6 h-6 border-2 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin mx-auto mb-2"></div>
                                <p className="text-[10px] text-gray-500 uppercase tracking-widest">Searching Pulse Network</p>
                            </div>
                        ) : globalUsers.length > 0 ? (
                            <div className="py-1">
                                {globalUsers.map((user, i) => (
                                    <button
                                        key={user.id || i}
                                        onClick={() => handleStartChat(user)}
                                        className="w-full flex items-center gap-3.5 px-4 py-3 hover:bg-emerald-500/5 transition-all group border-l-2 border-transparent hover:border-emerald-500"
                                    >
                                        <div className="relative shrink-0">
                                            <img
                                                src={user.avatar_url || `https://ui-avatars.com/api/?name=${user.username}&background=random&color=fff`}
                                                alt=""
                                                className="w-11 h-11 rounded-full object-cover ring-2 ring-transparent group-hover:ring-emerald-500/30 transition-all shadow-lg"
                                            />
                                        </div>
                                        <div className="flex-1 text-left min-w-0">
                                            <h4 className="text-sm font-bold text-white truncate">
                                                {user.full_name || `@${user.username}`}
                                            </h4>
                                            <p className="text-[10px] text-gray-500 truncate">{user.email}</p>
                                        </div>
                                        <div className="px-3 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-500 text-[9px] font-black uppercase tracking-widest opacity-0 group-hover:opacity-100 transition-all border border-emerald-500/10 hover:bg-emerald-500 hover:text-dark-bg">
                                            Start Chat
                                        </div>
                                    </button>
                                ))}
                            </div>
                        ) : !searchingGlobal && (
                            <div className="flex flex-col items-center justify-center py-12 px-6 text-center">
                                <div className="w-20 h-20 bg-white/[0.02] rounded-full flex items-center justify-center mb-4 border border-white/5">
                                    <span className="text-3xl opacity-20">🔎</span>
                                </div>
                                <h3 className="text-sm font-bold text-white mb-1">No users found</h3>
                                <p className="text-[10px] text-gray-500 max-w-[180px]">Try searching by full email or username starting with @</p>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Floating Action Button */}
            <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => setIsNewChatOpen(true)}
                className="absolute bottom-6 right-6 w-12 h-12 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-full flex items-center justify-center shadow-lg shadow-emerald-500/30 text-white z-30"
            >
                <FaPlus size={16} />
            </motion.button>

            {/* New Chat Overlay */}
            <AnimatePresence>
                {isNewChatOpen && (
                    <NewChatOverlay
                        onClose={() => setIsNewChatOpen(false)}
                        contacts={allContacts}
                        onSelectContact={(contact) => {
                            // Find existing chat or mock starting a new one
                            const existingChat = CHATS.find(c => c.user.name === contact.name);
                            if (existingChat) {
                                onSelectChat(existingChat);
                            }
                            setIsNewChatOpen(false);
                        }}
                        onCreateGroup={() => {
                            setIsNewChatOpen(false);
                            setIsCreateGroupOpen(true);
                        }}
                        onAddContact={() => {
                            setIsNewChatOpen(false);
                            setIsAddContactOpen(true);
                        }}
                        t={t}
                    />
                )}
            </AnimatePresence>

            {/* Create Group Overlay */}
            <AnimatePresence>
                {isCreateGroupOpen && (
                    <CreateGroupOverlay
                        onClose={() => setIsCreateGroupOpen(false)}
                        contacts={allContacts}
                        onDone={async (name, members) => {
                            if (!currentUserId) return;
                            try {
                                // 1. Create conversation record
                                const { data: group, error: groupError } = await supabase
                                    .from('conversations')
                                    .insert({
                                        name,
                                        is_group: true,
                                        created_by: currentUserId,
                                        last_message: 'Группа создана',
                                        last_message_time: new Date().toISOString()
                                    })
                                    .select()
                                    .single();
                                
                                if (groupError) throw groupError;

                                // 2. Add members
                                const memberEntries = [
                                    { conversation_id: group.id, user_id: currentUserId, role: 'admin' },
                                    ...members.map(m => ({ conversation_id: group.id, user_id: m.id, role: 'member' }))
                                ];

                                const { error: membersError } = await supabase
                                    .from('conversation_members')
                                    .insert(memberEntries);
                                
                                if (membersError) throw membersError;

                                setIsCreateGroupOpen(false);
                                fetchConversations(currentUserId);
                                
                                // 3. Select the new group
                                onSelectChat({
                                    id: group.id,
                                    isDb: true,
                                    isGroup: true,
                                    user: {
                                        id: group.id,
                                        name: group.name,
                                        avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(group.name)}&background=10b981&color=fff`
                                    },
                                    time: 'Just now',
                                    lastMessage: 'Группа создана'
                                });

                            } catch (err) {
                                console.error("Group creation error:", err);
                                alert("Error creating group: " + err.message);
                            }
                        }}
                        t={t}
                    />
                )}
            </AnimatePresence>

            {/* Add Contact Overlay */}
            <AnimatePresence>
                {isAddContactOpen && (
                    <AddContactOverlay
                        onClose={() => setIsAddContactOpen(false)}
                        onDone={async (name, emailOrUser) => {
                            // Manual fallback if search result wasn't used
                            setIsAddContactOpen(false);
                        }}
                        handleStartChat={async (user) => {
                            await handleStartChat(user);
                            setIsAddContactOpen(false);
                        }}
                        t={t}
                    />
                )}
            </AnimatePresence>
            {/* Admin Modal */}
            <AnimatePresence>
                {isAdminModalOpen && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setIsAdminModalOpen(false)}
                            className="absolute inset-0 bg-black/80 backdrop-blur-md"
                        />
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0, y: 20 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.9, opacity: 0, y: 20 }}
                            className="relative w-full max-w-sm bg-[#161b22] border border-white/10 rounded-[2.5rem] overflow-hidden shadow-2xl flex flex-col h-[80vh]"
                        >
                            <div className="px-6 py-5 border-b border-white/5 flex items-center justify-between shrink-0">
                                <div>
                                    <h2 className="text-xl font-bold text-white flex items-center gap-2">
                                        <FaShieldAlt className="text-red-500" size={18} />
                                        Admin Panel
                                    </h2>
                                    <p className="text-[10px] text-gray-500 uppercase font-bold tracking-widest mt-0.5">Control Center</p>
                                </div>
                                <button
                                    onClick={() => setIsAdminModalOpen(false)}
                                    className="p-2 hover:bg-white/5 rounded-full transition-colors text-gray-500 hover:text-white"
                                >
                                    <FaTimes size={16} />
                                </button>
                            </div>

                            <div className="flex-1 overflow-y-auto custom-scrollbar">
                                <AdminPanel t={t} onClose={() => setIsAdminModalOpen(false)} />
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};

const NewChatOverlay = ({ onClose, contacts, onSelectContact, onCreateGroup, onAddContact, t }) => {
    const [search, setSearch] = useState('');
    const [globalUsers, setGlobalUsers] = useState([]);
    const [loading, setLoading] = useState(false);

    const filtered = contacts.filter(c => c.name.toLowerCase().includes(search.toLowerCase()));

    useEffect(() => {
        const searchGlobal = async () => {
            if (!search || search.length < 3) {
                setGlobalUsers([]);
                return;
            }

            setLoading(true);
            const cleanQuery = search.startsWith('@') ? search.slice(1) : search;
            try {
                // Priority for exact email match + quoting for safety
                const isEmail = cleanQuery.includes('@');
                const orFilter = isEmail
                    ? `email.eq."${cleanQuery}",username.ilike."%${cleanQuery}%",full_name.ilike."%${cleanQuery}%"`
                    : `username.ilike."%${cleanQuery}%",email.ilike."%${cleanQuery}%",full_name.ilike."%${cleanQuery}%"`;

                const { data, error } = await supabase
                    .from('profiles')
                    .select('*')
                    .or(orFilter)
                    .limit(20);

                if (error) throw error;

                // If not found and it's a phone number, simulate global lookup
                if ((!data || data.length === 0) && search.startsWith('+') && search.length > 8) {
                    const response = await fetch(`https://randomuser.me/api/?seed=${search}`);
                    const resData = await response.json();
                    const person = resData.results[0];
                    setGlobalUsers([{
                        id: 'ext-' + search,
                        user_name: `${person.name.first} ${person.name.last}`,
                        phone: search,
                        avatar_url: person.picture.large,
                        is_external: true
                    }]);
                } else {
                    setGlobalUsers(data || []);
                }
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        };

        const timer = setTimeout(searchGlobal, 400);
        return () => clearTimeout(timer);
    }, [search]);

    return (
        <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="absolute inset-0 z-50 bg-dark-bg flex flex-col"
        >
            <div className="px-4 py-3 flex items-center gap-4 border-b border-white/5 bg-dark-bg shrink-0">
                <button
                    onClick={onClose}
                    className="p-2 text-gray-400 hover:text-white rounded-full transition-colors hover:bg-white/5"
                >
                    <FaArrowLeft size={16} />
                </button>
                <h2 className="text-lg font-bold text-text-main">{t.new_message}</h2>
            </div>

            <div className="p-4 border-b border-white/5">
                <div className="relative">
                    <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={14} />
                    <input
                        autoFocus
                        type="text"
                        placeholder={t.search_contacts}
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full bg-white/5 border border-white/5 rounded-xl pl-11 pr-4 py-3 text-white placeholder-gray-500 text-sm focus:outline-none focus:border-emerald-500/30 transition-all"
                    />
                </div>
            </div>

            <div className="flex-1 overflow-y-auto scrollbar-hide">
                {/* Fixed Actions */}
                <div className="p-2">
                    <button
                        onClick={onCreateGroup}
                        className="w-full flex items-center gap-4 p-3 hover:bg-white/[0.04] rounded-xl transition-all group"
                    >
                        <div className="w-10 h-10 bg-emerald-500/10 rounded-full flex items-center justify-center text-emerald-400 group-hover:bg-emerald-500 group-hover:text-dark-bg transition-all shadow-sm">
                            <FaUsers size={18} />
                        </div>
                        <span className="text-sm font-medium text-white">{t.new_group_title}</span>
                    </button>
                    <button
                        onClick={onAddContact}
                        className="w-full flex items-center gap-4 p-3 hover:bg-white/[0.04] rounded-xl transition-all group"
                    >
                        <div className="w-10 h-10 bg-emerald-500/10 rounded-full flex items-center justify-center text-emerald-400 group-hover:bg-emerald-500 group-hover:text-dark-bg transition-all shadow-sm">
                            <FaUserPlus size={18} />
                        </div>
                        <span className="text-sm font-medium text-white">{t.add_contact}</span>
                    </button>
                </div>

                <div className="h-px bg-white/5 mx-4 my-2" />

                {/* Local Contacts */}
                {filtered.length > 0 && (
                    <div className="mb-4">
                        <div className="px-4 py-2">
                            <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">{t.chats}</span>
                        </div>
                        {filtered.map((contact, i) => (
                            <button
                                key={i}
                                onClick={() => onSelectContact(contact)}
                                className="w-full flex items-center gap-4 px-4 py-3 hover:bg-white/[0.04] transition-all"
                            >
                                <img src={contact.avatar} alt="" className="w-11 h-11 rounded-full object-cover border border-white/10" />
                                <div className="flex-1 text-left">
                                    <h4 className="text-sm font-bold text-white">{contact.name}</h4>
                                    <p className="text-xs text-emerald-400/70">{t.online}</p>
                                </div>
                            </button>
                        ))}
                    </div>
                )}

                {/* Global Results (Telegram Style) */}
                {search.length >= 3 && (
                    <div className="mt-2">
                        <div className="px-4 py-2 flex items-center gap-2">
                            <span className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest">Global Search</span>
                            {loading && <div className="w-2 h-2 border-2 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin"></div>}
                        </div>

                        {globalUsers.length > 0 ? (
                            globalUsers.map((user, i) => (
                                <button
                                    key={i}
                                    onClick={() => onSelectContact({
                                        id: user.id,
                                        name: `@${user.username}`,
                                        avatar: user.avatar_url || `https://ui-avatars.com/api/?name=${user.username}&background=random&color=fff`,
                                    })}
                                    className="w-full flex items-center gap-4 px-4 py-3 hover:bg-white/[0.04] transition-all group"
                                >
                                    <div className="relative">
                                        <img
                                            src={user.avatar_url || `https://ui-avatars.com/api/?name=${user.username}&background=random&color=fff`}
                                            alt=""
                                            className="w-11 h-11 rounded-full object-cover border border-white/10 group-hover:border-emerald-500/50 transition-all"
                                        />
                                    </div>
                                    <div className="flex-1 text-left">
                                        <h4 className="text-sm font-bold text-white">@{user.username}</h4>
                                        <p className="text-xs text-gray-500 truncate">{user.email}</p>
                                    </div>
                                </button>
                            ))
                        ) : !loading && (
                            <div className="px-4 py-8 text-center bg-white/[0.01] rounded-2xl mx-2 border border-dashed border-white/5">
                                <p className="text-xs text-gray-600 italic">No global results for "{search}"</p>
                            </div>
                        )}
                    </div>
                )}

                {filtered.length === 0 && search.length < 3 && (
                    <div className="flex flex-col items-center justify-center py-12 text-gray-600">
                        <FaSearch size={32} className="mb-4 opacity-10" />
                        <p className="text-sm font-medium">{t.no_contacts}</p>
                    </div>
                )}
            </div>
        </motion.div>
    );
};

const CreateGroupOverlay = ({ onClose, contacts, onDone, t }) => {
    const [name, setName] = useState('');
    const [selected, setSelected] = useState([]);

    const toggleMember = (contact) => {
        setSelected(prev =>
            prev.find(c => c.name === contact.name)
                ? prev.filter(c => c.name !== contact.name)
                : [...prev, contact]
        );
    };

    return (
        <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="absolute inset-0 z-50 bg-dark-bg flex flex-col"
        >
            <div className="px-4 py-3 flex items-center justify-between border-b border-white/5 bg-dark-bg shrink-0">
                <div className="flex items-center gap-4">
                    <button onClick={onClose} className="p-2 text-gray-400 hover:text-white rounded-full transition-colors hover:bg-white/5">
                        <FaArrowLeft size={16} />
                    </button>
                    <h2 className="text-lg font-bold text-text-main">{t.new_group_title}</h2>
                </div>
                <button
                    disabled={!name.trim() || selected.length === 0}
                    onClick={() => onDone(name, selected)}
                    className="px-4 py-1.5 bg-emerald-500 text-dark-bg font-bold rounded-lg text-sm hover:bg-emerald-400 transition-all disabled:opacity-50"
                >
                    {t.create}
                </button>
            </div>

            <div className="p-4 bg-white/[0.02] border-b border-white/5">
                <input
                    autoFocus
                    type="text"
                    placeholder={t.group_name}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-transparent text-xl font-bold text-white placeholder-gray-600 outline-none pb-2 border-b-2 border-white/10 focus:border-emerald-500 transition-colors"
                />
                <p className="text-[10px] text-gray-500 mt-2 uppercase font-bold tracking-widest">{t.add_members} ({selected.length})</p>
            </div>

            <div className="flex-1 overflow-y-auto scrollbar-hide py-2">
                {contacts.map((contact, i) => {
                    const isSelected = selected.find(c => c.name === contact.name);
                    return (
                        <button
                            key={i}
                            onClick={() => toggleMember(contact)}
                            className="w-full flex items-center gap-4 px-4 py-3 hover:bg-white/[0.04] transition-all"
                        >
                            <div className="relative">
                                <img src={contact.avatar} alt="" className="w-11 h-11 rounded-full object-cover border border-white/10" />
                                {isSelected && (
                                    <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-emerald-500 rounded-full flex items-center justify-center border-2 border-dark-bg">
                                        <FaCheck size={8} className="text-dark-bg" />
                                    </div>
                                )}
                            </div>
                            <span className={`text-sm font-semibold flex-1 text-left ${isSelected ? 'text-emerald-400' : 'text-white'}`}>{contact.name}</span>
                        </button>
                    );
                })}
            </div>
        </motion.div>
    );
};

const AddContactOverlay = ({ onClose, onDone, handleStartChat, t }) => {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [searchResult, setSearchResult] = useState(null);
    const [isSearching, setIsSearching] = useState(false);

    const handleSearch = async () => {
        const cleanQuery = email.trim();
        if (!cleanQuery || cleanQuery.length < 2) return;
        setIsSearching(true);
        try {
            const isEmail = cleanQuery.includes('@');
            // Use ilike and broader search like the main search bar
            const orFilter = isEmail
                ? `email.eq."${cleanQuery}",username.ilike."%${cleanQuery}%",full_name.ilike."%${cleanQuery}%"`
                : `username.ilike."%${cleanQuery}%",email.ilike."%${cleanQuery}%",full_name.ilike."%${cleanQuery}%"`;

            const { data, error } = await supabase
                .from('profiles')
                .select('*')
                .or(orFilter)
                .limit(1)
                .maybeSingle();

            if (data) {
                setSearchResult(data);
                setName(data.full_name || `@${data.username}`);
            } else {
                setSearchResult(null);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setIsSearching(false);
        }
    };

    return (
        <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="absolute inset-0 z-50 bg-dark-bg flex flex-col"
        >
            <div className="px-4 py-3 flex items-center justify-between border-b border-white/5 bg-dark-bg shrink-0">
                <div className="flex items-center gap-4">
                    <button onClick={onClose} className="p-2 text-gray-400 hover:text-white rounded-full transition-colors hover:bg-white/5">
                        <FaArrowLeft size={16} />
                    </button>
                    <h2 className="text-lg font-bold text-text-main">Add Participant</h2>
                </div>
                <button
                    disabled={!email.trim() || email.length < 2}
                    onClick={() => {
                        handleStartChat(searchResult || email);
                    }}
                    className="px-4 py-1.5 bg-emerald-500 text-dark-bg font-bold rounded-lg text-sm hover:bg-emerald-400 transition-all disabled:opacity-50"
                >
                    Start Chat
                </button>
            </div>

            <div className="p-6 space-y-6">
                <div className="space-y-2">
                    <label className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest">Find by Email or Username</label>
                    <div className="relative group">
                        <input
                            autoFocus
                            type="text"
                            placeholder="user@example.com or @username"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            onBlur={handleSearch}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                    if (searchResult) {
                                        handleStartChat(searchResult);
                                        onClose();
                                    } else {
                                        handleSearch();
                                    }
                                }
                            }}
                            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-gray-600 outline-none focus:border-emerald-500 transition-colors"
                        />
                        <button
                            onClick={handleSearch}
                            className="absolute right-3 top-1/2 -translate-y-1/2 p-2 text-gray-500 hover:text-emerald-500"
                        >
                            {isSearching ? <div className="w-4 h-4 border-2 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin" /> : <FaSearch size={14} />}
                        </button>
                    </div>
                </div>

                {searchResult ? (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        onClick={() => {
                            handleStartChat(searchResult);
                            onClose();
                        }}
                        className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-4 cursor-pointer hover:bg-emerald-500/20 transition-colors group"
                    >
                        <img
                            src={searchResult.avatar_url || `https://ui-avatars.com/api/?name=${searchResult.username}&background=random&color=fff`}
                            className="w-12 h-12 rounded-full border border-emerald-500/30"
                        />
                        <div className="flex-1">
                            <h4 className="text-sm font-bold text-white">{searchResult.full_name || `@${searchResult.username}`}</h4>
                            <p className="text-xs text-text-dim">{searchResult.email}</p>
                        </div>
                        <div className="flex flex-col items-center gap-1">
                            <FaCheck className="text-emerald-500" />
                            <span className="text-[8px] font-black text-emerald-500 uppercase tracking-tighter opacity-0 group-hover:opacity-100 transition-opacity">Start Chat</span>
                        </div>
                    </motion.div>
                ) : email.trim().length >= 2 && !isSearching ? (
                    <div className="p-10 text-center bg-white/[0.02] rounded-3xl border border-white/5">
                        <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-4">
                            <FaSearch size={20} className="text-gray-600" />
                        </div>
                        <h3 className="text-sm font-bold text-white mb-1">User Not Found</h3>
                        <p className="text-xs text-gray-500 max-w-[150px] mx-auto">Make sure the email or username is correct</p>
                    </div>
                ) : email.includes('@') && !isSearching && (
                    <div className="space-y-2">
                        <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">{t.contact_name}</label>
                        <input
                            type="text"
                            placeholder="Display Name"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && onDone(name, email)}
                            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-gray-600 outline-none focus:border-emerald-500 transition-colors"
                        />
                    </div>
                )}
            </div>
        </motion.div>
    );
};

const ChatItem = ({ chat, index, activeChatId, currentUserId, onSelectChat, isPinned, onUnhideChat, isHiddenMode, isGhostMode }) => (
    <motion.div
        key={chat.id}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: index * 0.03 }}
        onClick={() => onSelectChat(chat)}
        className={clsx(
            "group flex items-center gap-3 p-3 my-0.5 rounded-xl transition-all cursor-pointer duration-200 border",
            activeChatId === chat.id
                ? (isHiddenMode ? "bg-violet-500/10 border-violet-500/20 shadow-lg shadow-violet-500/5" : "bg-emerald-500/10 border-emerald-500/20 shadow-lg shadow-emerald-500/5")
                : "border-transparent hover:bg-white/[0.04]"
        )}
    >
        {/* Avatar */}
        <div className="relative shrink-0">
            <img
                src={chat.user.avatar}
                alt={chat.user.name}
                className={clsx(
                    "w-12 h-12 rounded-full object-cover border transition-colors",
                    activeChatId === chat.id ? (isHiddenMode ? "border-violet-500" : "border-emerald-500") : "border-white/10 group-hover:border-emerald-500/50"
                )}
            />
            {!isGhostMode && chat.online && (
                <span className={clsx(
                    "absolute bottom-0 right-0 w-3 h-3 border-2 border-dark-bg rounded-full shadow-lg",
                    isHiddenMode ? "bg-violet-500 shadow-violet-500/20" : "bg-emerald-500 shadow-emerald-500/20"
                )}></span>
            )}
            {chat.isGroup && (
                <span className="absolute -top-0.5 -left-0.5 w-5 h-5 bg-[#1c242c] border border-white/10 rounded-full flex items-center justify-center text-[8px] text-gray-400 font-bold">
                    G
                </span>
            )}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0 flex flex-col justify-center h-full">
            <div className="flex justify-between items-baseline mb-1">
                <h3 className={clsx(
                    "font-semibold text-sm truncate pr-2 transition-colors",
                    activeChatId === chat.id ? "text-text-main" : "text-text-main/90 group-hover:text-text-main"
                )}>{chat.user.name}</h3>
                <div className="flex items-center gap-1.5 shrink-0">
                    {isPinned && (
                        <FaThumbtack size={8} className="text-gray-600 rotate-45" />
                    )}
                    <span className={clsx(
                        "text-[10px] font-medium whitespace-nowrap",
                        chat.unread > 0 ? (isHiddenMode ? "text-violet-400" : "text-emerald-400") : "text-gray-500"
                    )}>
                        {chat.time}
                    </span>
                </div>
            </div>

            <div className="flex justify-between items-center">
                <div className="flex items-center gap-1 flex-1 min-w-0 pr-2">
                    {chat.isDb && chat.lastMessageSenderId && String(chat.lastMessageSenderId).toLowerCase() === String(currentUserId).toLowerCase() && (
                        <div className="shrink-0">
                            {chat.lastMessageStatus === 'read' ? (
                                <div className="flex -space-x-1">
                                    <FaCheck size={9} className={isHiddenMode ? "text-violet-400" : "text-cyan-400"} />
                                    <FaCheck size={9} className={isHiddenMode ? "text-violet-400" : "text-cyan-400"} />
                                </div>
                            ) : (
                                <FaCheck size={9} className="text-gray-500" />
                            )}
                        </div>
                    )}
                    <p className={clsx(
                        "text-xs truncate transition-colors",
                        chat.unread > 0 ? "text-text-main font-medium" : "text-text-dim group-hover:text-text-dim/80",
                        activeChatId === chat.id ? (isHiddenMode ? "text-violet-200/70" : "text-emerald-200/70") : ""
                    )}>
                        {chat.typing ? (
                            <span className={clsx("italic", isHiddenMode ? "text-violet-400" : "text-emerald-400")}>typing...</span>
                        ) : (
                            chat.lastMessage
                        )}
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    {isHiddenMode && (
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                onUnhideChat(chat.id);
                            }}
                            className="p-1.5 rounded-lg bg-violet-500/10 text-violet-400 hover:bg-violet-500 hover:text-white transition-all text-[8px] font-black uppercase tracking-tighter"
                        >
                            Unhide
                        </button>
                    )}
                    {chat.unread > 0 && (
                        <div className={clsx(
                            "flex items-center justify-center text-dark-bg text-[9px] font-bold rounded-full shadow-lg",
                            isHiddenMode ? "bg-violet-500 shadow-violet-500/20" : "bg-emerald-500 shadow-emerald-500/20",
                            chat.unread > 9
                                ? "min-w-[20px] h-5 px-1.5"
                                : "w-5 h-5"
                        )}>
                            {chat.unread > 99 ? '99+' : chat.unread}
                        </div>
                    )}
                </div>
            </div>
        </div>
    </motion.div>
);

export default ChatList;
