import React, { useState } from 'react';
import {
  Settings,
  HelpCircle,
  Info,
  Shield,
  ChevronRight,
  User,
  Lock,
  Eye,
  EyeOff,
  Check,
  AlertCircle,
  X,
  Sparkles,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useApp } from '../../context/AppContext.tsx';

export const ProfileScreen: React.FC = () => {
  const {
    user,
    setUser,
    setScreen,
    setNotificationToast,
    pendingRequestsCount,
  } = useApp();

  const [activeModal, setActiveModal] = useState<'settings' | 'help' | 'about' | null>(null);

  // Settings state
  const [settingsTab, setSettingsTab] = useState<'name' | 'password'>('name');
  const [editName, setEditName] = useState(user.name);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [settingsError, setSettingsError] = useState<string | null>(null);
  const [settingsSuccess, setSettingsSuccess] = useState<string | null>(null);

  const openSettings = (initialTab: 'name' | 'password' = 'name') => {
    setEditName(user.name);
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setSettingsError(null);
    setSettingsSuccess(null);
    setSettingsTab(initialTab);
    setActiveModal('settings');
  };

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsError(null);
    setSettingsSuccess(null);

    const trimmed = editName.trim();
    if (!trimmed) {
      setSettingsError('Please enter a valid user name.');
      return;
    }

    const initial = (trimmed.charAt(0) || 'A').toUpperCase();
    setUser((prev) => ({
      ...prev,
      name: trimmed,
      avatarInitial: initial,
    }));

    setSettingsSuccess('User name updated successfully!');
    setNotificationToast(`Profile name changed to ${trimmed}`);
  };

  const handleUpdatePassword = (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsError(null);
    setSettingsSuccess(null);

    if (!newPassword || newPassword.length < 6) {
      setSettingsError('New password must be at least 6 characters.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setSettingsError('New passwords do not match.');
      return;
    }

    // Success simulation
    setSettingsSuccess('Password changed successfully! 🔒');
    setNotificationToast('Your password has been updated.');
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
  };

  const handleLogout = () => {
    setNotificationToast('Logged out.');
    setScreen('splash');
  };

  return (
    <div className="min-h-full pb-8 pt-11 px-5 flex flex-col justify-between bg-white text-slate-900 select-none">
      <div>
        {/* User Card */}
        <div className="flex flex-col items-center text-center mb-8">
          <div className="w-20 h-20 rounded-full bg-slate-950 text-white flex items-center justify-center text-3xl font-black shadow-lg shadow-slate-950/20 mb-3 border-2 border-slate-900">
            {user.avatarInitial}
          </div>
          <h2 className="text-xl font-black tracking-tight text-slate-900">
            {user.name}
          </h2>
          <p className="text-xs font-semibold text-slate-400 mt-0.5">
            {user.email}
          </p>
        </div>

        {/* Menu Items Card */}
        <div className="bg-white rounded-3xl border border-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)] divide-y divide-slate-100/90 overflow-hidden mb-6">
          {/* Account Settings */}
          <button
            onClick={() => openSettings('name')}
            className="w-full flex items-center justify-between p-4 hover:bg-slate-50 transition-colors text-left cursor-pointer"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-8 h-8 rounded-xl bg-slate-100 flex items-center justify-center text-slate-700 shrink-0">
                <Settings className="w-4 h-4" />
              </div>
              <span className="text-xs sm:text-sm font-bold text-slate-900">
                Account Settings
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
          </button>

          {/* Help & Support */}
          <button
            onClick={() => setActiveModal('help')}
            className="w-full flex items-center justify-between p-4 hover:bg-slate-50 transition-colors text-left cursor-pointer"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-8 h-8 rounded-xl bg-slate-100 flex items-center justify-center text-slate-700 shrink-0">
                <HelpCircle className="w-4 h-4" />
              </div>
              <span className="text-xs sm:text-sm font-semibold text-slate-800">
                Help & Support
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
          </button>

          {/* About */}
          <button
            onClick={() => setActiveModal('about')}
            className="w-full flex items-center justify-between p-4 hover:bg-slate-50 transition-colors text-left cursor-pointer"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-8 h-8 rounded-xl bg-slate-100 flex items-center justify-center text-slate-700 shrink-0">
                <Info className="w-4 h-4" />
              </div>
              <span className="text-xs sm:text-sm font-semibold text-slate-800">
                About
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
          </button>

          {/* Barber Admin Portal */}
          <button
            onClick={() => setScreen('admin')}
            className="w-full flex items-center justify-between p-4 hover:bg-amber-50/50 transition-colors text-left cursor-pointer"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-8 h-8 rounded-xl bg-amber-100 flex items-center justify-center text-amber-700 shrink-0">
                <Shield className="w-4 h-4" />
              </div>
              <span className="text-xs sm:text-sm font-bold text-slate-900 whitespace-nowrap">
                Barber Admin Portal
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {pendingRequestsCount > 0 ? (
                <span className="bg-amber-400 text-slate-950 text-[11px] font-black px-2.5 py-0.5 rounded-full flex items-center shadow-xs whitespace-nowrap">
                  {pendingRequestsCount} Pending
                </span>
              ) : (
                <span className="bg-amber-100 text-amber-900 text-[11px] font-bold px-2.5 py-0.5 rounded-full whitespace-nowrap">
                  Manage
                </span>
              )}
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </div>
          </button>
        </div>
      </div>

      {/* Log Out Button */}
      <div className="mt-6 mb-4">
        <button
          onClick={handleLogout}
          className="w-full py-3.5 px-4 bg-red-50 hover:bg-red-100 active:scale-[0.98] text-red-600 font-bold text-xs sm:text-sm rounded-2xl transition-all cursor-pointer"
        >
          Log Out
        </button>
      </div>

      {/* Modals */}
      <AnimatePresence>
        {activeModal === 'settings' && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="bg-white rounded-3xl p-5 max-w-sm w-full shadow-2xl max-h-[90vh] overflow-y-auto"
            >
              {/* Settings Header */}
              <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-slate-950 text-white flex items-center justify-center">
                    <Settings className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-slate-950">
                      Account Settings
                    </h3>
                    <p className="text-[11px] text-slate-400 font-medium">
                      Manage your name and credentials
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                  aria-label="Close settings"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Segmented Switcher: [ Change Name | Change Password ] */}
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100/90 rounded-2xl mb-4 relative">
                <button
                  type="button"
                  onClick={() => {
                    setSettingsTab('name');
                    setSettingsError(null);
                    setSettingsSuccess(null);
                  }}
                  className={`relative py-2 text-xs font-bold rounded-xl transition-all flex items-center justify-center cursor-pointer select-none ${
                    settingsTab === 'name' ? 'text-white' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {settingsTab === 'name' && (
                    <motion.div
                      layoutId="activeSettingsTabPill"
                      className="absolute inset-0 bg-slate-950 rounded-xl shadow-xs"
                      transition={{ type: 'spring' as const, stiffness: 450, damping: 32 }}
                    />
                  )}
                  <span className="relative z-10">User Name</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSettingsTab('password');
                    setSettingsError(null);
                    setSettingsSuccess(null);
                  }}
                  className={`relative py-2 text-xs font-bold rounded-xl transition-all flex items-center justify-center cursor-pointer select-none ${
                    settingsTab === 'password' ? 'text-white' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {settingsTab === 'password' && (
                    <motion.div
                      layoutId="activeSettingsTabPill"
                      className="absolute inset-0 bg-slate-950 rounded-xl shadow-xs"
                      transition={{ type: 'spring' as const, stiffness: 450, damping: 32 }}
                    />
                  )}
                  <span className="relative z-10">Password</span>
                </button>
              </div>

              {/* Status alerts */}
              {settingsError && (
                <div className="mb-3 p-2.5 bg-red-50 border border-red-200 text-red-700 text-xs font-semibold rounded-xl flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                  <span>{settingsError}</span>
                </div>
              )}

              {settingsSuccess && (
                <div className="mb-3 p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold rounded-xl flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{settingsSuccess}</span>
                </div>
              )}

              {/* Tab 1: Edit User Name Form */}
              {settingsTab === 'name' && (
                <form onSubmit={handleSaveName} className="space-y-3.5">
                  <div className="space-y-1.5">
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
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        placeholder="Enter your name"
                        className="w-full h-11 pl-10 pr-4 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-950 focus:bg-white transition-all"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 block">
                      Email Address
                    </label>
                    <input
                      type="email"
                      disabled
                      value={user.email}
                      className="w-full h-11 px-3.5 bg-slate-100 border border-slate-200 text-slate-500 text-xs sm:text-sm font-semibold rounded-xl cursor-not-allowed"
                    />
                    <span className="text-[10px] text-slate-400">
                      Email is linked to your Barberly appointments account.
                    </span>
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      className="w-full h-11 bg-slate-950 hover:bg-slate-900 active:scale-[0.98] text-white font-bold text-xs sm:text-sm rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-md shadow-slate-950/10"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                      <span>Save Name</span>
                    </button>
                  </div>
                </form>
              )}

              {/* Tab 2: Change Password Form */}
              {settingsTab === 'password' && (
                <form onSubmit={handleUpdatePassword} className="space-y-3">
                  {/* Current Password */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">
                      Current Password
                    </label>
                    <div className="relative flex items-center">
                      <div className="absolute left-3 text-slate-400 pointer-events-none">
                        <Lock className="w-4 h-4" />
                      </div>
                      <input
                        type={showCurrentPassword ? 'text' : 'password'}
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        placeholder="Enter current password"
                        className="w-full h-10 pl-9 pr-10 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-950 focus:bg-white transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                        className="absolute right-3 text-slate-400 hover:text-slate-700 cursor-pointer p-1"
                        aria-label="Toggle password visibility"
                      >
                        {showCurrentPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>

                  {/* New Password */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">
                      New Password
                    </label>
                    <div className="relative flex items-center">
                      <div className="absolute left-3 text-slate-400 pointer-events-none">
                        <Lock className="w-4 h-4" />
                      </div>
                      <input
                        type={showNewPassword ? 'text' : 'password'}
                        required
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="At least 6 characters"
                        className="w-full h-10 pl-9 pr-10 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-950 focus:bg-white transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        className="absolute right-3 text-slate-400 hover:text-slate-700 cursor-pointer p-1"
                        aria-label="Toggle password visibility"
                      >
                        {showNewPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>

                  {/* Confirm New Password */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-slate-700 block">
                        Confirm New Password
                      </label>
                      {newPassword && confirmPassword && newPassword === confirmPassword && (
                        <span className="text-[10px] font-extrabold text-emerald-600 flex items-center gap-0.5">
                          <Check className="w-3 h-3" />
                          <span>Matches</span>
                        </span>
                      )}
                    </div>
                    <div className="relative flex items-center">
                      <div className="absolute left-3 text-slate-400 pointer-events-none">
                        <Lock className="w-4 h-4" />
                      </div>
                      <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        required
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter new password"
                        className="w-full h-10 pl-9 pr-10 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-950 focus:bg-white transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-3 text-slate-400 hover:text-slate-700 cursor-pointer p-1"
                        aria-label="Toggle password visibility"
                      >
                        {showConfirmPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      className="w-full h-11 bg-slate-950 hover:bg-slate-900 active:scale-[0.98] text-white font-bold text-xs sm:text-sm rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-md shadow-slate-950/10"
                    >
                      <Lock className="w-3.5 h-3.5 text-amber-400" />
                      <span>Update Password</span>
                    </button>
                  </div>
                </form>
              )}
            </motion.div>
          </div>
        )}

        {/* Help & Support Modal */}
        {activeModal === 'help' && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl p-6 max-w-xs w-full shadow-2xl text-center"
            >
              <HelpCircle className="w-8 h-8 text-slate-800 mx-auto mb-2" />
              <h3 className="text-base font-extrabold text-slate-900">
                Help & Support
              </h3>
              <p className="text-xs text-slate-500 mt-1 mb-4">
                Need to reschedule or contact your barber? Call our studio desk directly.
              </p>
              <div className="text-xs font-bold text-slate-900 bg-slate-50 p-3 rounded-2xl mb-4 leading-relaxed">
                📞 +1 (800) 555-BARBER<br />
                ✉️ hello@barberly.shop
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="w-full py-2.5 bg-slate-950 text-white text-xs font-bold rounded-xl hover:bg-slate-800 cursor-pointer"
              >
                Close
              </button>
            </motion.div>
          </div>
        )}

        {/* About Modal */}
        {activeModal === 'about' && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl p-6 max-w-xs w-full shadow-2xl text-center"
            >
              <div className="w-10 h-10 rounded-xl bg-slate-950 text-white flex items-center justify-center mx-auto mb-2 font-black text-sm">
                B
              </div>
              <h3 className="text-base font-extrabold text-slate-900">
                Barberly v1.0.0
              </h3>
              <p className="text-xs text-slate-500 mt-1 mb-4">
                Premium barber queue management and booking mobile application.
              </p>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="w-full py-2.5 bg-slate-950 text-white text-xs font-bold rounded-xl hover:bg-slate-800 cursor-pointer"
              >
                Close
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
