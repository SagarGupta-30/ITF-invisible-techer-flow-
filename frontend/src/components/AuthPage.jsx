import React, { useState, useRef, useEffect } from 'react';
import {
  Sparkles,
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  Smartphone,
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
  const [emailSubMode, setEmailSubMode] = useState('otp'); // 'otp' | 'password'
  const [error, setError] = useState(null);
  const [shakeOtp, setShakeOtp] = useState(false);

  // Email state
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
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

  // Google Chooser Modal state
  const [showGoogleModal, setShowGoogleModal] = useState(false);
  const [customGoogleMode, setCustomGoogleMode] = useState(false);
  const [googleName, setGoogleName] = useState('');
  const [googleEmail, setGoogleEmail] = useState('');

  useEffect(() => {
    if (resendTimer <= 0) return;
    const t = setInterval(() => {
      setResendTimer((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, [resendTimer]);

  const registeredGoogleAccounts = readRegisteredUsers().filter((u) => u.provider === 'Google');
  const defaultGooglePresets = [
    { name: 'Sagar Gupta', email: 'sagar.gupta@gmail.com' },
    { name: 'PW Educator', email: 'educator@pw.live' }
  ];
  const googleOptions = [
    ...registeredGoogleAccounts.map((u) => ({ name: u.name, email: u.email })),
    ...defaultGooglePresets.filter(
      (p) => !registeredGoogleAccounts.some((u) => u.email?.toLowerCase() === p.email.toLowerCase())
    )
  ];

  const completeAuth = (userObj, isNewSignUp) => {
    saveRegisteredUser(userObj);
    persistSession(userObj);
    onAuthSuccess(userObj, isNewSignUp);
  };

  const triggerOtpShake = () => {
    setShakeOtp(true);
    setTimeout(() => setShakeOtp(false), 500);
  };

  const resetOtpFlow = () => {
    setOtpActiveChannel(null);
    setOtpDigits(['', '', '', '', '', '']);
    setDemoToastOtp(null);
    setResendTimer(0);
    setError(null);
  };

  // 1. Google Sign-In Handler
  const handleSelectGoogleAccount = (account) => {
    const cleanName = (account.name || '').trim();
    const cleanEmail = (account.email || '').trim().toLowerCase();
    if (!cleanName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid name and Google email address.');
      return;
    }

    const existing = readRegisteredUsers().find(
      (u) => u.email && u.email.toLowerCase() === cleanEmail
    );
    const userObj = existing
      ? { ...existing, name: cleanName, provider: 'Google' }
      : {
          id: `usr-google-${Date.now()}`,
          name: cleanName,
          email: cleanEmail,
          phone: '',
          provider: 'Google',
          avatar: '',
          createdAt: new Date().toISOString()
        };

    setShowGoogleModal(false);
    setError(null);
    completeAuth(userObj, !existing);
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

  // 3. Manual Email + Password Handler
  const handleEmailPasswordSubmit = (e) => {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    const users = readRegisteredUsers();
    const existing = users.find(
      (u) => u.email && u.email.toLowerCase() === trimmedEmail
    );

    if (authTab === 'signup') {
      if (!fullName.trim()) {
        setError('Please enter your full name.');
        return;
      }
      if (existing && existing.password) {
        setError('An account with this email already exists. Please switch to Log In.');
        return;
      }

      const userObj = {
        id: `usr-email-${Date.now()}`,
        name: fullName.trim(),
        email: trimmedEmail,
        password,
        phone: '',
        provider: 'Email',
        avatar: '',
        createdAt: new Date().toISOString()
      };
      completeAuth(userObj, true);
    } else {
      if (!existing) {
        setError('No account found for this email. Please Sign Up first.');
        return;
      }
      if (existing.password && existing.password !== password) {
        setError('Incorrect password. Please try again.');
        return;
      }
      completeAuth({ ...existing, provider: existing.provider || 'Email' }, false);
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
    <div className="min-h-screen bg-[#0B1120] text-slate-100 flex items-center justify-center p-4 sm:p-6 relative overflow-hidden">
      {/* Ambient background glow */}
      <div className="absolute -top-40 left-1/4 w-[600px] h-[500px] bg-indigo-600/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 right-1/4 w-[500px] h-[450px] bg-sky-600/10 rounded-full blur-3xl pointer-events-none" />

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

      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 bg-[#151E32]/85 backdrop-blur-2xl border border-slate-800/90 rounded-3xl shadow-2xl shadow-black/60 overflow-hidden relative z-10">
        {/* LEFT SHOWCASE PANEL */}
        <div className="lg:col-span-5 bg-gradient-to-br from-indigo-950/80 via-[#11192E] to-[#0B1120] p-8 sm:p-10 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-slate-800/80">
          <div>
            {/* Brand */}
            <div className="flex items-center gap-3 mb-8">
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
                    Studio
                  </span>
                </div>
                <p className="text-xs text-slate-400">Invisible Teacher Flow</p>
              </div>
            </div>

            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 text-xs font-semibold mb-4">
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI EdTech SmartBoard</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-white leading-tight mb-3">
              Teach on a Live SmartBoard Using Just Your Voice.
            </h1>
            <p className="text-sm text-slate-400 leading-relaxed mb-8">
              Upload any question slide and audio explanation—ITF choreographs synchronized highlights, handwritten math, and export-ready HD lessons in seconds.
            </p>

            {/* Key Highlights */}
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center shrink-0 mt-0.5">
                  <Zap className="w-4 h-4 text-indigo-400" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">60fps Auto-Synced SmartBoard</h3>
                  <p className="text-xs text-slate-400">Smooth handwriting strokes & red laser pointer tracking.</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-sky-500/15 border border-sky-500/30 flex items-center justify-center shrink-0 mt-0.5">
                  <Mic className="w-4 h-4 text-sky-400" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">Word-Level Voice Resonance</h3>
                  <p className="text-xs text-slate-400">Whisper-anchored timestamps keep pen and voice locked.</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center shrink-0 mt-0.5">
                  <Video className="w-4 h-4 text-emerald-400" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">1-Click Video Export</h3>
                  <p className="text-xs text-slate-400">Download full 1080p lesson videos with synced audio.</p>
                </div>
              </div>
            </div>
          </div>

          {/* Guest Access for Reviewers */}
          <div className="mt-8 pt-6 border-t border-slate-800/80">
            <button
              type="button"
              onClick={handleGuestAccess}
              disabled={guestTrialExhausted}
              className={`w-full py-2.5 px-4 rounded-xl border text-xs font-semibold transition-all flex items-center justify-center gap-2 ${
                guestTrialExhausted
                  ? 'bg-slate-900/50 border-slate-800 text-slate-500 cursor-not-allowed'
                  : 'bg-slate-800/60 hover:bg-slate-800 border-slate-700/80 hover:border-indigo-500/40 text-slate-300 hover:text-white'
              }`}
            >
              <ShieldCheck className={`w-4 h-4 ${guestTrialExhausted ? 'text-slate-600' : 'text-amber-400'}`} />
              <span>
                {guestTrialExhausted
                  ? 'Guest Trial Used — Sign Up Free Above'
                  : 'Quick Demo Access (Guest • 1 Free Lesson)'}
              </span>
              {!guestTrialExhausted && <ArrowRight className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* RIGHT AUTH CARD */}
        <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center">
          {/* Sign Up / Log In Toggle */}
          <div className="flex p-1 rounded-xl bg-slate-900/90 border border-slate-800 mb-6">
            <button
              type="button"
              onClick={() => {
                setAuthTab('signup');
                resetOtpFlow();
              }}
              className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                authTab === 'signup'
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
              className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                authTab === 'login'
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/25'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Log In
            </button>
          </div>

          <div className="mb-5">
            <h2 className="text-xl font-bold text-white">
              {authTab === 'signup' ? 'Create your Educator Account' : 'Welcome back to ITF'}
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              {authTab === 'signup'
                ? 'Choose Google, Mobile OTP, or Email verification to get started.'
                : 'Sign in with Google, Mobile OTP, or your Email ID.'}
            </p>
          </div>

          {/* 1. Continue with Google */}
          <button
            type="button"
            onClick={() => {
              setError(null);
              setCustomGoogleMode(false);
              setShowGoogleModal(true);
            }}
            className="w-full py-3 px-4 rounded-xl bg-white hover:bg-slate-100 text-slate-900 font-semibold text-sm transition-all flex items-center justify-center gap-3 shadow-md mb-5"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z" />
              <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z" />
              <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z" />
              <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z" />
            </svg>
            <span>Continue with Google</span>
          </button>

          {/* Divider */}
          <div className="relative flex items-center justify-center mb-5">
            <div className="border-t border-slate-800 w-full" />
            <span className="bg-[#151E32] px-3 text-[11px] uppercase tracking-wider font-semibold text-slate-500 shrink-0">
              or continue with
            </span>
            <div className="border-t border-slate-800 w-full" />
          </div>

          {/* Method Switcher: Email ID vs Mobile OTP */}
          <div className="grid grid-cols-2 gap-2.5 mb-5">
            <button
              type="button"
              onClick={() => {
                setMethod('email');
                resetOtpFlow();
              }}
              className={`py-2.5 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
                method === 'email'
                  ? 'bg-indigo-500/15 border-indigo-500/60 text-indigo-300'
                  : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              <Mail className="w-4 h-4" />
              <span>Email ID</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMethod('mobile');
                resetOtpFlow();
              }}
              className={`py-2.5 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
                method === 'mobile'
                  ? 'bg-indigo-500/15 border-indigo-500/60 text-indigo-300'
                  : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              <Smartphone className="w-4 h-4" />
              <span>Mobile OTP (+91)</span>
            </button>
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
                  className={`inline-flex items-center gap-1.5 font-semibold transition-colors ${
                    resendTimer > 0 || otpLoading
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
            /* METHOD A: EMAIL (OTP OR PASSWORD) */
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs bg-slate-900/60 p-1 rounded-lg border border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setEmailSubMode('otp');
                    setError(null);
                  }}
                  className={`flex-1 py-1.5 rounded-md font-semibold transition-all ${
                    emailSubMode === 'otp'
                      ? 'bg-slate-800 text-indigo-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Email OTP
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEmailSubMode('password');
                    setError(null);
                  }}
                  className={`flex-1 py-1.5 rounded-md font-semibold transition-all ${
                    emailSubMode === 'password'
                      ? 'bg-slate-800 text-indigo-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Password
                </button>
              </div>

              {emailSubMode === 'otp' ? (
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
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-900/80 border border-slate-700/80 focus:border-indigo-500 focus:outline-none text-sm text-white placeholder:text-slate-500"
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
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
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
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white font-semibold text-sm shadow-lg shadow-indigo-600/30 transition-all flex items-center justify-center gap-2"
                  >
                    <span>{authTab === 'signup' ? 'Create Account' : 'Sign In'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              )}
            </div>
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

      {/* GOOGLE ACCOUNT CHOOSER MODAL */}
      {showGoogleModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#151E32] border border-slate-700 rounded-2xl shadow-2xl p-6 relative animate-in fade-in zoom-in-95 duration-150">
            <button
              type="button"
              onClick={() => setShowGoogleModal(false)}
              className="absolute right-4 top-4 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-9 h-9 rounded-full bg-white flex items-center justify-center shrink-0">
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z" />
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z" />
                  <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z" />
                  <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z" />
                </svg>
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Choose a Google Account</h3>
                <p className="text-xs text-slate-400">to continue to ITF SmartBoard Studio</p>
              </div>
            </div>

            {!customGoogleMode ? (
              <div className="space-y-2.5">
                {googleOptions.map((acct) => (
                  <button
                    key={acct.email}
                    type="button"
                    onClick={() => handleSelectGoogleAccount(acct)}
                    className="w-full p-3 rounded-xl bg-slate-900/70 hover:bg-slate-800 border border-slate-700/80 hover:border-indigo-500/50 flex items-center gap-3 text-left transition-all"
                  >
                    <div className="w-9 h-9 rounded-full bg-indigo-600 text-white font-bold text-sm flex items-center justify-center shrink-0">
                      {acct.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold text-white truncate">{acct.name}</div>
                      <div className="text-xs text-slate-400 truncate">{acct.email}</div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-500" />
                  </button>
                ))}

                <button
                  type="button"
                  onClick={() => setCustomGoogleMode(true)}
                  className="w-full p-3 rounded-xl bg-slate-900/40 hover:bg-slate-800/70 border border-dashed border-slate-700 text-xs font-semibold text-indigo-300 flex items-center justify-center gap-2 transition-all"
                >
                  <User className="w-4 h-4" />
                  <span>Use another Google account</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Google Display Name</label>
                  <input
                    type="text"
                    value={googleName}
                    onChange={(e) => setGoogleName(e.target.value)}
                    placeholder="Your Full Name"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Gmail Address</label>
                  <input
                    type="email"
                    value={googleEmail}
                    onChange={(e) => setGoogleEmail(e.target.value)}
                    placeholder="name@gmail.com"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setCustomGoogleMode(false)}
                    className="px-4 py-2.5 rounded-xl bg-slate-800 text-xs font-semibold text-slate-300 hover:text-white"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectGoogleAccount({ name: googleName, email: googleEmail })}
                    className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white"
                  >
                    Continue with Google
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
