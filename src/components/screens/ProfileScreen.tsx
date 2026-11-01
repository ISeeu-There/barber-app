import React, { useState } from 'react';
import {
  Settings,
  Calendar,
  Bell,
  HelpCircle,
  Info,
  Shield,
  ChevronRight,
  CheckCircle2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';

export const ProfileScreen: React.FC = () => {
  const { user, setScreen, setShowAdminModal, setNotificationToast, setShowLockScreenNotification } = useApp();
  const [activeModal, setActiveModal] = useState<string | null>(null);

  const handleLogout = () => {
    setNotificationToast('Logged out.');
    setScreen('splash');
  };

  return (
    <div className="min-h-full pb-6 pt-safe pt-4 px-5 flex flex-col justify-between bg-white text-slate-900 select-none">
      <div>
        {/* Top Header */}
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-black tracking-tight text-slate-950">
            Profile
          </h1>
          <button
            onClick={() => setActiveModal('settings')}
            className="w-10 h-10 -mr-2 rounded-full flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
            aria-label="Settings"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>

        {/* User Card */}
        <div className="flex flex-col items-center text-center mb-8">
          <div className="w-20 h-20 rounded-full bg-slate-950 text-white flex items-center justify-center text-3xl font-black shadow-lg shadow-slate-950/20 mb-3">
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
        <div className="bg-white rounded-3xl border border-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)] divide-y divide-slate-100/90 overflow-hidden mb-8">
          {/* My Appointments */}
          <button
            onClick={() => setScreen('appointments')}
            className="w-full flex items-center justify-between p-4 hover:bg-slate-50 transition-colors text-left cursor-pointer"
          >
            <div className="flex items-center gap-3.5">
              <div className="text-slate-500">
                <Calendar className="w-4 h-4" />
              </div>
              <span className="text-xs sm:text-sm font-semibold text-slate-800">
                My Appointments
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          {/* Notifications */}
          <button
            onClick={() => setActiveModal('notifications')}
            className="w-full flex items-center justify-between p-4 hover:bg-slate-50 transition-colors text-left cursor-pointer"
          >
            <div className="flex items-center gap-3.5">
              <div className="text-slate-500">
                <Bell className="w-4 h-4" />
              </div>
              <span className="text-xs sm:text-sm font-semibold text-slate-800">
                Notifications
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          {/* Help & Support */}
          <button
            onClick={() => setActiveModal('help')}
            className="w-full flex items-center justify-between p-4 hover:bg-slate-50 transition-colors text-left cursor-pointer"
          >
            <div className="flex items-center gap-3.5">
              <div className="text-slate-500">
                <HelpCircle className="w-4 h-4" />
              </div>
              <span className="text-xs sm:text-sm font-semibold text-slate-800">
                Help & Support
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          {/* About */}
          <button
            onClick={() => setActiveModal('about')}
            className="w-full flex items-center justify-between p-4 hover:bg-slate-50 transition-colors text-left cursor-pointer"
          >
            <div className="flex items-center gap-3.5">
              <div className="text-slate-500">
                <Info className="w-4 h-4" />
              </div>
              <span className="text-xs sm:text-sm font-semibold text-slate-800">
                About
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          {/* Barber Admin Portal */}
          <button
            onClick={() => setShowAdminModal(true)}
            className="w-full flex items-center justify-between p-4 hover:bg-amber-50/50 transition-colors text-left cursor-pointer"
          >
            <div className="flex items-center gap-3.5">
              <div className="text-amber-500">
                <Shield className="w-4 h-4" />
              </div>
              <span className="text-xs sm:text-sm font-semibold text-slate-800">
                Barber Admin Portal
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="bg-amber-100 text-amber-900 text-[10px] font-bold px-2.5 py-1 rounded-full">
                Manage
              </span>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </div>
          </button>
        </div>
      </div>

      {/* Log Out Button */}
      <div className="mt-4">
        <button
          onClick={handleLogout}
          className="w-full py-3.5 px-4 bg-red-50 hover:bg-red-100 active:scale-[0.98] text-red-600 font-bold text-xs sm:text-sm rounded-2xl transition-all cursor-pointer"
        >
          Log Out
        </button>
      </div>

      {/* Simple Sub-Modals (Notifications, Help, About) */}
      {activeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl p-6 max-w-xs w-full shadow-2xl text-center">
            {activeModal === 'notifications' && (
              <>
                <Bell className="w-8 h-8 text-amber-500 mx-auto mb-2" />
                <h3 className="text-base font-extrabold text-slate-900">
                  Notification Alerts
                </h3>
                <p className="text-xs text-slate-500 mt-1 mb-4">
                  SMS and Push notifications are active. You will receive an alert when you are 1 client away.
                </p>
                <div className="space-y-2 text-left bg-slate-50 p-3 rounded-2xl text-xs font-semibold text-slate-700 mb-4">
                  <div className="flex items-center justify-between">
                    <span>Turn countdown alerts</span>
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  </div>
                  <div className="flex items-center justify-between">
                    <span>SMS text reminders</span>
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveModal(null);
                    setShowLockScreenNotification(true);
                  }}
                  className="w-full mb-3 py-2.5 px-3 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 cursor-pointer shadow-sm transition-all"
                >
                  <Bell className="w-3.5 h-3.5" />
                  <span>Send Test Notification</span>
                </button>
              </>
            )}

            {activeModal === 'help' && (
              <>
                <HelpCircle className="w-8 h-8 text-slate-800 mx-auto mb-2" />
                <h3 className="text-base font-extrabold text-slate-900">
                  Help & Support
                </h3>
                <p className="text-xs text-slate-500 mt-1 mb-4">
                  Need to reschedule or contact your barber? Call our studio desk directly.
                </p>
                <div className="text-xs font-bold text-slate-900 bg-slate-50 p-3 rounded-2xl mb-4">
                  📞 +1 (800) 555-BARBER<br />
                  ✉️ hello@barberly.shop
                </div>
              </>
            )}

            {activeModal === 'about' && (
              <>
                <div className="w-10 h-10 rounded-xl bg-slate-950 text-white flex items-center justify-center mx-auto mb-2 font-black text-sm">
                  B
                </div>
                <h3 className="text-base font-extrabold text-slate-900">
                  Barberly v1.0.0
                </h3>
                <p className="text-xs text-slate-500 mt-1 mb-4">
                  Premium barber queue management and booking Android app.
                </p>
              </>
            )}

            {activeModal === 'settings' && (
              <>
                <Settings className="w-8 h-8 text-slate-800 mx-auto mb-2" />
                <h3 className="text-base font-extrabold text-slate-900">
                  User Preferences
                </h3>
                <p className="text-xs text-slate-500 mt-1 mb-4">
                  Profile: {user.name} ({user.email})
                </p>
              </>
            )}

            <button
              onClick={() => setActiveModal(null)}
              className="w-full py-2.5 bg-slate-950 text-white text-xs font-bold rounded-xl hover:bg-slate-800 cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
