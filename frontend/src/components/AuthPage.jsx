import React, { useState, useRef, useEffect } from 'react';
import {
  Sparkles,
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  Smartphone,
  Phone,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  Zap,
  Video,
  Mic,
  X,
  AlertCircle,
  Loader2,
  MessageSquare,
  RotateCcw
} from 'lucide-react';
import { API_BASE_URL } from '../config';

const REGISTERED_USERS_KEY = 'itf_registered_users';
const CURRENT_USER_KEY = 'itf_current_user';

function readRegisteredUsers() {
  try {
    const raw = localStorage.getItem(REGISTERED_USERS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveRegisteredUser(user) {
  const users = readRegisteredUsers();
  const existingIdx = users.findIndex(
    (u) =>
      (user.email && u.email && u.email.toLowerCase() === user.email.toLowerCase()) ||
      (user.phone && u.phone && u.phone === user.phone)
  );
  if (existingIdx >= 0) {
    users[existingIdx] = { ...users[existingIdx], ...user };
  } else {
    users.push(user);
  }
  localStorage.setItem(REGISTERED_USERS_KEY, JSON.stringify(users));
}

function persistSession(user) {
  localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
}

export default function AuthPage({ onAuthSuccess }) {
  const [authTab, setAuthTab] = useState('signup'); // 'signup' | 'login'
  const [method, setMethod] = useState('email'); // 'email' | 'mobile'
  const [emailSubMode, setEmailSubMode] = useState('password'); // 'otp' | 'password'
  const [error, setError] = useState(null);
  const [shakeOtp, setShakeOtp] = useState(false);

  // Email state
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Mobile state
  const [countryCode, setCountryCode] = useState('+91');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [mobileName, setMobileName] = useState('');

  // Shared Dynamic 6-Box OTP state (for both Mobile OTP & Email OTP)
  const [otpActiveChannel, setOtpActiveChannel] = useState(null); // null | 'mobile' | 'email'
  const [otpIdentifier, setOtpIdentifier] = useState('');
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const [otpLoading, setOtpLoading] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);
  const [deliveryMode, setDeliveryMode] = useState('demo'); // 'live' | 'demo'
  const [demoToastOtp, setDemoToastOtp] = useState(null);
  const otpInputRefs = useRef([]);

  const [authLoading, setAuthLoading] = useState(false);

  // Pre-warm Render backend on mount so login/signup is instant
  useEffect(() => {
    fetch(`${API_BASE_URL}/api/health`).catch(() => {});
  }, []);

  useEffect(() => {
    if (resendTimer <= 0) return;
    const t = setInterval(() => {
      setResendTimer((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, [resendTimer]);

  // 1. Real Google Identity Services Sign-In Handler
  const handleGoogleSignIn = () => {
    setError(null);
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
    if (!clientId) {
      setError('Google Sign-In is not configured (missing VITE_GOOGLE_CLIENT_ID). Please sign in with Email or Mobile + Password.');
      return;
    }
    if (!window.google?.accounts?.id) {
      setError('Google Identity Services script is not loaded. Please check your connection or use Email/Mobile + Password.');
      return;
    }

    setGoogleLoading(true);
    window.google.accounts.id.initialize({
      client_id: clientId,
      callback: async (response) => {
        try {
          if (!response?.credential) {
            setError('Google authentication did not return a credential token.');
            return;
          }
          const res = await fetch(`${API_BASE_URL}/api/auth/google`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ credential: response.credential })
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok || !data?.token || !data?.user) {
            setError(data?.error || 'Google authentication failed.');
            return;
          }
          localStorage.setItem('itf_token', data.token);
          persistSession(data.user);
          onAuthSuccess(data.user, false);
        } catch {
          setError('Unable to reach authentication server for Google Sign-In.');
        } finally {
          setGoogleLoading(false);
        }
      }
    });
    window.google.accounts.id.prompt((notification) => {
      if (notification?.isNotDisplayed?.() || notification?.isSkippedMoment?.()) {
        setGoogleLoading(false);
      }
    });
  };

  // 2. Send Dynamic OTP (Email or Mobile)
  const requestDynamicOtp = async (channel, identifier, name) => {
    setError(null);
    setOtpLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/send-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, channel, name })
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Failed to send OTP. Please try again.');
      }

      setOtpActiveChannel(channel);
      setOtpIdentifier(identifier);
      setOtpDigits(['', '', '', '', '', '']);
      setDeliveryMode(data.deliveryMode || 'demo');
      setDemoToastOtp(data.deliveryMode === 'demo' && data.demoOtp ? data.demoOtp : null);
      setResendTimer(30);

      setTimeout(() => {
        otpInputRefs.current[0]?.focus();
      }, 60);
    } catch (err) {
      setError(err.message || 'Unable to send OTP. Check backend connection.');
    } finally {
      setOtpLoading(false);
    }
  };

  const handleSendMobileOtp = (e) => {
    e.preventDefault();
    const digits = phoneNumber.replace(/\D/g, '');
    if (digits.length !== 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (authTab === 'signup' && !mobileName.trim()) {
      setError('Please enter your full name.');
      return;
    }
    requestDynamicOtp('mobile', `${countryCode}${digits}`, mobileName.trim());
  };

  const handleSendEmailOtp = (e) => {
    e.preventDefault();
    const trimmed = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (authTab === 'signup' && !fullName.trim()) {
      setError('Please enter your full name.');
      return;
    }
    requestDynamicOtp('email', trimmed, fullName.trim());
  };

  // 6-Box Input Handlers
  const handleOtpDigitChange = (idx, value) => {
    const clean = value.replace(/\D/g, '');
    if (!clean) {
      const next = [...otpDigits];
      next[idx] = '';
      setOtpDigits(next);
      return;
    }
    const digit = clean.slice(-1);
    const next = [...otpDigits];
    next[idx] = digit;
    setOtpDigits(next);
    if (idx < 5) {
      otpInputRefs.current[idx + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (idx, e) => {
    if (e.key === 'Backspace') {
      if (otpDigits[idx]) {
        const next = [...otpDigits];
        next[idx] = '';
        setOtpDigits(next);
      } else if (idx > 0) {
        const next = [...otpDigits];
        next[idx - 1] = '';
        setOtpDigits(next);
        otpInputRefs.current[idx - 1]?.focus();
      }
    } else if (e.key === 'ArrowLeft' && idx > 0) {
      otpInputRefs.current[idx - 1]?.focus();
    } else if (e.key === 'ArrowRight' && idx < 5) {
      otpInputRefs.current[idx + 1]?.focus();
    }
  };

  const handleOtpPaste = (e) => {
    const pasted = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    e.preventDefault();
    const next = ['', '', '', '', '', ''];
    for (let i = 0; i < pasted.length; i++) {
      next[i] = pasted[i];
    }
    setOtpDigits(next);
    const focusIdx = Math.min(pasted.length, 5);
    otpInputRefs.current[focusIdx]?.focus();
  };

  // Verify 6-Digit Dynamic OTP
  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError(null);

    const code = otpDigits.join('');
    if (code.length !== 6) {
      setError('Please enter all 6 digits of your verification code.');
      triggerOtpShake();
      return;
    }

    const activeName = otpActiveChannel === 'mobile' ? mobileName.trim() : fullName.trim();
    const existing = readRegisteredUsers().find((u) =>
      otpActiveChannel === 'mobile'
        ? u.phone === otpIdentifier
        : u.email?.toLowerCase() === otpIdentifier.toLowerCase()
    );

    setOtpLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: otpIdentifier,
          otp: code,
          name: activeName || existing?.name || '',
          channel: otpActiveChannel
        })
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success || !data?.user) {
        triggerOtpShake();
        throw new Error(data?.error || 'Invalid or expired OTP.');
      }

      setDemoToastOtp(null);
      const finalUser = existing
        ? { ...existing, ...data.user, name: activeName || existing.name || data.user.name }
        : data.user;
      completeAuth(finalUser, !existing && authTab === 'signup');
    } catch (err) {
      setError(err.message || 'Verification failed.');
    } finally {
      setOtpLoading(false);
    }
  };

  // 3. Manual Email + Password Handler (Real MongoDB + JWT Auth)
  const handleEmailPasswordSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    const cleanEmail = email.trim().toLowerCase();
    if (authTab === 'signup' && fullName.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setAuthLoading(true);
    try {
      const endpoint = authTab === 'signup' ? '/api/auth/register' : '/api/auth/login';
      const payload = authTab === 'signup'
        ? { name: fullName.trim(), email: cleanEmail, password }
        : { email: cleanEmail, password };

      const res = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data?.token || !data?.user) {
        setError(data?.error || data?.message || `HTTP ${res.status}: ${res.statusText || 'Request failed'}`);
        return;
      }

      localStorage.setItem('itf_token', data.token);
      persistSession(data.user);
      onAuthSuccess(data.user, authTab === 'signup');
    } catch (err) {
      setError(err?.message || 'Unable to reach authentication server. Please try again.');
    } finally {
      setAuthLoading(false);
    }
  };

  const guestUses = Number(localStorage.getItem('itf_guest_uses') || 0);
  const guestTrialExhausted = guestUses >= 1;

  // Guest Demo Access
  const handleGuestAccess = () => {
    if (guestTrialExhausted) return;
    const guestUser = {
      id: 'usr-guest-reviewer',
      name: 'Guest Reviewer',
      email: 'guest@pw-review.in',
      phone: '',
      provider: 'Guest',
      avatar: '',
      createdAt: new Date().toISOString()
    };
    persistSession(guestUser);
    onAuthSuccess(guestUser, false);
  };

  const formattedTimer = `00:${String(resendTimer).padStart(2, '0')}`;

  return (
    <div className="min-h-screen text-slate-100 flex items-center justify-center p-4 sm:p-6 relative overflow-hidden">
      {/* Animated classroom background GIF */}
      <img
        src="/auth-bg.gif"
        alt=""
        aria-hidden="true"
        className="fixed inset-0 w-full h-full object-cover pointer-events-none select-none z-0"
      />
      {/* Dark navy gradient scrim — preserves text contrast while classroom plays behind */}
      <div className="fixed inset-0 bg-gradient-to-br from-[#070a17]/62 via-[#0b1024]/55 to-[#070a17]/68 pointer-events-none z-0" />

      {/* Realistic iOS/Android Incoming Message Toast (Demo Mode Only) */}
      {demoToastOtp && otpActiveChannel && (
        <div className="fixed top-4 right-4 z-50 w-80 max-w-[92vw] bg-slate-900/95 backdrop-blur-xl border border-emerald-500/40 rounded-2xl p-4 shadow-2xl shadow-black/60 animate-in slide-in-from-top-4 duration-200">
          <div className="flex items-start justify-between gap-2 mb-1.5">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center">
                <MessageSquare className="w-3.5 h-3.5 text-emerald-400" />
              </div>
              <div>
                <div className="text-xs font-bold text-white">ITF Verification</div>
                <div className="text-[10px] text-slate-400">
                  {otpActiveChannel === 'mobile' ? 'SMS • Now' : 'Inbox • Now'}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setDemoToastOtp(null)}
              className="text-slate-500 hover:text-white p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Your ITF SmartBoard verification code is{' '}
            <span className="font-mono font-bold text-emerald-300 bg-emerald-500/15 px-1.5 py-0.5 rounded border border-emerald-500/30 tracking-wider">
              {demoToastOtp}
            </span>
            . Valid for 5 minutes.
          </p>
        </div>
      )}

      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 bg-[#0d1328]/55 backdrop-blur-md border border-white/20 rounded-3xl shadow-[0_25px_70px_rgba(0,0,0,0.6)] overflow-hidden relative z-10">
        {/* LEFT SHOWCASE PANEL (Minimalist) */}
        <div className="lg:col-span-5 bg-[#090d1e]/40 p-10 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-white/10">
          <div>
            {/* Brand */}
            <div className="flex items-center gap-3 mb-12">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-700 p-0.5 shadow-lg shadow-indigo-500/25 flex items-center justify-center">
                <div className="w-full h-full bg-[#0B1120] rounded-[10px] flex items-center justify-center">
                  <svg className="w-5 h-5 text-indigo-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 19l7-7 3 3-7 7-3-3z" />
                    <path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z" />
                    <path d="M2 2l7.586 7.586" />
                    <circle cx="11" cy="11" r="2" />
                  </svg>
                </div>
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-xl tracking-tight text-white">ITF</span>
                  <span className="text-[10px] font-semibold tracking-wider text-indigo-300 uppercase bg-indigo-500/15 px-2 py-0.5 rounded-full border border-indigo-500/30">
                    STUDIO
                  </span>
                </div>
                <p className="text-xs text-slate-400">Invisible Teacher Flow</p>
              </div>
            </div>

            <h1 className="text-3xl font-extrabold text-white leading-tight mb-4">
              Teach on a Live SmartBoard Using Just Your Voice.
            </h1>
            <p className="text-sm text-slate-400 leading-relaxed">
              Upload any question slide and audio explanation—ITF generates synced whiteboard lessons in seconds.
            </p>
          </div>

        </div>

        {/* RIGHT AUTH CARD */}
        <div className="lg:col-span-7 bg-[#0f162e]/48 p-8 sm:p-10 flex flex-col justify-center">
          {/* Sign Up / Log In Toggle */}
          <div className="flex p-1 rounded-xl bg-slate-900/90 border border-slate-800 mb-6">
            <button
              type="button"
              onClick={() => {
                setAuthTab('signup');
                resetOtpFlow();
              }}
              className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all ${authTab === 'signup'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/25'
                : 'text-slate-400 hover:text-slate-200'
                }`}
            >
              Sign Up
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthTab('login');
                resetOtpFlow();
              }}
              className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all ${authTab === 'login'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/25'
                : 'text-slate-400 hover:text-slate-200'
                }`}
            >
              Log In
            </button>
          </div>

          <div className="mb-5">
            <h2 className="text-xl font-bold text-white">
              {authTab === 'signup' ? 'Create your Educator Account' : 'Welcome Back'}
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              {authTab === 'signup'
                ? 'Sign up with your Full Name, Email (Gmail), and Password.'
                : 'Log in with your Email (Gmail) and Password.'}
            </p>
          </div>

          {/* Error Banner */}
          {error && (
            <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          {/* SHARED 6-BOX DYNAMIC OTP VERIFICATION STEP */}
          {otpActiveChannel ? (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span className="text-xs text-slate-200 truncate">
                    {deliveryMode === 'live'
                      ? `We sent a 6-digit verification code to ${otpIdentifier}`
                      : `Dynamic code generated for ${otpIdentifier}`}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={resetOtpFlow}
                  className="text-xs text-indigo-300 hover:text-white font-semibold shrink-0"
                >
                  Change
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-2">
                  Enter 6-Digit Verification Code
                </label>
                <div
                  className={`grid grid-cols-6 gap-2 sm:gap-3 ${shakeOtp ? 'animate-bounce' : ''}`}
                  onPaste={handleOtpPaste}
                >
                  {otpDigits.map((digit, idx) => (
                    <input
                      key={idx}
                      ref={(el) => {
                        otpInputRefs.current[idx] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleOtpDigitChange(idx, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                      aria-label={`OTP digit ${idx + 1}`}
                      className="h-12 sm:h-13 rounded-xl bg-slate-900/90 border border-slate-700 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/30 focus:outline-none text-center font-mono text-lg sm:text-xl font-bold text-white transition-all"
                    />
                  ))}
                </div>
              </div>

              {/* 30-Second Countdown & Resend */}
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">
                  {resendTimer > 0 ? `Resend OTP in ${formattedTimer}` : "Didn't receive the code?"}
                </span>
                <button
                  type="button"
                  disabled={resendTimer > 0 || otpLoading}
                  onClick={() =>
                    requestDynamicOtp(
                      otpActiveChannel,
                      otpIdentifier,
                      otpActiveChannel === 'mobile' ? mobileName.trim() : fullName.trim()
                    )
                  }
                  className={`inline-flex items-center gap-1.5 font-semibold transition-colors ${resendTimer > 0 || otpLoading
                    ? 'text-slate-600 cursor-not-allowed'
                    : 'text-indigo-400 hover:text-indigo-300'
                    }`}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Resend OTP</span>
                </button>
              </div>

              <button
                type="submit"
                disabled={otpLoading}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 disabled:opacity-60 text-white font-semibold text-sm shadow-lg shadow-emerald-600/30 transition-all flex items-center justify-center gap-2"
              >
                {otpLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Verifying...</span>
                  </>
                ) : (
                  <>
                    <span>Verify & Continue</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          ) : method === 'email' ? (
            /* METHOD A: EMAIL (Clean form with inline OTP/Password switch) */
            emailSubMode === 'otp' ? (
              <form onSubmit={handleSendEmailOtp} className="space-y-4">
                {authTab === 'signup' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      Full Name
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g. Alakh Pandey"
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-900/80 border border-slate-700/80 focus:border-indigo-500 focus:outline-none text-sm text-white placeholder:text-slate-500"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    {authTab === 'signup' ? 'Email Address' : 'Email or Mobile Number'}
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={authTab === 'signup' ? 'email' : 'text'}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={authTab === 'signup' ? 'you@example.com' : 'you@example.com or +91 9876543210'}
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-900/80 border border-slate-700/80 focus:border-indigo-500 focus:outline-none text-sm text-white placeholder:text-slate-500"
                    />
                  </div>
                </div>

                {authTab === 'signup' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      Mobile Number
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="tel"
                        autoComplete="tel"
                        value={mobile}
                        onChange={(e) => setMobile(e.target.value)}
                        placeholder="+91 98765 43210"
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-900/80 border border-slate-700/80 focus:border-indigo-500 focus:outline-none text-sm text-white placeholder:text-slate-500"
                      />
                    </div>
                  </div>
                )}

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setEmailSubMode('password');
                      setError(null);
                    }}
                    className="text-xs font-medium text-indigo-400 hover:text-indigo-300 transition-colors"
                  >
                    Use Password instead
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={otpLoading}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 disabled:opacity-60 text-white font-semibold text-sm shadow-lg shadow-indigo-600/30 transition-all flex items-center justify-center gap-2"
                >
                  {otpLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Sending OTP...</span>
                    </>
                  ) : (
                    <>
                      <span>Send OTP</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            ) : (
              <form onSubmit={handleEmailPasswordSubmit} className="space-y-4">
                {authTab === 'signup' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      Full Name
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g. Alakh Pandey"
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-900/80 border border-slate-700/80 focus:border-indigo-500 focus:outline-none text-sm text-white placeholder:text-slate-500"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    {authTab === 'signup' ? 'Email Address' : 'Email or Mobile Number'}
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={authTab === 'signup' ? 'email' : 'text'}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={authTab === 'signup' ? 'you@example.com' : 'you@example.com or +91 9876543210'}
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-900/80 border border-slate-700/80 focus:border-indigo-500 focus:outline-none text-sm text-white placeholder:text-slate-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-slate-900/80 border border-slate-700/80 focus:border-indigo-500 focus:outline-none text-sm text-white placeholder:text-slate-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 disabled:opacity-60 text-white font-semibold text-sm shadow-lg shadow-indigo-600/30 transition-all flex items-center justify-center gap-2"
                >
                  {authLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{authTab === 'signup' ? 'Creating Account...' : 'Logging In...'}</span>
                    </>
                  ) : (
                    <>
                      <span>{authTab === 'signup' ? 'Create Account' : 'Log In'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            )
          ) : (
            /* METHOD B: MOBILE OTP */
            <form onSubmit={handleSendMobileOtp} className="space-y-4">
              {authTab === 'signup' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={mobileName}
                      onChange={(e) => setMobileName(e.target.value)}
                      placeholder="Enter your full name"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-900/80 border border-slate-700/80 focus:border-indigo-500 focus:outline-none text-sm text-white placeholder:text-slate-500"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Mobile Number
                </label>
                <div className="flex gap-2">
                  <select
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value)}
                    className="px-3 py-2.5 rounded-xl bg-slate-900/80 border border-slate-700/80 focus:border-indigo-500 focus:outline-none text-sm text-white font-medium"
                  >
                    <option value="+91">+91 (IN)</option>
                    <option value="+1">+1 (US)</option>
                    <option value="+44">+44 (UK)</option>
                    <option value="+971">+971 (UAE)</option>
                  </select>
                  <input
                    type="tel"
                    maxLength={10}
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="10-digit mobile number"
                    className="flex-1 px-4 py-2.5 rounded-xl bg-slate-900/80 border border-slate-700/80 focus:border-indigo-500 focus:outline-none text-sm text-white placeholder:text-slate-500 tracking-wide"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={otpLoading}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 disabled:opacity-60 text-white font-semibold text-sm shadow-lg shadow-indigo-600/30 transition-all flex items-center justify-center gap-2"
              >
                {otpLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Sending OTP...</span>
                  </>
                ) : (
                  <>
                    <span>Send OTP</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
