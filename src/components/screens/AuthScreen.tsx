import React, { useState } from 'react';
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
} from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { BarberPoleIcon } from '../common/BarberPoleIcon.tsx';

type AuthMode = 'login' | 'register';

export const AuthScreen: React.FC = () => {
  const { setScreen, setUser, setNotificationToast, user } = useApp();

  const [mode, setMode] = useState<AuthMode>('login');

  // Form fields
  const [name, setName] = useState('Assem');
  const [email, setEmail] = useState('atoutassem@gmail.com');
  const [password, setPassword] = useState('Barberly2026!');
  const [confirmPassword, setConfirmPassword] = useState('Barberly2026!');

  // Visibility toggles with eye icon
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Form validation errors
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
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
    }

    // Success: Update user in context
    const initial = (name.trim().charAt(0) || 'A').toUpperCase();
    setUser({
      name: mode === 'register' ? name.trim() : (user.name || 'Assem'),
      email: email.trim(),
      phone: user.phone || '+1 (555) 382-9910',
      avatarInitial: initial,
    });

    setNotificationToast(
      mode === 'register'
        ? `Account created! Welcome to Barberly, ${name}.`
        : `Welcome back, ${name || 'Assem'}!`
    );

    // Redirect directly to Home Booking Screen
    setScreen('home');
  };

  return (
    <div className="min-h-full pb-8 pt-8 px-5 flex flex-col bg-white text-slate-900 select-none overflow-y-auto">
      {/* Top Header Navigation */}
      <div className="flex items-center py-1 mb-2">
          <button
            onClick={() => setScreen('splash')}
            className="w-10 h-10 -ml-2 rounded-full flex items-center justify-center text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
            aria-label="Back to splash"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
        </div>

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

        {/* Segmented Auth Mode Switcher (Log In | Register) */}
        <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100/90 rounded-2xl mb-5 relative">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`relative py-2.5 text-xs font-bold rounded-xl transition-all flex items-center justify-center cursor-pointer select-none ${
              mode === 'login' ? 'text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {mode === 'login' && (
              <motion.div
                layoutId="activeAuthTabPill"
                className="absolute inset-0 bg-slate-950 rounded-xl shadow-xs"
                transition={{ type: 'spring', stiffness: 450, damping: 32 }}
              />
            )}
            <span className="relative z-10">Log In</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError(null);
            }}
            className={`relative py-2.5 text-xs font-bold rounded-xl transition-all flex items-center justify-center cursor-pointer select-none ${
              mode === 'register' ? 'text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {mode === 'register' && (
              <motion.div
                layoutId="activeAuthTabPill"
                className="absolute inset-0 bg-slate-950 rounded-xl shadow-xs"
                transition={{ type: 'spring', stiffness: 450, damping: 32 }}
              />
            )}
            <span className="relative z-10">Register</span>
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
        <form onSubmit={handleSubmit} className="space-y-3.5">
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
          <div className="pt-3">
            <button
              type="submit"
              className="w-full h-12 bg-slate-950 hover:bg-slate-900 active:scale-[0.98] text-white font-bold text-sm rounded-2xl shadow-xl shadow-slate-950/15 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>{mode === 'register' ? 'Register Account' : 'Sign In'}</span>
              <Sparkles className="w-4 h-4 text-amber-400" />
            </button>
          </div>
        </form>
    </div>
  );
};
