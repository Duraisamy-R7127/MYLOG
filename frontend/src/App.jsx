import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import { AuthProvider, useAuth } from './context/AuthContext';
import { PinLockProvider, usePinLock } from './context/PinLockContext';
import { NotificationProvider } from './context/NotificationContext';

import MainLayout from './layouts/MainLayout';
import LoadingSpinner from './components/LoadingSpinner';
import PinLockScreen from './pages/PinLock/PinLockScreen';

import Dashboard from './pages/Dashboard/Dashboard';
import Tasks from './pages/Tasks/Tasks';
import CalendarPage from './pages/Calendar/CalendarPage';
import Notifications from './pages/Notifications/Notifications';
import Hackathons from './pages/Hackathons/Hackathons';
import Projects from './pages/Projects/Projects';
import Ideas from './pages/Ideas/Ideas';
import LeetCode from './pages/LeetCode/LeetCode';
import DataStructures from './pages/DataStructures/DataStructures';
import Files from './pages/Files/Files';
import Certificates from './pages/Certificates/Certificates';
import Resume from './pages/Resume/Resume';
import Profile from './pages/Profile/Profile';
import Settings from './pages/Settings/Settings';

const ProtectedGate = ({ children }) => {
  const { user, loading } = useAuth();
  const { isLocked } = usePinLock();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-primary)]">
        <LoadingSpinner label="Loading MYLOG..." />
      </div>
    );
  }

  if (!user || isLocked) {
    return <PinLockScreen />;
  }

  return children;
};

function App() {
  return (
    <AuthProvider>
      <PinLockProvider>
        <NotificationProvider>
          <BrowserRouter>
            <Routes>
              <Route
                path="/"
                element={
                  <ProtectedGate>
                    <MainLayout />
                  </ProtectedGate>
                }
              >
                <Route index element={<Navigate to="/dashboard" replace />} />
                <Route path="dashboard" element={<Dashboard />} />
                <Route path="tasks" element={<Tasks />} />
                <Route path="calendar" element={<CalendarPage />} />
                <Route path="notifications" element={<Notifications />} />
                <Route path="hackathons" element={<Hackathons />} />
                <Route path="projects" element={<Projects />} />
                <Route path="ideas" element={<Ideas />} />
                <Route path="leetcode" element={<LeetCode />} />
                <Route path="data-structures" element={<DataStructures />} />
                <Route path="files" element={<Files />} />
                <Route path="certificates" element={<Certificates />} />
                <Route path="resume" element={<Resume />} />
                <Route path="profile" element={<Profile />} />
                <Route path="settings" element={<Settings />} />
              </Route>

              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </BrowserRouter>
          <ToastContainer
            position="bottom-right"
            autoClose={3000}
            toastClassName="!bg-white !text-slate-800 !border !border-[#BAE6FD] !rounded-xl !shadow-lg"
          />
        </NotificationProvider>
      </PinLockProvider>
    </AuthProvider>
  );
}

export default App;
