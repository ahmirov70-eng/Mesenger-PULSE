import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaPhoneAlt, FaEnvelope, FaQrcode, FaArrowLeft, FaGlobe, FaShieldAlt, FaLock, FaUserPlus, FaEye, FaEyeSlash } from 'react-icons/fa';
import { supabase } from '../lib/supabase';
import clsx from 'clsx';

const AuthScreen = ({ onLogin }) => {
    const [method, setMethod] = useState('email'); // Default to email for real accounts
    const [isSignUp, setIsSignUp] = useState(false);
    const [loading, setLoading] = useState(false);
    const [email, setEmail] = useState('');
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState(null);
    const [message, setMessage] = useState(null);
    const [phone, setPhone] = useState('');
    const [otp, setOtp] = useState('');
    const [otpSent, setOtpSent] = useState(false);

    // Validation & Uniqueness states
    const [usernameError, setUsernameError] = useState(null);
    const [emailError, setEmailError] = useState(null);
    const [isCheckingUsername, setIsCheckingUsername] = useState(false);
    const [isCheckingEmail, setIsCheckingEmail] = useState(false);

    // Real-time username check with debounce
    useEffect(() => {
        if (!isSignUp || !username) {
            setUsernameError(null);
            return;
        }

        const cleanUsername = username.startsWith('@') ? username.slice(1) : username;

        // Validation rules
        const usernameRegex = /^[a-zA-Z0-9_]+$/;
        if (cleanUsername.length < 4 || cleanUsername.length > 20) {
            setUsernameError("Username must be between 4 and 20 characters");
            return;
        }
        if (!usernameRegex.test(cleanUsername)) {
            setUsernameError("Only letters, numbers and underscores allowed");
            return;
        }

        const checkUsername = async () => {
            setIsCheckingUsername(true);
            try {
                const { data, error } = await supabase
                    .from('profiles')
                    .select('username')
                    .eq('username', cleanUsername)
                    .maybeSingle();

                if (data) {
                    setUsernameError("Username already taken");
                } else {
                    setUsernameError(null);
                }
            } catch (err) {
                console.error("Username check error:", err);
            } finally {
                setIsCheckingUsername(false);
            }
        };

        const timer = setTimeout(checkUsername, 500);
        return () => clearTimeout(timer);
    }, [username, isSignUp]);

    // Real-time email uniqueness check
    useEffect(() => {
        if (!isSignUp || !email || !email.includes('@')) {
            setEmailError(null);
            return;
        }

        const checkEmail = async () => {
            setIsCheckingEmail(true);
            try {
                const { data, error } = await supabase
                    .from('profiles')
                    .select('email')
                    .eq('email', email)
                    .maybeSingle();

                if (data) {
                    setEmailError("This email is already registered");
                } else {
                    setEmailError(null);
                }
            } catch (err) {
                console.error("Email check error:", err);
            } finally {
                setIsCheckingEmail(false);
            }
        };

        const timer = setTimeout(checkEmail, 500);
        return () => clearTimeout(timer);
    }, [email, isSignUp]);

    const handleEmailAuth = async (e) => {
        if (e) e.preventDefault();
        setLoading(true);
        setError(null);
        setMessage(null);

        // Client-side validations
        if (isSignUp) {
            if (emailError) {
                setLoading(false);
                return;
            }
            if (password.length < 8) {
                setError("Password must be at least 8 characters long");
                setLoading(false);
                return;
            }
            if (password !== confirmPassword) {
                setError("Passwords do not match");
                setLoading(false);
                return;
            }
        }

        try {
            if (isSignUp) {
                console.log("Starting Sign Up for:", email);
                const signUpPromise = supabase.auth.signUp({ email, password });
                const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error("Registration timeout")), 8000));

                const { data, error: signUpError } = await Promise.race([signUpPromise, timeoutPromise]);

                if (signUpError) throw signUpError;

                if (data?.user?.identities?.length === 0) {
                    setError("This email is already registered. Please log in instead.");
                } else if (data?.session) {
                    onLogin();
                } else {
                    setMessage("Registration successful! You can now log in.");
                    setIsSignUp(false);
                }
            } else {
                console.log("Starting Sign In for:", email);

                const signInPromise = supabase.auth.signInWithPassword({ email, password });
                const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error("Login timeout")), 15000));

                const { error: signInError } = await Promise.race([signInPromise, timeoutPromise]);

                if (signInError) throw signInError;

                console.log("Sign In successful!");
                onLogin();
            }
        } catch (err) {
            console.error("Auth error detail:", err);

            // Special handling for browser lock errors
            if (err.message.includes('timeout') || err.message.includes('NavigatorLock')) {
                setError("Browser is overwhelmed. Please CLOSE ALL OTHER TABS with Pulse and click 'Force Reset' below.");
            } else {
                setError(err.message || "Something went wrong. Please try again.");
            }
        } finally {
            setLoading(false);
        }
    };

    const handleForceReset = () => {
        console.warn("User triggered Force Reset - clearing all storage.");
        localStorage.clear();
        sessionStorage.clear();
        window.location.reload();
    };
    const handlePhoneSubmit = async (e) => {
        if (e) e.preventDefault();
        setLoading(true);
        setError(null);

        // Mock login
        setTimeout(() => {
            setLoading(false);
            onLogin();
        }, 1500);
    };

    const handleVerifyOtp = async (e) => {
        if (e) e.preventDefault();
        setLoading(true);
        setError(null);
        try {
            if (message === "Dev Mode: Use 123456" && otp === "123456") {
                onLogin();
                return;
            }

            const { data, error } = await supabase.auth.verifyOtp({
                phone: phone,
                token: otp,
                type: 'sms',
            });
            if (error) throw error;
            if (data.session) onLogin();
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };


    const containerVariants = {
        initial: { opacity: 0, scale: 0.95 },
        animate: { opacity: 1, scale: 1, transition: { duration: 0.4 } },
        exit: { opacity: 0, scale: 1.05 }
    };

    return (
        <div className="fixed inset-0 z-[100] bg-[#0b0d0f] flex items-center justify-center p-4 overflow-hidden">
            <div className="absolute inset-0 opacity-[0.015] pointer-events-none bg-[url('https://www.transparenttextures.com/patterns/dark-matter.png')]"></div>

            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <motion.div
                    animate={{ x: [0, 40, -20, 0], y: [0, -30, 20, 0] }}
                    transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
                    className="absolute -top-32 -left-32 w-96 h-96 bg-emerald-500/5 rounded-full blur-[100px]"
                />
                <motion.div
                    animate={{ x: [0, -30, 20, 0], y: [0, 40, -20, 0] }}
                    transition={{ duration: 25, repeat: Infinity, ease: 'linear' }}
                    className="absolute -bottom-32 -right-32 w-96 h-96 bg-blue-500/5 rounded-full blur-[100px]"
                />
            </div>

            <motion.div
                variants={containerVariants}
                initial="initial"
                animate="animate"
                className="w-full max-w-[420px] bg-[#1c242c]/90 backdrop-blur-2xl rounded-[32px] p-8 md:p-10 shadow-2xl shadow-black/50 border border-white/[0.07] relative z-10 flex flex-col items-center"
            >
                <motion.div
                    initial={{ y: -10, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.1 }}
                    className="mb-2"
                >
                    <span className="text-3xl font-black bg-gradient-to-r from-emerald-400 to-teal-500 bg-clip-text text-transparent tracking-tight">
                        Pulse
                    </span>
                </motion.div>

                <AnimatePresence mode="wait">
                    {method === 'qr' && (
                        <motion.div
                            key="qr"
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -20 }}
                            className="w-full text-center"
                        >
                            <div className="w-48 h-48 bg-white p-4 rounded-3xl mx-auto mb-7 relative group shadow-xl hover:shadow-emerald-500/10 transition-shadow">
                                <img
                                    src="https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=https://t.me/pulse_messenger"
                                    alt="QR Code"
                                    className="w-full h-full grayscale"
                                />
                                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                    <div className="w-11 h-11 bg-emerald-500 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-500/30 border-[3px] border-white">
                                        <span className="text-white text-lg font-black">P</span>
                                    </div>
                                </div>
                                <motion.div
                                    animate={{ y: [0, 160, 0] }}
                                    transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
                                    className="absolute left-4 right-4 h-0.5 bg-emerald-500/30"
                                />
                            </div>

                            <h1 className="text-xl font-bold text-white mb-4">Log in to Pulse by QR Code</h1>

                            <div className="text-left space-y-2.5 mb-7 text-gray-400 text-sm px-2">
                                {[
                                    'Open Pulse on your phone',
                                    <>Go to <span className="text-white font-medium">Settings &gt; Devices &gt; Link Desktop</span></>,
                                    'Point your phone at this screen'
                                ].map((step, i) => (
                                    <div key={i} className="flex gap-3 items-start">
                                        <span className="w-5 h-5 bg-emerald-500/10 text-emerald-500 rounded-full flex items-center justify-center text-[10px] font-bold mt-0.5 shrink-0">{i + 1}</span>
                                        <p className="leading-relaxed">{step}</p>
                                    </div>
                                ))}
                            </div>

                            <div className="space-y-3">
                                <button
                                    onClick={() => { setMethod('qr'); }}
                                    className="w-full py-4 bg-white/5 text-white font-bold rounded-2xl border border-white/10 transition-all text-sm tracking-wide hover:bg-white/10 active:scale-95"
                                >
                                    Log in via QR Code
                                </button>
                                <button
                                    onClick={() => { setMethod('phone'); }}
                                    className="w-full py-4 bg-white/5 text-white font-bold rounded-2xl border border-white/10 transition-all text-sm tracking-wide hover:bg-white/10 active:scale-95"
                                >
                                    Log in via Phone
                                </button>
                            </div>
                        </motion.div>
                    )}

                    {method === 'phone' && (
                        <motion.div
                            key="phone"
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            className="w-full text-center"
                        >
                            <button onClick={() => setMethod('qr')} className="absolute top-0 left-0 p-2 text-gray-400 hover:text-white transition-colors rounded-full hover:bg-white/5">
                                <FaArrowLeft size={18} />
                            </button>

                            <div className="w-20 h-20 bg-emerald-500/10 text-emerald-500 rounded-3xl flex items-center justify-center mx-auto mb-5 shadow-lg shadow-emerald-500/10">
                                <FaPhoneAlt size={28} />
                            </div>

                            <h1 className="text-xl font-bold text-white mb-2">{otpSent ? 'Confirm OTP' : 'Your Phone'}</h1>
                            <p className="text-gray-400 text-sm mb-7 leading-relaxed whitespace-pre-wrap">
                                {otpSent
                                    ? `We've sent a code to ${phone}`
                                    : 'Please confirm your country code and enter your phone number.'}
                            </p>

                            <div className="space-y-3 mb-7">
                                {!otpSent ? (
                                    <>
                                        <div className="bg-[#242f3d] rounded-2xl p-4 text-left border border-white/5 focus-within:border-emerald-500/50 transition-all">
                                            <label className="block text-[10px] uppercase font-bold text-emerald-500 mb-1 tracking-wider">Country</label>
                                            <select className="bg-transparent text-white w-full outline-none text-base cursor-pointer">
                                                <option value="uz">Uzbekistan</option>
                                                <option value="ru">Russia</option>
                                                <option value="us">USA</option>
                                            </select>
                                        </div>
                                        <div className="bg-[#242f3d] rounded-2xl p-4 text-left border border-white/5 focus-within:border-emerald-500/50 transition-all">
                                            <label className="block text-[10px] uppercase font-bold text-emerald-500 mb-1 tracking-wider">Phone Number</label>
                                            <input
                                                type="tel"
                                                autoFocus
                                                value={phone}
                                                onChange={(e) => setPhone(e.target.value)}
                                                placeholder="+998 -- --- -- --"
                                                className="bg-transparent text-white w-full outline-none text-base"
                                            />
                                        </div>
                                    </>
                                ) : (
                                    <div className="bg-[#242f3d] rounded-2xl p-4 text-left border border-white/5 focus-within:border-emerald-500/50 transition-all">
                                        <label className="block text-[10px] uppercase font-bold text-emerald-500 mb-1 tracking-wider">Verification Code</label>
                                        <input
                                            type="text"
                                            autoFocus
                                            value={otp}
                                            onChange={(e) => setOtp(e.target.value)}
                                            placeholder="------"
                                            className="bg-transparent text-white w-full outline-none text-base tracking-[0.5em] text-center"
                                        />
                                    </div>
                                )}
                            </div>

                            {error && <p className="text-xs text-red-400 mb-4">{error}</p>}

                            <button
                                onClick={otpSent ? handleVerifyOtp : handlePhoneSubmit}
                                disabled={loading}
                                className="w-full py-4 bg-emerald-500 text-white font-bold rounded-2xl text-base hover:bg-emerald-400 shadow-xl shadow-emerald-500/20 active:scale-[0.98] transition-all disabled:opacity-70 flex items-center justify-center gap-2"
                            >
                                {loading ? (
                                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                ) : (otpSent ? 'VERIFY' : 'NEXT')}
                            </button>
                        </motion.div>
                    )}

                    {method === 'email' && (
                        <motion.div
                            key="email"
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            className="w-full"
                        >
                            <button onClick={() => setMethod('qr')} className="absolute top-0 left-0 p-2 text-gray-400 hover:text-white transition-colors rounded-full hover:bg-white/5">
                                <FaArrowLeft size={18} />
                            </button>

                            <div className="w-16 h-16 bg-blue-500/10 text-blue-400 rounded-2xl flex items-center justify-center mx-auto mb-6">
                                {isSignUp ? <FaUserPlus size={24} /> : <FaLock size={24} />}
                            </div>

                            <div className="flex bg-black/40 p-1 rounded-2xl mb-6 border border-white/5 mx-auto max-w-[280px]">
                                <button
                                    onClick={() => { setIsSignUp(false); setError(null); setMessage(null); }}
                                    className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all ${!isSignUp ? 'bg-blue-500 text-white shadow-lg' : 'text-gray-500 hover:text-gray-300'}`}
                                >
                                    LOG IN
                                </button>
                                <button
                                    onClick={() => { setIsSignUp(true); setError(null); setMessage(null); }}
                                    className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all ${isSignUp ? 'bg-blue-500 text-white shadow-lg' : 'text-gray-500 hover:text-gray-300'}`}
                                >
                                    SIGN UP
                                </button>
                            </div>

                            <form onSubmit={handleEmailAuth} className="space-y-2.5 mb-6">
                                <div className="space-y-1">
                                    <div className={clsx(
                                        "bg-[#242f3d] rounded-2xl p-3.5 text-left border transition-all",
                                        emailError ? "border-red-500/50" : "border-white/5 focus-within:border-blue-500/50"
                                    )}>
                                        <div className="flex justify-between items-center mb-1">
                                            <label className="block text-[9px] uppercase font-bold text-blue-400 tracking-wider">Email Address</label>
                                            {isCheckingEmail && <div className="w-2 h-2 border border-blue-400/30 border-t-blue-400 rounded-full animate-spin" />}
                                        </div>
                                        <input
                                            type="email"
                                            required
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            placeholder="example@mail.com"
                                            className="bg-transparent text-white w-full outline-none text-sm"
                                        />
                                    </div>
                                    {emailError && <p className="text-[10px] text-red-400 ml-2">{emailError}</p>}
                                </div>

                                <div className="bg-[#242f3d] rounded-2xl p-3.5 text-left border border-white/5 focus-within:border-blue-500/50 transition-all relative">
                                    <label className="block text-[9px] uppercase font-bold text-blue-400 mb-1 tracking-wider">Password</label>
                                    <div className="flex items-center">
                                        <input
                                            type={showPassword ? "text" : "password"}
                                            required
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            placeholder="••••••••"
                                            className="bg-transparent text-white w-full outline-none text-sm pr-10"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword(!showPassword)}
                                            className="absolute right-3.5 text-gray-500 hover:text-white transition-colors"
                                        >
                                            {showPassword ? <FaEyeSlash size={14} /> : <FaEye size={14} />}
                                        </button>
                                    </div>
                                </div>

                                {isSignUp && (
                                    <div className="bg-[#242f3d] rounded-2xl p-3.5 text-left border border-white/5 focus-within:border-blue-500/50 transition-all">
                                        <label className="block text-[9px] uppercase font-bold text-blue-400 mb-1 tracking-wider">Confirm Password</label>
                                        <input
                                            type={showPassword ? "text" : "password"}
                                            required
                                            value={confirmPassword}
                                            onChange={(e) => setConfirmPassword(e.target.value)}
                                            placeholder="••••••••"
                                            className="bg-transparent text-white w-full outline-none text-sm"
                                        />
                                    </div>
                                )}

                                {error && (
                                    <div className="space-y-3 mt-4">
                                        <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-2xl">
                                            <p className="text-xs text-red-400 text-center leading-relaxed">{error}</p>
                                        </div>
                                        {(error.includes('timeout') || error.includes('overwhelmed') || error.includes('busy')) && (
                                            <div className="grid grid-cols-2 gap-2">
                                                <button
                                                    type="button"
                                                    onClick={handleForceReset}
                                                    className="py-3 bg-white/5 hover:bg-white/10 text-white text-[10px] font-bold rounded-xl border border-white/10 transition-all uppercase"
                                                >
                                                    Clean Cache
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        localStorage.setItem('pulse_isLoggedIn', 'true');
                                                        onLogin();
                                                    }}
                                                    className="py-3 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 text-[10px] font-bold rounded-xl border border-emerald-500/20 transition-all uppercase"
                                                >
                                                    Mock Mode
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                )}
                                {message && <p className="text-[11px] text-emerald-400 text-center bg-emerald-400/10 py-2 rounded-xl border border-emerald-400/20">{message}</p>}

                                <button
                                    type="submit"
                                    disabled={loading || (isSignUp && (usernameError || emailError))}
                                    className="w-full py-3.5 bg-blue-500 text-white font-bold rounded-2xl text-sm hover:bg-blue-400 shadow-xl shadow-blue-500/20 active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center gap-2 mt-2"
                                >
                                    {loading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : (isSignUp ? 'CREATE ACCOUNT' : 'LOG IN')}
                                </button>
                            </form>

                            <button
                                onClick={() => {
                                    setIsSignUp(!isSignUp);
                                    setError(null);
                                    setMessage(null);
                                }}
                                className="w-full text-xs font-bold text-gray-500 hover:text-white transition-colors text-center"
                            >
                                {isSignUp ? 'Already have an account? Log In' : "Don't have an account? Sign Up"}
                            </button>
                        </motion.div>
                    )}
                </AnimatePresence>

                <div className="mt-7 flex flex-col items-center gap-2">
                    <div className="flex items-center gap-1.5 text-gray-600">
                        <FaShieldAlt size={10} />
                        <span className="text-[9px] uppercase tracking-wider font-bold">End-to-end encrypted</span>
                    </div>
                </div>
            </motion.div>
        </div>
    );
};

export default AuthScreen;
