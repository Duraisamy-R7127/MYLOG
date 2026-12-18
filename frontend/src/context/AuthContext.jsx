import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api, { getStoredToken, setStoredToken, clearStoredToken } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [pinStatus, setPinStatus] = useState({ pinEnabled: true, pinLength: 4 });
  const [loading, setLoading] = useState(true);

  const applyTheme = useCallback(() => {
    localStorage.setItem('mylog_theme', 'light');
    document.documentElement.classList.remove('dark');
  }, []);

  const initSession = useCallback(async () => {
    setLoading(true);
    try {
      const token = getStoredToken();
      if (token) {
        const { data } = await api.get('/auth/me');
        const u = data.data.user;
        setUser(u);
        setPinStatus({ pinEnabled: Boolean(u.pinEnabled), pinLength: u.pinLength || 4 });
        applyTheme(u.theme || 'dark');
        setLoading(false);
        return;
      }
    } catch {
      clearStoredToken();
      setUser(null);
    }

    // No valid token: check PIN status from backend
    try {
      const { data } = await api.get('/pin/status');
      const status = data.data;
      setPinStatus(status);

      // If PIN lock was disabled in Settings, authenticate automatically
      if (!status.pinEnabled) {
        const loginRes = await api.post('/pin/login', {});
        const { token, user: u } = loginRes.data.data;
        setStoredToken(token, true);
        sessionStorage.setItem('mylog_pin_unlocked', 'true');
        setUser(u);
        applyTheme(u.theme || 'dark');
      }
    } catch {
      // fallback to showing PIN screen
    } finally {
      setLoading(false);
    }
  }, [applyTheme]);

  useEffect(() => {
    initSession();
    const handleUnauth = () => {
      clearStoredToken();
      sessionStorage.removeItem('mylog_pin_unlocked');
      setUser(null);
    };
    window.addEventListener('mylog:unauthorized', handleUnauth);
    return () => window.removeEventListener('mylog:unauthorized', handleUnauth);
  }, [initSession]);

  const unlockWithPinLogin = async (pin) => {
    const { data } = await api.post('/pin/login', { pin });
    const { token, user: u } = data.data;
    setStoredToken(token, true);
    sessionStorage.setItem('mylog_pin_unlocked', 'true');
    setUser(u);
    setPinStatus({ pinEnabled: Boolean(u.pinEnabled), pinLength: u.pinLength || 4 });
    applyTheme(u.theme || 'dark');
    return u;
  };

  const lockSession = () => {
    sessionStorage.setItem('mylog_pin_unlocked', 'false');
  };

  const updateUserState = (updatedUser) => {
    setUser(updatedUser);
    if (updatedUser) {
      setPinStatus({
        pinEnabled: Boolean(updatedUser.pinEnabled),
        pinLength: updatedUser.pinLength || 4,
      });
      if (updatedUser.theme) applyTheme(updatedUser.theme);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        pinStatus,
        loading,
        unlockWithPinLogin,
        lockSession,
        updateUserState,
        applyTheme,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
