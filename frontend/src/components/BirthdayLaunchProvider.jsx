import { useCallback, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import BirthdayTransition from './BirthdayTransition';
import { BirthdayLaunchContext } from './birthdayLaunchContext';

export function BirthdayLaunchProvider({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [launching, setLaunching] = useState(false);

  const launchBirthday = useCallback(() => {
    if (location.pathname === '/birthday') {
      return;
    }
    setLaunching(true);
  }, [location.pathname]);

  const goToBirthday = useCallback(() => {
    navigate('/birthday');
  }, [navigate]);

  const finishLaunch = useCallback(() => {
    setLaunching(false);
  }, []);

  const value = useMemo(() => ({ launchBirthday }), [launchBirthday]);

  return (
    <BirthdayLaunchContext.Provider value={value}>
      {children}
      <AnimatePresence>
        {launching && (
          <BirthdayTransition
            key="birthday-transition"
            onNavigate={goToBirthday}
            onComplete={finishLaunch}
          />
        )}
      </AnimatePresence>
    </BirthdayLaunchContext.Provider>
  );
}
