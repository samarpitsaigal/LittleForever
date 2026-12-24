import { useCallback, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import BirthdayTransition from './BirthdayTransition';
import { BirthdayLaunchContext } from './birthdayLaunchContext';
import { prefetchPage } from '../utils/prefetch';

export function BirthdayLaunchProvider({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [target, setTarget] = useState(null);

  const launchTo = useCallback(
    (path) => {
      if (location.pathname === path) return;
      // Start loading the destination chunk immediately so data/page is ready
      // by the time the heart animation finishes and we navigate.
      prefetchPage(path);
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

  const launchApology = useCallback(() => {
    launchTo('/apology');
  }, [launchTo]);

  const goToTarget = useCallback(() => {
    if (target) navigate(target);
  }, [navigate, target]);

  const finishLaunch = useCallback(() => {
    setTarget(null);
  }, []);

  const value = useMemo(
    () => ({ launchBirthday, launchAnniversary, launchApology }),
    [launchBirthday, launchAnniversary, launchApology]
  );

  const label =
    target === '/anniversary'
      ? 'Preparing your anniversary surprise'
      : target === '/apology'
        ? 'Preparing your apology message'
        : 'Preparing your birthday surprise';

  return (
    <BirthdayLaunchContext.Provider value={value}>
      {children}
      <AnimatePresence>
        {target && (
          <BirthdayTransition
            key={`launch-transition-${target}`}
            label={label}
            onNavigate={goToTarget}
            onComplete={finishLaunch}
          />
        )}
      </AnimatePresence>
    </BirthdayLaunchContext.Provider>
  );
}
