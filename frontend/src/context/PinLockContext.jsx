import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import api from '../services/api';
import { useAuth } from './AuthContext';

const PinLockContext = createContext(null);

export const PinLockProvider = ({ children }) => {
  const { user, unlockWithPinLogin, lockSession } = useAuth();
  const [isLocked, setIsLocked] = useState(true);
  const timerRef = useRef(null);

  useEffect(() => {
    if (!user) {
      setIsLocked(true);
      return;
    }
    if (user.pinEnabled) {
      const unlocked = sessionStorage.getItem('mylog_pin_unlocked') === 'true';
      setIsLocked(!unlocked);
    } else {
      setIsLocked(false);
    }
  }, [user]);

  const lockNow = useCallback(async () => {
    if (!user?.pinEnabled) return;
    try {
      await api.post('/pin/lock');
    } catch {
      // ignore network errors on lock
    }
    lockSession();
    setIsLocked(true);
  }, [user?.pinEnabled, lockSession]);

  const resetInactivityTimer = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (!user?.pinEnabled || isLocked) return;

    const mins = user.autoLockMinutes || 15;
    timerRef.current = setTimeout(() => {
      lockNow();
    }, mins * 60 * 1000);
  }, [user?.pinEnabled, user?.autoLockMinutes, isLocked, lockNow]);

  useEffect(() => {
    if (!user?.pinEnabled || isLocked) {
      if (timerRef.current) clearTimeout(timerRef.current);
      return;
    }

    const events = ['mousemove', 'keydown', 'click', 'scroll', 'touchstart'];
    const handleActivity = () => resetInactivityTimer();

    events.forEach((ev) => window.addEventListener(ev, handleActivity, { passive: true }));
    resetInactivityTimer();

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      events.forEach((ev) => window.removeEventListener(ev, handleActivity));
    };
  }, [user?.pinEnabled, isLocked, resetInactivityTimer]);

  const unlockWithPin = async (pin) => {
    if (!user) {
      await unlockWithPinLogin(pin);
    } else {
      await api.post('/pin/verify', { pin });
      sessionStorage.setItem('mylog_pin_unlocked', 'true');
    }
    setIsLocked(false);
  };

  return (
    <PinLockContext.Provider value={{ isLocked, lockNow, unlockWithPin }}>
      {children}
    </PinLockContext.Provider>
  );
};

export const usePinLock = () => useContext(PinLockContext);
