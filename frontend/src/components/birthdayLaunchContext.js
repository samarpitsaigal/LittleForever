import { createContext, useContext } from 'react';

export const BirthdayLaunchContext = createContext(null);

export function useBirthdayLaunch() {
  const ctx = useContext(BirthdayLaunchContext);
  if (!ctx) {
    throw new Error('useBirthdayLaunch must be used within a BirthdayLaunchProvider');
  }
  return ctx;
}
