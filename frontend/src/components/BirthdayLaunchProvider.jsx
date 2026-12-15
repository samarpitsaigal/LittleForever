import { useCallback, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import BirthdayTransition from './BirthdayTransition';
import { BirthdayLaunchContext } from './birthdayLaunchContext';

export function BirthdayLaunchProvider({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [target, setTarget] = useState(null);

  const launchTo = useCallback(
    (path) => {
      if (location.pathname === path) return;
      setTarget(path);
    },
    [location.pathname]
  );

  const launchBirthday = useCallback(() => {
    launchTo('/birthday');
  }, [launchTo]);

  const launchAnniversary = useCallback(() => {
    launchTo('/anniversary');
  }, [launchTo]);

  const goToTarget = useCallback(() => {
    if (target) navigate(target);
  }, [navigate, target]);

  const finishLaunch = useCallback(() => {
    setTarget(null);
  }, []);

  const value = useMemo(
    () => ({ launchBirthday, launchAnniversary }),
    [launchBirthday, launchAnniversary]
  );

  return (
    <BirthdayLaunchContext.Provider value={value}>
      {children}
      <AnimatePresence>
        {target && (
          <BirthdayTransition
            key={`launch-transition-${target}`}
            label={target === '/anniversary' ? 'Preparing your anniversary surprise' : 'Preparing your birthday surprise'}
            onNavigate={goToTarget}
            onComplete={finishLaunch}
          />
        )}
      </AnimatePresence>
    </BirthdayLaunchContext.Provider>
  );
}
