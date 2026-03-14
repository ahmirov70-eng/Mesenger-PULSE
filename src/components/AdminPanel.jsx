import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaShieldAlt, FaUserShield, FaBan, FaLockOpen, FaSearch, FaTimes } from 'react-icons/fa';
import { supabase } from '../lib/supabase';

export const AdminPanel = ({ t, onClose }) => {
    const [users, setUsers] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [stats, setStats] = useState({ total: 0 });

    useEffect(() => {
        fetchUsers();
    }, []);

    const [durationPicker, setDurationPicker] = useState(null);
    const [confirmModal, setConfirmModal] = useState(null);
    const [finalActionConfirm, setFinalActionConfirm] = useState(null);

    const fetchUsers = async () => {
        setIsLoading(true);
        try {
            const { data, error } = await supabase
                .from('profiles')
                .select('*')
                .order('created_at', { ascending: false });

            if (error) throw error;
            setUsers(data || []);
            setStats({ total: data?.length || 0 });
        } catch (err) {
            console.error("Fetch users error:", err);
        } finally {
            setIsLoading(false);
        }
    };

    const applyAction = (duration, label) => {
        if (!durationPicker) return;
        setFinalActionConfirm({
            ...durationPicker,
            duration,
            label
        });
        setDurationPicker(null);
    };

    const handleFinalAction = async () => {
        if (!finalActionConfirm) return;
        const { user, type, duration } = finalActionConfirm;
        
        let until = null;
        if (duration !== 'perm') {
            until = new Date(Date.now() + duration * 60000).toISOString();
        }

        const updates = { is_blocked: true, blocked_until: until };

        try {
            const { error } = await supabase
                .from('profiles')
                .update(updates)
                .eq('id', user.id);
            if (error) throw error;
            setFinalActionConfirm(null);
            fetchUsers();
        } catch (err) {
            alert(err.message + "\n\nDid you add columns in Supabase? Run SQL:\nALTER TABLE profiles ADD COLUMN blocked_until TIMESTAMP WITH TIME ZONE;");
        }
    };

    const handleConfirmAction = async () => {
        if (!confirmModal) return;
        const { user, type } = confirmModal;
        
        const updates = { is_blocked: false, blocked_until: null };

        try {
            const { error } = await supabase
                .from('profiles')
                .update(updates)
                .eq('id', user.id);
            if (error) throw error;
            setConfirmModal(null);
            fetchUsers();
        } catch (err) {
            alert(err.message);
        }
    };

    const toggleAdmin = async (user) => {
        const newRole = user.role?.toLowerCase() === 'admin' ? 'user' : 'admin';
        try {
            const { error } = await supabase
                .from('profiles')
                .update({ role: newRole })
                .eq('id', user.id);
            if (error) throw error;
            fetchUsers();
        } catch (err) {
            alert(err.message);
        }
    };

    const toggleBlock = async (user) => {
        if (!user.is_blocked) {
            setDurationPicker({ user, type: 'ban' });
            return;
        }
        setConfirmModal({ user, type: 'unban' });
    };

    const toggleBlacklist = async (user) => {
        const newStatus = !user.is_blacklisted;
        try {
            const { error } = await supabase
                .from('profiles')
                .update({ is_blacklisted: newStatus })
                .eq('id', user.id);
            if (error) throw error;
            fetchUsers();
        } catch (err) {
            alert(err.message);
        }
    };

    const DURATIONS = [
        { label: '1h', value: 60, color: 'emerald' },
        { label: '1d', value: 1440, color: 'emerald' },
        { label: '1w', value: 10080, color: 'emerald' },
        { label: 'Perm', value: 'perm', color: 'red' },
    ];

    return (
        <div className="px-4 pt-4 pb-10 space-y-6 relative h-full">
            <AnimatePresence>
                {confirmModal && (
                    <div className="fixed inset-0 z-[120] flex items-center justify-center p-6">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setConfirmModal(null)}
                            className="absolute inset-0 bg-black/60 backdrop-blur-md"
                        />
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0, y: 20 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.9, opacity: 0, y: 20 }}
                            className="relative w-full max-w-[280px] bg-[#1c242c] border border-white/10 rounded-[2.5rem] p-8 shadow-2xl flex flex-col items-center text-center"
                        >
                            <div className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-500 flex items-center justify-center mb-4">
                                <FaLockOpen size={24} />
                            </div>
                            <h4 className="text-xl font-black text-white mb-1">
                                Unban
                            </h4>
                            <p className="text-[10px] text-gray-500 uppercase tracking-widest mb-8 leading-tight">
                                Are you sure to restore access for<br/>
                                <span className="text-emerald-500">{confirmModal.user.username || confirmModal.user.email?.split('@')[0]}</span>?
                            </p>
                            
                            <button
                                onClick={handleConfirmAction}
                                className="w-full py-4 rounded-[1.5rem] bg-emerald-500 text-[#0b0b0b] text-xs font-black uppercase tracking-widest hover:bg-emerald-400 transition-all active:scale-95 shadow-lg shadow-emerald-500/20"
                            >
                                Confirm
                            </button>

                            <button
                                onClick={() => setConfirmModal(null)}
                                className="mt-6 text-[11px] text-gray-500 hover:text-white uppercase font-black tracking-widest transition-colors"
                            >
                                {t.cancel}
                            </button>
                        </motion.div>
                    </div>
                )}

                {durationPicker && (
                    <div className="fixed inset-0 z-[110] flex items-center justify-center p-6">
                         <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setDurationPicker(null)}
                            className="absolute inset-0 bg-black/60 backdrop-blur-md"
                        />
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0, y: 20 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.9, opacity: 0, y: 20 }}
                            className="relative w-full max-w-[280px] bg-[#1c242c] border border-white/10 rounded-[2.5rem] p-8 shadow-2xl flex flex-col items-center text-center"
                        >
                            <div className="w-16 h-16 rounded-full bg-red-500/20 text-red-500 flex items-center justify-center mb-4">
                                <FaBan size={24} />
                            </div>
                            
                            <h4 className="text-xl font-black text-white mb-1">
                                Ban
                            </h4>
                            <p className="text-[10px] text-gray-500 uppercase tracking-widest mb-8 leading-tight">
                                Select period for<br/>
                                <span className="text-emerald-500">{durationPicker.user.username || durationPicker.user.email?.split('@')[0]}</span>
                            </p>

                            <div className="grid grid-cols-2 gap-3 w-full">
                                {DURATIONS.map((dur) => (
                                    <button
                                        key={dur.label}
                                        onClick={() => applyAction(dur.value, dur.label)}
                                        className={`py-4 rounded-[1.5rem] bg-white/5 border border-white/5 text-[11px] font-black uppercase tracking-widest transition-all active:scale-95 ${dur.color === 'red' ? 'hover:border-red-500/50 hover:bg-red-500/10 hover:text-red-500 text-red-400' : 'hover:border-emerald-500/50 hover:bg-emerald-500/10 hover:text-emerald-500 text-emerald-400'}`}
                                    >
                                        {dur.label}
                                    </button>
                                ))}
                            </div>

                            <button
                                onClick={() => setDurationPicker(null)}
                                className="mt-8 text-[11px] text-gray-500 hover:text-white uppercase font-black tracking-widest transition-colors"
                            >
                                {t.cancel}
                            </button>
                        </motion.div>
                    </div>
                )}

                {finalActionConfirm && (
                    <div className="fixed inset-0 z-[130] flex items-center justify-center p-6">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setFinalActionConfirm(null)}
                            className="absolute inset-0 bg-black/80 backdrop-blur-xl"
                        />
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0, y: 30 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.9, opacity: 0, y: 30 }}
                            className="relative w-full max-w-[300px] bg-red-600 border-4 border-white/10 rounded-[3rem] p-10 shadow-[0_0_50px_rgba(220,38,38,0.3)] flex flex-col items-center text-center text-white"
                        >
                            <div className="w-20 h-20 rounded-full bg-white/20 flex items-center justify-center mb-6 animate-pulse">
                                <FaBan size={32} />
                            </div>
                            
                            <h4 className="text-2xl font-black uppercase mb-1">
                                BAN
                            </h4>
                            <p className="text-[11px] font-bold uppercase tracking-widest mb-10 opacity-80">
                                FOR {finalActionConfirm.label === 'Perm' ? 'EVER' : finalActionConfirm.label}
                            </p>

                            <button
                                onClick={handleFinalAction}
                                className="w-full py-5 rounded-[2rem] bg-white text-red-600 text-lg font-black uppercase tracking-widest hover:scale-105 active:scale-95 transition-all shadow-2xl mb-4"
                            >
                                BAN
                            </button>

                            <button
                                onClick={() => setFinalActionConfirm(null)}
                                className="text-[11px] font-black uppercase tracking-widest opacity-60 hover:opacity-100 transition-opacity"
                            >
                                {t.cancel}
                            </button>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Stats Summary Area */}
            <div className="grid grid-cols-1 gap-3">
                <div className="bg-emerald-500/5 border border-emerald-500/10 rounded-3xl p-5 relative overflow-hidden group">
                    <div className="absolute -right-2 -bottom-2 opacity-5 scale-150 rotate-12 group-hover:rotate-0 transition-transform duration-500">
                        <FaShieldAlt size={60} />
                    </div>
                    <h4 className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest mb-1">{t.total_users || "Total Users"}</h4>
                    <p className="text-3xl font-black text-white">{stats.total}</p>
                </div>
            </div>

            {/* Users List Title */}
            <div className="flex items-center justify-between px-1">
                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest">{t.user_management || "User Management"}</h3>
                <button onClick={fetchUsers} className="text-[10px] text-emerald-500 font-bold uppercase tracking-widest hover:text-emerald-400">Refresh</button>
            </div>

            {/* User List Items */}
            <div className="space-y-4 pb-20">
                {isLoading ? (
                    <div className="py-20 flex flex-col items-center justify-center space-y-4">
                        <div className="w-8 h-8 border-3 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin"></div>
                        <p className="text-[10px] text-gray-500 uppercase font-black tracking-widest">Loading Database...</p>
                    </div>
                ) : (
                    users.map((user) => (
                        <motion.div
                            layout
                            key={user.id}
                            className={`bg-white/[0.02] border border-white/5 rounded-3xl p-4 flex flex-col gap-4 group hover:bg-white/[0.04] transition-all relative ${user.is_blocked || user.is_blacklisted ? 'opacity-60' : ''}`}
                        >
                            <div className="flex items-center gap-4">
                                <div className="relative shrink-0">
                                    <img
                                        src={user.avatar_url || `https://ui-avatars.com/api/?name=${user.username || 'U'}&background=random&color=fff`}
                                        className="w-12 h-12 rounded-full object-cover border-2 border-white/10"
                                        alt=""
                                    />
                                    {user.role?.toLowerCase() === 'admin' && (
                                        <div className="absolute -top-1 -right-1 w-5 h-5 bg-emerald-500 rounded-full flex items-center justify-center border-2 border-[#161b22]">
                                            <FaUserShield size={8} className="text-[#0b0b0b]" />
                                        </div>
                                    )}
                                </div>

                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <h4 className="text-sm font-bold text-white truncate group-hover:text-emerald-400 transition-colors">
                                            {user.full_name || (user.username ? `@${user.username}` : user.email?.split('@')[0])}
                                        </h4>
                                        <div className="flex gap-1 flex-wrap">
                                            {user.is_blocked && (
                                                <span className="px-1.5 py-0.5 bg-red-500/10 text-red-500 text-[8px] font-black uppercase rounded border border-red-500/20">Blocked</span>
                                            )}
                                            {user.is_blacklisted && (
                                                <span className="px-1.5 py-0.5 bg-black text-white text-[8px] font-black uppercase rounded border border-white/20">Blacklisted</span>
                                            )}
                                        </div>
                                    </div>
                                    <p className="text-[10px] text-gray-500 truncate">{user.email}</p>
                                </div>
                            </div>

                            {/* Action Buttons */}
                            <div className="flex gap-2 border-t border-white/5 pt-3">
                                <button
                                    onClick={() => toggleAdmin(user)}
                                    className={`flex-1 h-9 rounded-xl flex items-center justify-center gap-2 text-[10px] font-bold uppercase tracking-wider transition-all ${user.role?.toLowerCase() === 'admin' ? 'bg-emerald-500 text-[#0b0b0b]' : 'bg-white/5 text-gray-500 hover:bg-emerald-500/10 hover:text-emerald-500'}`}
                                    title={user.role?.toLowerCase() === 'admin' ? t.revoke_admin : t.grant_admin}
                                >
                                    <FaUserShield size={12} />
                                    <span>{user.role?.toLowerCase() === 'admin' ? 'un-admin' : 'admin'}</span>
                                </button>
                                
                                 <button
                                    onClick={() => toggleBlock(user)}
                                    className={`flex-1 h-9 rounded-xl flex items-center justify-center gap-2 text-[10px] font-bold uppercase tracking-wider transition-all ${user.is_blocked ? 'bg-red-500 text-white' : 'bg-white/5 text-gray-500 hover:bg-red-500/10 hover:text-red-500'}`}
                                    title={user.is_blocked ? t.unblock_user_admin : t.block_user_admin}
                                >
                                    {user.is_blocked ? <FaLockOpen size={12} /> : <FaBan size={12} />}
                                    <span>{user.is_blocked ? 'unban' : 'ban'}</span>
                                </button>

                                <button
                                    onClick={() => toggleBlacklist(user)}
                                    className={`flex-1 h-9 rounded-xl flex items-center justify-center gap-2 text-[10px] font-bold uppercase tracking-wider transition-all ${user.is_blacklisted ? 'bg-black text-white border border-white/20' : 'bg-white/5 text-gray-500 hover:bg-black hover:text-white'}`}
                                    title={user.is_blacklisted ? t.remove_blacklist : t.blacklist}
                                >
                                    <FaShieldAlt size={12} />
                                    <span>{user.is_blacklisted ? t.unblacklist_btn : t.blacklist_btn}</span>
                                </button>
                            </div>
                        </motion.div>
                    ))
                )}

                {!isLoading && users.length === 0 && (
                    <div className="py-20 text-center text-gray-600">
                            <FaSearch size={40} className="mx-auto mb-4 opacity-10" />
                            <p className="text-xs uppercase font-bold tracking-widest">No users found</p>
                    </div>
                )}
            </div>
        </div>
    );
};
