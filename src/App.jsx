import { useState, useEffect } from 'react';
import { supabase } from './lib/supabase';
import { motion, AnimatePresence } from 'framer-motion';
import { translations } from './data/translations';
import ChatList from './components/ChatList';
import StatusList from './components/StatusList';
import SettingsScreen from './components/SettingsScreen';
import ChatWindow from './components/ChatWindow';
import StatusViewer from './components/StatusViewer';
import VideoCallScreen from './components/VideoCallScreen';
import BottomNavigation from './components/BottomNavigation';
import AuthScreen from './components/AuthScreen';

function App() {
  const [activeTab, setActiveTab] = useState('chats');
  const [selectedChat, setSelectedChat] = useState(null);
  const [selectedStatus, setSelectedStatus] = useState(null);
  const [activeCall, setActiveCall] = useState(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [darkMode, setDarkMode] = useState(true);
  const [language, setLanguage] = useState('English');
  const [initError, setInitError] = useState(null);
  const [hiddenChatIds, setHiddenChatIds] = useState(() => {
    const saved = localStorage.getItem('pulse_hidden_chats');
    return saved ? JSON.parse(saved) : [];
  });
  const [isGhostMode, setIsGhostMode] = useState(() => {
    return localStorage.getItem('pulse_ghost_mode') === 'true';
  });

  const [banInfo, setBanInfo] = useState(null);

  const onProfileUpdate = (newData) => {
    setUserProfile(prev => ({ ...prev, ...newData }));
  };

  const fetchProfile = async (userId) => {
    try {
      const { data: profile, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (profile) {
        const isBanned = profile.is_blocked || profile.is_blacklisted || (profile.blocked_until && new Date(profile.blocked_until) > new Date());
        if (isBanned) {
          handleLogout();
          setBanInfo({
            reason: profile.is_blacklisted ? "Черный список" : "Блокировка",
            until: profile.is_blacklisted ? "Навсегда" : (profile.blocked_until ? new Date(profile.blocked_until).toLocaleString() : "Навсегда")
          });
          return;
        }
        setUserProfile(profile);
      } else {
        // If profile doesn't exist (e.g. signed up before trigger), try to create it
        const { data: { session } } = await supabase.auth.getSession();
        if (session && session.user.id === userId) {
          const { error: insertError } = await supabase
            .from('profiles')
            .upsert({
              id: userId,
              email: session.user.email,
              username: session.user.user_metadata?.username || session.user.email.split('@')[0],
              avatar_url: null,
              full_name: null,
              bio: null,
              role: 'user', // Default role
              is_blocked: false
            });

          if (!insertError) {
            // Fetch again after creation
            const { data: newProfile } = await supabase
              .from('profiles')
              .select('*')
              .eq('id', userId)
              .single();
            if (newProfile) setUserProfile(newProfile);
          }
        }
      }
    } catch (err) {
      console.error("Error fetching/creating profile:", err);
    }
  };

  useEffect(() => {
    let isMounted = true;

    async function init() {
      try {
        // Initial session check
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();

        if (sessionError) throw sessionError;

        if (isMounted) {
          if (session) {
            setIsLoggedIn(true);
            await fetchProfile(session.user.id);
          } else {
            // Check if we have a mock login flag (for phone login demo)
            const localLogin = localStorage.getItem('pulse_isLoggedIn') === 'true';
            setIsLoggedIn(localLogin);
          }
        }
      } catch (err) {
        console.error("App init error:", err);
        if (isMounted) setInitError(err.message);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    init();
  }, []);

  // Heartbeat for online status
  const updateHeartbeat = async (userId) => {
    // Don't update last_seen if ghost mode is on
    if (localStorage.getItem('pulse_ghost_mode') === 'true') return;

    await supabase
      .from('profiles')
      .update({ last_seen: new Date().toISOString() })
      .eq('id', userId);
  };

  useEffect(() => {
    let heartbeatInterval;

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      const localLogin = localStorage.getItem('pulse_isLoggedIn') === 'true';
      if (session) {
        setIsLoggedIn(true);
        fetchProfile(session.user.id);

        // Start heartbeat
        updateHeartbeat(session.user.id);
        clearInterval(heartbeatInterval);
        heartbeatInterval = setInterval(() => updateHeartbeat(session.user.id), 30000);
      } else if (!localLogin) {
        setIsLoggedIn(false);
        setUserProfile(null);
        setSelectedChat(null);
        clearInterval(heartbeatInterval);
      }
      setLoading(false);
    });

    return () => {
      subscription.unsubscribe();
      clearInterval(heartbeatInterval);
    };
  }, []);

  // Dedicated Real-time Ban Monitor
  useEffect(() => {
    if (!isLoggedIn || !userProfile?.id) return;

    console.log("Setting up real-time ban monitor for:", userProfile.id);
    
    const channel = supabase
      .channel(`ban_monitor_${userProfile.id}`)
      .on(
        'postgres_changes',
        { 
          event: 'UPDATE', 
          schema: 'public', 
          table: 'profiles', 
          filter: `id=eq.${userProfile.id}` 
        },
        (payload) => {
          const updated = payload.new;
          const now = new Date();
          const isBlocked = updated.is_blocked && (!updated.blocked_until || new Date(updated.blocked_until) > now);
          const isBlacklisted = updated.is_blacklisted;

          if (isBlocked || isBlacklisted) {
            console.warn("RESTRICTION DETECTED IN REAL-TIME");
            
            // Set ban info before logging out so it can be displayed
            setBanInfo({
              reason: isBlacklisted ? "Постоянная блокировка (Blacklist)" : "Временная блокировка",
              until: isBlacklisted ? "Навсегда" : (updated.blocked_until ? new Date(updated.blocked_until).toLocaleString() : "Навсегда")
            });

            // Perform logout steps manually to ensure they are immediate
            localStorage.removeItem('pulse_isLoggedIn');
            localStorage.removeItem('pulse_active_chat_id');
            setIsLoggedIn(false);
            setUserProfile(null);
            setSelectedChat(null);
            supabase.auth.signOut();
          } else {
            // Update profile if not banned
            setUserProfile(updated);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [isLoggedIn, userProfile?.id]);

  // Extra guard: ifLoggedIn but no profile, try one more time
  useEffect(() => {
    if (isLoggedIn && !userProfile && !loading) {
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (session) fetchProfile(session.user.id);
      });
    }
  }, [isLoggedIn, userProfile, loading]);

  useEffect(() => {
    if (userProfile) {
      console.log("Current User Profile:", userProfile);
      const isActuallyAdmin = userProfile.role?.toLowerCase() === 'admin' || userProfile.is_admin === true;
      console.log("Is Admin Check:", isActuallyAdmin);
    }
  }, [userProfile]);

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
    } catch (err) {
      console.error("Logout error:", err);
    }
    localStorage.removeItem('pulse_isLoggedIn');
    localStorage.removeItem('pulse_active_chat_id');
    setIsLoggedIn(false);
    setUserProfile(null);
    setSelectedChat(null);
    setActiveTab('chats');
  };

  // Persist selected chat ID to localStorage
  useEffect(() => {
    if (selectedChat?.id) {
      localStorage.setItem('pulse_active_chat_id', selectedChat.id);
    }
  }, [selectedChat]);

  const handleDeleteChat = (chatId) => {
    setHiddenChatIds(prev => {
      const next = [...new Set([...prev, String(chatId)])];
      localStorage.setItem('pulse_hidden_chats', JSON.stringify(next));
      return next;
    });
    setSelectedChat(null);
  };

  const handleUnhideChat = (chatId) => {
    setHiddenChatIds(prev => {
      const next = prev.filter(id => id !== String(chatId));
      localStorage.setItem('pulse_hidden_chats', JSON.stringify(next));
      return next;
    });
  };

  const handleHideChat = (chatId) => {
    setHiddenChatIds(prev => {
      const next = [...new Set([...prev, String(chatId)])];
      localStorage.setItem('pulse_hidden_chats', JSON.stringify(next));
      return next;
    });
    setSelectedChat(null);
  };

  const t = translations[language] || translations.English;

  if (loading) {
    return (
      <div className="h-screen w-screen bg-black flex flex-col items-center justify-center p-6 text-center">
        {!initError ? (
          <div className="w-12 h-12 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin"></div>
        ) : (
          <div className="space-y-4">
            <div className="w-16 h-16 bg-red-500/10 text-red-500 rounded-2xl flex items-center justify-center mx-auto mb-2 text-2xl">⚠️</div>
            <h2 className="text-xl font-bold text-white">Initialization Failed</h2>
            <p className="text-gray-400 text-sm max-w-xs mx-auto">{initError}</p>
            <button
              onClick={() => window.location.reload()}
              className="px-6 py-2 bg-white/5 hover:bg-white/10 text-white text-xs font-bold rounded-xl transition-all border border-white/10"
            >
              RETRY
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={`flex h-screen w-screen overflow-hidden relative ${darkMode ? 'bg-black' : 'bg-gray-50 light-theme'}`}>
      {/* GLOBAL BAN OVERLAY */}
      <AnimatePresence>
        {banInfo && (
          <div className="fixed inset-0 z-[9999] flex items-center justify-center p-6 sm:p-12">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-red-950/90 backdrop-blur-3xl"
            />
            <motion.div
              initial={{ scale: 0.8, opacity: 0, y: 100 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.8, opacity: 0, y: 100 }}
              className="relative w-full max-w-sm bg-red-600 border-4 border-white/20 rounded-[4rem] p-12 shadow-[0_0_150px_rgba(220,38,38,0.6)] flex flex-col items-center text-center text-white"
            >
              <div className="w-28 h-28 rounded-full bg-white/10 flex items-center justify-center mb-8 animate-pulse shadow-inner">
                <span className="text-6xl">🚫</span>
              </div>
              
              <h2 className="text-4xl font-black uppercase mb-4 tracking-tighter leading-none">
                Доступ<br/>закрыт
              </h2>
              
              <div className="space-y-4 mb-10 w-full">
                <div className="bg-black/20 rounded-3xl p-5 border border-white/5">
                  <p className="text-[10px] uppercase font-black tracking-[0.2em] opacity-50 mb-1">Статус</p>
                  <p className="text-sm font-bold">{banInfo.reason}</p>
                </div>
                
                <div className="bg-black/20 rounded-3xl p-5 border border-white/10 shadow-inner">
                  <p className="text-[10px] uppercase font-black tracking-[0.2em] opacity-50 mb-1">Разблокировка</p>
                  <p className="text-xl font-black text-white">{banInfo.until}</p>
                </div>
              </div>

              <button
                onClick={() => setBanInfo(null)}
                className="w-full py-5 rounded-[2.5rem] bg-white text-red-600 text-xl font-black uppercase tracking-widest hover:scale-105 active:scale-95 transition-all shadow-[0_15px_30px_rgba(0,0,0,0.2)]"
              >
                ОК
              </button>
              
              <p className="mt-6 text-[10px] font-black uppercase tracking-widest opacity-40">
                ID: {userProfile?.id?.slice(0,8) || 'Unknown'}
              </p>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {!isLoggedIn ? (
        <AuthScreen onLogin={() => {
          localStorage.setItem('pulse_isLoggedIn', 'true');
          setIsLoggedIn(true);
        }} />
      ) : (
        <>
          {/* LEFT SIDEBAR */}
          <div className="w-full md:w-[400px] flex-shrink-0 flex flex-col border-r border-dark-border bg-dark-bg z-20 relative">
            <div className="flex-1 overflow-hidden relative">
              <AnimatePresence mode="wait">
                {activeTab === 'chats' && (
                  <motion.div key="chats" className="h-full absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    <ChatList
                      onSelectChat={(chat) => {
                        setSelectedChat(chat);
                        if (activeTab !== 'chats') setActiveTab('chats');
                      }}
                      activeChatId={selectedChat?.id}
                      currentUserId={userProfile?.id}
                      language={language}
                      hiddenChatIds={hiddenChatIds}
                      onUnhideChat={handleUnhideChat}
                      isGhostMode={isGhostMode}
                      userProfile={userProfile}
                      setIsGhostMode={(val) => {
                        setIsGhostMode(val);
                        localStorage.setItem('pulse_ghost_mode', String(val));
                      }}
                    />
                  </motion.div>
                )}
                {activeTab === 'status' && (
                  <motion.div key="status" className="h-full absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    <StatusList onSelectStatus={setSelectedStatus} language={language} userProfile={userProfile} />
                  </motion.div>
                )}
                {activeTab === 'settings' && (
                  <motion.div key="settings" className="h-full absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    <SettingsScreen
                      onBack={() => setActiveTab('chats')}
                      onLogout={handleLogout}
                      userProfile={userProfile}
                      onProfileUpdate={onProfileUpdate}
                      darkMode={darkMode}
                      setDarkMode={setDarkMode}
                      language={language}
                      setLanguage={setLanguage}
                      isGhostMode={isGhostMode}
                      setIsGhostMode={(val) => {
                        setIsGhostMode(val);
                        localStorage.setItem('pulse_ghost_mode', String(val));
                        if (!val && userProfile?.id) {
                          updateHeartbeat(userProfile.id);
                        }
                      }}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Bottom Navigation (Inside Sidebar) */}
            <div className="flex-shrink-0 z-30 pb-3 bg-dark-bg border-t border-dark-border">
              <BottomNavigation
                activeTab={activeTab}
                onTabChange={(tab) => setActiveTab(tab)}
                language={language}
              />
            </div>
          </div>

          {/* RIGHT MAIN CONTENT */}
          <div className={`flex-1 bg-dark-bg flex-col z-50 md:z-auto md:relative md:inset-auto ${selectedChat ? "flex fixed inset-0" : "hidden md:flex"}`}>
            {selectedChat ? (
              <ChatWindow
                chat={selectedChat}
                currentUserId={userProfile?.id}
                userProfile={userProfile}
                onBack={() => setSelectedChat(null)}
                onStartCall={(callType) => setActiveCall({ ...selectedChat, callType })}
                language={language}
                onDeleteChat={handleDeleteChat}
                onHideChat={handleHideChat}
                isGhostMode={isGhostMode}
              />
            ) : (
              /* Placeholder State */
              <div className="flex-1 flex flex-col items-center justify-center text-gray-500 select-none relative overflow-hidden">
                {/* Subtle animated background */}
                <div className="absolute inset-0 opacity-[0.02] bg-[url('https://www.transparenttextures.com/patterns/dark-matter.png')]"></div>
                <div className="absolute inset-0 bg-gradient-to-br from-emerald-900/5 via-transparent to-violet-900/5"></div>

                <div className="relative z-10 flex flex-col items-center">
                  <motion.div
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.5, ease: 'easeOut' }}
                    className="w-28 h-28 bg-white/[0.03] rounded-3xl flex items-center justify-center mb-8 border border-white/5 shadow-2xl"
                  >
                    <span className="text-5xl filter grayscale opacity-40">💬</span>
                  </motion.div>

                  <motion.h2
                    initial={{ y: 10, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.1, duration: 0.4 }}
                    className="text-2xl font-bold text-text-main mb-3"
                  >
                    {t.welcome || "Welcome to Pulse"}
                  </motion.h2>

                  <motion.p
                    initial={{ y: 10, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.2, duration: 0.4 }}
                    className="text-text-dim text-sm mb-8 max-w-[300px] text-center"
                  >
                    It's quiet here. Start your first conversation by searching for an email address in the search bar.
                  </motion.p>

                  <motion.div
                    initial={{ y: 10, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.3, duration: 0.4 }}
                    className="flex items-center gap-3"
                  >
                    <div className="px-5 py-2.5 bg-white/[0.03] rounded-full text-xs text-text-dim border border-dark-border flex items-center gap-2">
                      <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full shadow-[0_0_6px_#10b981]"></span>
                      {t.encrypted}
                    </div>
                  </motion.div>
                </div>
              </div>
            )}
          </div>

          <AnimatePresence>
            {selectedStatus && (
              <StatusViewer
                key="statusViewer"
                status={selectedStatus}
                onClose={() => setSelectedStatus(null)}
              />
            )}

            {activeCall && (
              <VideoCallScreen
                key="videoCall"
                contact={activeCall}
                onClose={() => setActiveCall(null)}
              />
            )}
          </AnimatePresence>
        </>
      )}
    </div>
  );
}

export default App;
