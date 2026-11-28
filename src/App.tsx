import React from 'react';
import { AppProvider, useApp } from './context/AppContext.tsx';
import { DeviceFrame } from './components/common/DeviceFrame.tsx';
import { SplashScreen } from './components/screens/SplashScreen.tsx';
import { AuthScreen } from './components/screens/AuthScreen.tsx';
import { HomeScreen } from './components/screens/HomeScreen.tsx';
import { HaircutDetailsScreen } from './components/screens/HaircutDetailsScreen.tsx';
import { ConfirmationScreen } from './components/screens/ConfirmationScreen.tsx';
import { AppointmentsScreen } from './components/screens/AppointmentsScreen.tsx';
import { QueueScreen } from './components/screens/QueueScreen.tsx';
import { ProfileScreen } from './components/screens/ProfileScreen.tsx';
import { AdminScreen } from './components/screens/AdminScreen.tsx';
import { BottomNav } from './components/navigation/BottomNav.tsx';
import { LockScreenNotification } from './components/common/LockScreenNotification.tsx';
import { BarberInfoModal } from './components/common/BarberInfoModal.tsx';
import { AdminPortalModal } from './components/common/AdminPortalModal.tsx';

const AppContent: React.FC = () => {
  const { screen, user } = useApp();

  const isStaff = user?.role === 'barber' || user?.role === 'admin';
  const showBottomNav =
    !isStaff &&
    (screen === 'home' ||
      screen === 'appointments' ||
      screen === 'profile');

  const renderActiveScreenContent = () => {
    if (
      isStaff &&
      (screen === 'home' ||
        screen === 'haircut-details' ||
        screen === 'confirmation' ||
        screen === 'appointments' ||
        screen === 'queue')
    ) {
      return <AdminScreen />;
    }

    switch (screen) {
      case 'splash':
        return <SplashScreen />;
      case 'auth':
        return <AuthScreen />;
      case 'home':
        return <HomeScreen />;
      case 'haircut-details':
        return <HaircutDetailsScreen />;
      case 'confirmation':
        return <ConfirmationScreen />;
      case 'appointments':
        return <AppointmentsScreen />;
      case 'queue':
        return <QueueScreen />;
      case 'profile':
        return <ProfileScreen />;
      case 'admin':
        return isStaff ? <AdminScreen /> : <HomeScreen />;
      default:
        return isStaff ? <AdminScreen /> : <HomeScreen />;
    }
  };

  return (
    <DeviceFrame>
      <div className="relative w-full h-full flex flex-col overflow-hidden bg-white">
        {/* Scrollable screen content */}
        <div className="flex-1 overflow-y-auto no-scrollbar flex flex-col">
          {renderActiveScreenContent()}
        </div>

        {/* Bottom Nav pinned inside the mobile frame */}
        {showBottomNav && <BottomNav />}

        {/* Clean bottom spacing on screens without bottom nav */}
        {!showBottomNav && screen !== 'splash' && (
          <div className="w-full bg-white h-5 shrink-0 z-20" />
        )}
      </div>

      {/* Global Interactive Overlays */}
      <LockScreenNotification />
      <BarberInfoModal />
      <AdminPortalModal />
    </DeviceFrame>
  );
};

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
