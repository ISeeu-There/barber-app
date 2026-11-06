import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft,
  Mail,
  Lock,
  User,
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

type AuthMode = 'login' | 'register';
type AuthStep = 'form' | 'otp';

export const AuthScreen: React.FC = () => {
  const { setScreen, setUser, setNotificationToast, user } = useApp();

  const [mode, setMode] = useState<AuthMode>('login');
  const [authStep, setAuthStep] = useState<AuthStep>('form');

  // Step 1 Form fields
  const [name, setName] = useState('Assem');
  const [email, setEmail] = useState('atoutassem@gmail.com');
  const [password, setPassword] = useState('Barberly2026!');
  const [confirmPassword, setConfirmPassword] = useState('Barberly2026!');

  // Visibility toggles with eye icon
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Form validation errors
  const [error, setError] = useState<string | null>(null);

  // Step 2 OTP fields
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '']);
  const [generatedOtp, setGeneratedOtp] = useState<string>('4829');
  const [resendTimer, setResendTimer] = useState<number>(45);
  const [isVerifying, setIsVerifying] = useState<boolean>(false);
  const otpInputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Resend countdown timer effect
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (authStep === 'otp' && resendTimer > 0) {
      interval = setInterval(() => {
        setResendTimer((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [authStep, resendTimer]);

  // Focus first OTP field when entering OTP step
  useEffect(() => {
    if (authStep === 'otp') {
      setTimeout(() => {
        otpInputRefs.current[0]?.focus();
      }, 150);
    }
  }, [authStep]);

  // Step 1 Submission: Validates form and routes to OTP for register, or logs in
  const handleFormSubmit = (e: React.FormEvent) => {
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

      // Generate 4-digit code and advance to Step 2 OTP
      const newOtp = Math.floor(1000 + Math.random() * 9000).toString();
      setGeneratedOtp(newOtp);
      setOtpDigits(['', '', '', '']);
      setResendTimer(45);
      setAuthStep('otp');
      setNotificationToast(`Verification code sent to ${email} (Demo code: ${newOtp})`);
      return;
    }

    // Direct Login flow
    finalizeAuth();
  };

  // Complete registration after successful OTP verification
  const finalizeAuth = () => {
    const initial = (name.trim().charAt(0) || 'A').toUpperCase();
    setUser({
      name: mode === 'register' ? name.trim() : (user.name || 'Assem'),
      email: email.trim(),
      phone: user.phone || '+1 (555) 382-9910',
      avatarInitial: initial,
      avatarImage: user.avatarImage,
    });

    setNotificationToast(
      mode === 'register'
        ? `Account verified! Welcome to Barberly, ${name}.`
        : `Welcome back, ${name || 'Assem'}!`
    );

    setScreen('home');
  };

  // Handle OTP digit entry with auto-focus to next box
  const handleOtpChange = (index: number, value: string) => {
    // Handle single digit entry
    const char = value.slice(-1).replace(/[^0-9]/g, '');
    const newDigits = [...otpDigits];
    newDigits[index] = char;
    setOtpDigits(newDigits);
    setError(null);

    if (char && index < 3) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  // Handle Backspace navigation across OTP cells
  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      if (!otpDigits[index] && index > 0) {
        otpInputRefs.current[index - 1]?.focus();
      }
    }
  };

  // Handle pasting full OTP code (e.g. "4829")
  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/[^0-9]/g, '').slice(0, 4);
    if (!pasted) return;

    const newDigits = [...otpDigits];
    for (let i = 0; i < 4; i++) {
      newDigits[i] = pasted[i] || '';
    }
    setOtpDigits(newDigits);
    setError(null);

    // Focus last filled box
    const focusIndex = Math.min(pasted.length, 3);
    otpInputRefs.current[focusIndex]?.focus();
  };

  // Auto-fill demo OTP code
  const handleAutoFillDemo = () => {
    const chars = generatedOtp.split('');
    setOtpDigits(chars);
    setError(null);
    otpInputRefs.current[3]?.focus();
  };

  // Verify entered OTP code
  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const entered = otpDigits.join('');
    if (entered.length < 4) {
      setError('Please enter all 4 digits of the verification code.');
      return;
    }

    setIsVerifying(true);

    setTimeout(() => {
      setIsVerifying(false);
      if (entered === generatedOtp) {
        finalizeAuth();
      } else {
        setError(`Invalid code. Please enter the code sent to ${email} (Demo code: ${generatedOtp}).`);
      }
    }, 400);
  };

  // Resend fresh OTP code
  const handleResendCode = () => {
    const newOtp = Math.floor(1000 + Math.random() * 9000).toString();
    setGeneratedOtp(newOtp);
    setOtpDigits(['', '', '', '']);
    setResendTimer(45);
    setError(null);
    setNotificationToast(`New code sent to ${email}: ${newOtp}`);
    otpInputRefs.current[0]?.focus();
  };

  return (
    <div className="min-h-full pb-8 pt-8 px-5 flex flex-col bg-white text-slate-900 select-none overflow-y-auto">
      {/* Top Header Navigation */}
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

        {mode === 'register' && (
          <span className="text-[11px] font-black uppercase tracking-wider text-slate-400 bg-slate-100 px-2.5 py-1 rounded-full">
            {authStep === 'form' ? 'Step 1 of 2' : 'Step 2 of 2'}
          </span>
        )}
      </div>

      {/* STEP 2: OTP EMAIL VERIFICATION VIEW */}
      {authStep === 'otp' ? (
        <motion.div
          key="step-otp"
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.2 }}
          className="flex flex-col items-center"
        >
          {/* Hero Branding / Shield Icon */}
          <div className="flex flex-col items-center text-center mt-2 mb-6">
            <div className="w-16 h-16 rounded-3xl bg-slate-950 text-white flex items-center justify-center shadow-xl shadow-slate-950/20 mb-3 border border-slate-800 relative">
              <ShieldCheck className="w-8 h-8 text-amber-400" />
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-slate-950 absolute top-2 right-2" />
            </div>
            <h1 className="text-2xl font-black tracking-tight text-slate-950">
              Verify Your Email
            </h1>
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
                title="Edit email address"
              >
                <Edit3 className="w-3 h-3" />
                <span>Edit</span>
              </button>
            </div>
          </div>

          {/* Quick Demo Code Helper Callout */}
          <div
            onClick={handleAutoFillDemo}
            className="w-full mb-5 p-3 bg-amber-50/80 border border-amber-200/80 rounded-2xl flex items-center justify-between cursor-pointer hover:bg-amber-100/70 transition-colors"
            role="button"
            tabIndex={0}
            title="Click to auto-fill demo verification code"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-xl bg-amber-200 text-amber-950 flex items-center justify-center font-black text-xs shrink-0">
                OTP
              </div>
              <div className="text-left">
                <span className="text-xs font-extrabold text-amber-950 block">
                  Demo Code: <span className="underline tracking-wider font-black">{generatedOtp}</span>
                </span>
                <span className="text-[10px] text-amber-800/80 font-medium">
                  Tap here to auto-fill code
                </span>
              </div>
            </div>
            <span className="text-[11px] font-bold text-amber-900 bg-amber-200/90 px-2 py-0.5 rounded-lg">
              Fill Code
            </span>
          </div>

          {/* Error Banner */}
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

          {/* 4-Digit OTP Input Form */}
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

            {/* Verify CTA */}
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

            {/* Resend Code Section */}
            <div className="text-center pt-1">
              {resendTimer > 0 ? (
                <p className="text-xs text-slate-400 font-medium">
                  Resend verification code in{' '}
                  <span className="font-bold text-slate-700 tabular-nums">
                    {resendTimer}s
                  </span>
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
        /* STEP 1: LOGIN / REGISTRATION FORM */
        <motion.div
          key="step-form"
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 20 }}
          transition={{ duration: 0.2 }}
        >
          {/* Hero Branding */}
          <div className="flex flex-col items-center text-center mt-1 mb-5">
            <div className="w-14 h-14 rounded-2xl bg-slate-950 text-white flex items-center justify-center shadow-lg shadow-slate-950/20 mb-3 border border-slate-800">
              <BarberPoleIcon className="w-8 h-8" />
            </div>
            <h1 className="text-2xl font-black tracking-tight text-slate-950">
              {mode === 'register' ? 'Create an Account' : 'Welcome Back'}
            </h1>
            <p className="mt-1 text-xs text-slate-400 font-medium max-w-[260px]">
              {mode === 'register'
                ? 'Join Barberly to book your barber and track your place in the live queue.'
                : 'Enter your credentials to manage your bookings and queue alerts.'}
            </p>
          </div>

          {/* Segmented Auth Mode Switcher (Log In | Register) - Strictly Horizontal Slide */}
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

          {/* Validation Error Banner */}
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

          {/* Auth Form */}
          <form onSubmit={handleFormSubmit} className="space-y-3.5">
            {/* Full Name field (Register only) */}
            {mode === 'register' && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="space-y-1.5"
              >
                <label className="text-xs font-bold text-slate-700 block">
                  Full Name
                </label>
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
              </motion.div>
            )}

            {/* Email Address Field */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 block">
                Email Address
              </label>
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

            {/* Password Field with Eye Toggle */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700 block">
                  Password
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() =>
                      setNotificationToast('Password reset link sent to your email.')
                    }
                    className="text-[11px] font-bold text-slate-500 hover:text-slate-900 cursor-pointer"
                  >
                    Forgot?
                  </button>
                )}
              </div>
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
                {/* Eye Button to Show/Hide Password */}
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 p-1.5 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer rounded-lg"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Confirm Password Field with Eye Toggle (Register only) */}
            {mode === 'register' && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700 block">
                    Confirm Password
                  </label>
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
                  {/* Eye Button to Show/Hide Confirm Password */}
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3.5 p-1.5 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer rounded-lg"
                    aria-label={
                      showConfirmPassword
                        ? 'Hide confirm password'
                        : 'Show confirm password'
                    }
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </motion.div>
            )}

            {/* Submit Action CTA */}
            <div className="pt-3 mb-3">
              <button
                type="submit"
                className="w-full h-12 bg-slate-950 hover:bg-slate-900 active:scale-[0.98] text-white font-bold text-sm rounded-2xl shadow-xl shadow-slate-950/15 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>
                  {mode === 'register'
                    ? 'Continue to Verification'
                    : 'Sign In'}
                </span>
                <Sparkles className="w-4 h-4 text-amber-400" />
              </button>
            </div>
          </form>
        </motion.div>
      )}
    </div>
  );
};

