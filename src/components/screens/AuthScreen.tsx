import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft,
  Mail,
  Lock,
  User,
  Phone,
  Eye,
  EyeOff,
  Check,
  AlertCircle,
  Sparkles,
  ShieldCheck,
  RotateCcw,
  Edit3,
} from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { BarberPoleIcon } from '../common/BarberPoleIcon.tsx';
import { apiClient, ApiError } from '../../services/apiClient.ts';

type AuthMode = 'login' | 'register';
type AuthStep = 'form' | 'otp';

export const AuthScreen: React.FC = () => {
  const { setScreen, setNotificationToast, completeAuthSession } = useApp();

  const [mode, setMode] = useState<AuthMode>('login');
  const [authStep, setAuthStep] = useState<AuthStep>('form');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('atoutassem@gmail.com');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('Barberly2026!');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Step 2 OTP state
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '']);
  const [devOtpCode, setDevOtpCode] = useState<string | null>(null);
  const [resendTimer, setResendTimer] = useState<number>(45);
  const [isVerifying, setIsVerifying] = useState<boolean>(false);
  const otpInputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | null = null;
    if (authStep === 'otp' && resendTimer > 0) {
      interval = setInterval(() => {
        setResendTimer((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [authStep, resendTimer]);

  useEffect(() => {
    if (authStep === 'otp') {
      setTimeout(() => {
        otpInputRefs.current[0]?.focus();
      }, 150);
    }
  }, [authStep]);

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!password || password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    if (mode === 'register') {
      if (!name.trim()) {
        setError('Please enter your full name.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match. Please verify.');
        return;
      }

      setIsSubmitting(true);
      try {
        const res = await apiClient.register({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
          phone: phone.trim() || undefined,
        });

        // TODO: Remove this immediate-session branch (or enable ENABLE_REGISTRATION_OTP=true on backend)
        // once Step 2 email OTP delivery is ready to be required for every sign-up.
        if (!res.requiresOtp && res.user && res.accessToken && res.refreshToken) {
          await completeAuthSession({
            user: res.user,
            accessToken: res.accessToken,
            refreshToken: res.refreshToken,
          });
          setNotificationToast(`Welcome to Barberly, ${res.user.name}!`);
          return;
        }

        setDevOtpCode(res.devOtpCode || null);
        setOtpDigits(['', '', '', '']);
        setResendTimer(45);
        setAuthStep('otp');
        setNotificationToast(
          res.devOtpCode
            ? `Verification code sent to ${email} (Dev OTP: ${res.devOtpCode})`
            : `Verification code sent to ${email}`
        );
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Registration failed.');
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    // Login flow
    setIsSubmitting(true);
    try {
      const authData = await apiClient.login({
        email: email.trim().toLowerCase(),
        password,
      });
      await completeAuthSession(authData);
      setNotificationToast(`Welcome back, ${authData.user.name}!`);
    } catch (err) {
      if (err instanceof ApiError && err.code === 'EMAIL_NOT_VERIFIED') {
        setError('Email not verified yet. Sending fresh verification code...');
        try {
          const otpRes = await apiClient.resendOtp(email.trim().toLowerCase());
          setDevOtpCode(otpRes.devOtpCode || null);
          setOtpDigits(['', '', '', '']);
          setResendTimer(45);
          setError(null);
          setAuthStep('otp');
        } catch (otpErr) {
          setError(otpErr instanceof ApiError ? otpErr.message : 'Unable to resend OTP.');
        }
      } else {
        setError(err instanceof ApiError ? err.message : 'Invalid email or password.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOtpChange = (index: number, value: string) => {
    const char = value.slice(-1).replace(/[^0-9]/g, '');
    const newDigits = [...otpDigits];
    newDigits[index] = char;
    setOtpDigits(newDigits);
    setError(null);
    if (char && index < 3) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/[^0-9]/g, '').slice(0, 4);
    if (!pasted) return;
    const newDigits = ['', '', '', ''];
    for (let i = 0; i < 4; i++) newDigits[i] = pasted[i] || '';
    setOtpDigits(newDigits);
    setError(null);
    otpInputRefs.current[Math.min(pasted.length, 3)]?.focus();
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const code = otpDigits.join('');
    if (code.length < 4) {
      setError('Please enter all 4 digits of the verification code.');
      return;
    }

    setIsVerifying(true);
    try {
      const authData = await apiClient.verifyOtp({
        email: email.trim().toLowerCase(),
        code,
      });
      await completeAuthSession(authData);
      setNotificationToast(`Account verified! Welcome to Barberly, ${authData.user.name}.`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'OTP verification failed.');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResendCode = async () => {
    setError(null);
    try {
      const res = await apiClient.resendOtp(email.trim().toLowerCase());
      setDevOtpCode(res.devOtpCode || null);
      setOtpDigits(['', '', '', '']);
      setResendTimer(45);
      setNotificationToast(
        res.devOtpCode
          ? `New verification code sent (${res.devOtpCode})`
          : `New verification code sent to ${email}`
      );
      otpInputRefs.current[0]?.focus();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to resend code.');
    }
  };

  const fillSeedAccount = (seedEmail: string, seedPass: string) => {
    setMode('login');
    setError(null);
    setEmail(seedEmail);
    setPassword(seedPass);
  };

  return (
    <div className="min-h-full pb-8 pt-8 px-5 flex flex-col bg-white text-slate-900 select-none overflow-y-auto">
      <div className="flex items-center justify-between py-1 mb-2">
        <button
          onClick={() => {
            if (authStep === 'otp') {
              setAuthStep('form');
              setError(null);
            } else {
              setScreen('splash');
            }
          }}
          className="w-10 h-10 -ml-2 rounded-full flex items-center justify-center text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
          aria-label={authStep === 'otp' ? 'Back to details' : 'Back to splash'}
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        {/* TODO: Restore "Step 1 of 2" badge when Step 2 email OTP verification is re-enabled */}
        {mode === 'register' && authStep === 'otp' && (
          <span className="text-[11px] font-black uppercase tracking-wider text-slate-400 bg-slate-100 px-2.5 py-1 rounded-full">
            Step 2 of 2
          </span>
        )}
      </div>

      {authStep === 'otp' ? (
        <motion.div
          key="step-otp"
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.2 }}
          className="flex flex-col items-center"
        >
          <div className="flex flex-col items-center text-center mt-2 mb-6">
            <div className="w-16 h-16 rounded-3xl bg-slate-950 text-white flex items-center justify-center shadow-xl shadow-slate-950/20 mb-3 border border-slate-800 relative">
              <ShieldCheck className="w-8 h-8 text-amber-400" />
            </div>
            <h1 className="text-2xl font-black tracking-tight text-slate-950">Verify Your Email</h1>
            <p className="mt-1.5 text-xs text-slate-500 font-medium max-w-[280px] leading-relaxed">
              We sent a 4-digit verification code to
            </p>
            <div className="inline-flex items-center gap-1.5 mt-1 bg-slate-50 border border-slate-200/80 px-3 py-1 rounded-full">
              <span className="text-xs font-bold text-slate-900">{email}</span>
              <button
                type="button"
                onClick={() => {
                  setAuthStep('form');
                  setError(null);
                }}
                className="text-amber-600 hover:text-amber-700 text-[11px] font-bold flex items-center gap-0.5 cursor-pointer ml-1"
              >
                <Edit3 className="w-3 h-3" />
                <span>Edit</span>
              </button>
            </div>
          </div>

          {devOtpCode && (
            <div
              onClick={() => {
                setOtpDigits(devOtpCode.split(''));
                setError(null);
                otpInputRefs.current[3]?.focus();
              }}
              className="w-full mb-5 p-3 bg-amber-50/80 border border-amber-200/80 rounded-2xl flex items-center justify-between cursor-pointer hover:bg-amber-100/70 transition-colors"
              role="button"
              tabIndex={0}
            >
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-xl bg-amber-200 text-amber-950 flex items-center justify-center font-black text-xs shrink-0">
                  OTP
                </div>
                <div className="text-left">
                  <span className="text-xs font-extrabold text-amber-950 block">
                    Dev OTP Code: <span className="underline tracking-wider font-black">{devOtpCode}</span>
                  </span>
                  <span className="text-[10px] text-amber-800/80 font-medium">
                    Tap here to auto-fill code
                  </span>
                </div>
              </div>
              <span className="text-[11px] font-bold text-amber-900 bg-amber-200/90 px-2 py-0.5 rounded-lg">
                Fill
              </span>
            </div>
          )}

          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="w-full mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-xs font-semibold rounded-2xl flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                <span>{error}</span>
              </motion.div>
            )}
          </AnimatePresence>

          <form onSubmit={handleVerifyOtp} className="w-full space-y-5">
            <div className="flex items-center justify-center gap-3">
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
                  onChange={(e) => handleOtpChange(idx, e.target.value)}
                  onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                  onPaste={idx === 0 ? handleOtpPaste : undefined}
                  className={`w-14 h-16 rounded-2xl bg-slate-50 border-2 text-center text-2xl font-black text-slate-950 focus:outline-none transition-all shadow-xs ${
                    digit
                      ? 'border-slate-950 bg-white'
                      : 'border-slate-200 focus:border-slate-950 focus:bg-white'
                  }`}
                />
              ))}
            </div>

            <button
              type="submit"
              disabled={isVerifying}
              className="w-full h-12 bg-slate-950 hover:bg-slate-900 active:scale-[0.98] disabled:opacity-50 text-white font-bold text-sm rounded-2xl shadow-xl shadow-slate-950/15 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              {isVerifying ? (
                <span>Verifying code...</span>
              ) : (
                <>
                  <span>Verify & Create Account</span>
                  <Check className="w-4 h-4 text-amber-400 stroke-[3]" />
                </>
              )}
            </button>

            <div className="text-center pt-1">
              {resendTimer > 0 ? (
                <p className="text-xs text-slate-400 font-medium">
                  Resend verification code in{' '}
                  <span className="font-bold text-slate-700 tabular-nums">{resendTimer}s</span>
                </p>
              ) : (
                <button
                  type="button"
                  onClick={handleResendCode}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900 hover:text-amber-600 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Resend Verification Code</span>
                </button>
              )}
            </div>
          </form>
        </motion.div>
      ) : (
        <motion.div
          key="step-form"
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 20 }}
          transition={{ duration: 0.2 }}
        >
          <div className="flex flex-col items-center text-center mt-1 mb-5">
            <div className="w-14 h-14 rounded-2xl bg-slate-950 text-white flex items-center justify-center shadow-lg shadow-slate-950/20 mb-3 border border-slate-800">
              <BarberPoleIcon className="w-8 h-8" />
            </div>
            <h1 className="text-2xl font-black tracking-tight text-slate-950">
              {mode === 'register' ? 'Create an Account' : 'Welcome Back'}
            </h1>
            <p className="mt-1 text-xs text-slate-400 font-medium max-w-[260px]">
              {mode === 'register'
                ? 'Join Barberly to book your barber and track your live queue number.'
                : 'Sign in to book your day, check in, and manage the live queue.'}
            </p>
          </div>

          <div className="relative p-1 bg-slate-100/90 rounded-2xl mb-5 flex items-center select-none overflow-hidden">
            <motion.div
              className="absolute top-1 bottom-1 rounded-xl bg-slate-950 shadow-xs pointer-events-none"
              initial={false}
              animate={{
                left: `calc(4px + ${mode === 'login' ? 0 : 1} * ((100% - 8px) / 2))`,
                width: 'calc((100% - 8px) / 2)',
              }}
              transition={{ type: 'spring', stiffness: 500, damping: 38, mass: 0.8 }}
            />

            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`relative z-10 flex-1 py-2.5 text-xs font-bold rounded-xl transition-colors flex items-center justify-center cursor-pointer ${
                mode === 'login' ? 'text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Log In
            </button>

            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`relative z-10 flex-1 py-2.5 text-xs font-bold rounded-xl transition-colors flex items-center justify-center cursor-pointer ${
                mode === 'register' ? 'text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Register
            </button>
          </div>

          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-xs font-semibold rounded-2xl flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                <span>{error}</span>
              </motion.div>
            )}
          </AnimatePresence>

          <form onSubmit={handleFormSubmit} className="space-y-3.5">
            {mode === 'register' && (
              <>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block">Full Name</label>
                  <div className="relative flex items-center">
                    <div className="absolute left-3.5 text-slate-400 pointer-events-none">
                      <User className="w-4 h-4" />
                    </div>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Assem"
                      className="w-full h-12 pl-10 pr-4 bg-slate-50 border border-slate-200/90 rounded-2xl text-xs sm:text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-950 focus:bg-white transition-all shadow-xs"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block">
                    Phone Number (optional)
                  </label>
                  <div className="relative flex items-center">
                    <div className="absolute left-3.5 text-slate-400 pointer-events-none">
                      <Phone className="w-4 h-4" />
                    </div>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+1 (555) 382-9910"
                      className="w-full h-12 pl-10 pr-4 bg-slate-50 border border-slate-200/90 rounded-2xl text-xs sm:text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-950 focus:bg-white transition-all shadow-xs"
                    />
                  </div>
                </div>
              </>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 block">Email Address</label>
              <div className="relative flex items-center">
                <div className="absolute left-3.5 text-slate-400 pointer-events-none">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full h-12 pl-10 pr-4 bg-slate-50 border border-slate-200/90 rounded-2xl text-xs sm:text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-950 focus:bg-white transition-all shadow-xs"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 block">Password</label>
              <div className="relative flex items-center">
                <div className="absolute left-3.5 text-slate-400 pointer-events-none">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full h-12 pl-10 pr-12 bg-slate-50 border border-slate-200/90 rounded-2xl text-xs sm:text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-950 focus:bg-white transition-all shadow-xs"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 p-1.5 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer rounded-lg"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {mode === 'register' && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700 block">Confirm Password</label>
                  {confirmPassword && password === confirmPassword && (
                    <span className="text-[10px] font-extrabold text-emerald-600 flex items-center gap-1">
                      <Check className="w-3 h-3" />
                      <span>Passwords Match</span>
                    </span>
                  )}
                </div>
                <div className="relative flex items-center">
                  <div className="absolute left-3.5 text-slate-400 pointer-events-none">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className={`w-full h-12 pl-10 pr-12 bg-slate-50 border rounded-2xl text-xs sm:text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white transition-all shadow-xs ${
                      confirmPassword && password !== confirmPassword
                        ? 'border-red-400 focus:border-red-500'
                        : 'border-slate-200/90 focus:border-slate-950'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3.5 p-1.5 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer rounded-lg"
                    aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            <div className="pt-2 mb-3">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-12 bg-slate-950 hover:bg-slate-900 active:scale-[0.98] disabled:opacity-60 text-white font-bold text-sm rounded-2xl shadow-xl shadow-slate-950/15 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>
                  {isSubmitting
                    ? 'Please wait...'
                    : mode === 'register'
                    ? /* TODO: Restore "Continue to Verification" CTA when Step 2 email OTP is re-enabled */
                      'Create Account'
                    : 'Sign In'}
                </span>
                <Sparkles className="w-4 h-4 text-amber-400" />
              </button>
            </div>
          </form>

          {mode === 'login' && (
            <div className="mt-4 pt-4 border-t border-slate-100">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-2 text-center">
                Quick-Fill Seeded Accounts
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => fillSeedAccount('atoutassem@gmail.com', 'Barberly2026!')}
                  className="py-2 px-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200/80 text-[11px] font-bold text-slate-700 cursor-pointer"
                >
                  Client (Assem)
                </button>
                <button
                  type="button"
                  onClick={() => fillSeedAccount('yassine@barberly.app', 'Barber2026!')}
                  className="py-2 px-2 rounded-xl bg-amber-50/70 hover:bg-amber-100 border border-amber-200/80 text-[11px] font-bold text-amber-950 cursor-pointer"
                >
                  Barber (Yassine)
                </button>
                <button
                  type="button"
                  onClick={() => fillSeedAccount('admin@barberly.app', 'Admin2026!')}
                  className="py-2 px-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200/80 text-[11px] font-bold text-slate-700 cursor-pointer"
                >
                  Admin
                </button>
              </div>
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
};
