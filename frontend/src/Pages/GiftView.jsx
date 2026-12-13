import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { getGift, unlockGift } from '../api/birthday';
import BirthdayTransition from '../components/BirthdayTransition';
import { GiftReveal, LockedGate } from './Birthday';
import { playChime, playClick, playTick } from '../utils/sfx';

function GiftBackdrop() {
  return (
    <>
      <div className="pointer-events-none absolute -left-24 top-10 h-64 w-64 rounded-full bg-[#F3C9D4]/60 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 bottom-10 h-72 w-72 rounded-full bg-[#F7D9B8]/50 blur-3xl" />
    </>
  );
}

export default function GiftView() {
  const { slug } = useParams();
  const navigate = useNavigate();

  const [code, setCode] = useState('');
  const [lookup, setLookup] = useState({ slug: null, info: null, error: '' });

  const [enteredPin, setEnteredPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [shake, setShake] = useState(false);
  const [isUnlocking, setIsUnlocking] = useState(false);
  const [revealedData, setRevealedData] = useState(null);
  const [celebrating, setCelebrating] = useState(false);
  const [unlocked, setUnlocked] = useState(false);

  const info = lookup.slug === slug ? lookup.info : null;
  const loadError = lookup.slug === slug ? lookup.error : '';
  const isLoading = Boolean(slug) && lookup.slug !== slug;
  const pinLength = info?.pinLength ?? 4;

  useEffect(() => {
    if (!slug) return undefined;

    let active = true;

    getGift(slug)
      .then((gift) => {
        if (active) setLookup({ slug, info: gift, error: '' });
      })
      .catch((err) => {
        if (active) {
          setLookup({ slug, info: null, error: err.message || 'This gift could not be found.' });
        }
      });

    return () => {
      active = false;
    };
  }, [slug]);

  const handleCodeSubmit = (event) => {
    event.preventDefault();
    const cleaned = code
      .trim()
      .replace(/^https?:\/\/[^/]+\/gift\//i, '')
      .replace(/^\/?gift\//i, '')
      .replace(/[?#].*$/, '')
      .replace(/\/+$/, '');
    if (!cleaned) return;
    playClick();
    navigate(`/gift/${encodeURIComponent(cleaned)}`);
  };

  const handleEnteredPinChange = (value) => {
    setPinError('');
    playTick();
    setEnteredPin(value.replace(/\D/g, '').slice(0, pinLength));
  };

  const handleUnlock = async (event) => {
    event.preventDefault();
    if (!slug) return;
    setIsUnlocking(true);
    try {
      const gift = await unlockGift(slug, enteredPin);
      setRevealedData(gift);
      setPinError('');
      setCelebrating(true);
      playChime();
    } catch (err) {
      setPinError(err.message || 'Oops! That pass is not right. Please try again.');
      setShake(true);
      window.setTimeout(() => setShake(false), 500);
    } finally {
      setIsUnlocking(false);
    }
  };

  const revealGift = useCallback(() => {
    setUnlocked(true);
  }, []);

  const finishCelebration = useCallback(() => {
    setCelebrating(false);
  }, []);

  if (isLoading) {
    return (
      <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-gradient-to-b from-[#F5DCE3] via-[#F7E6EA] to-[#FAF7F5] px-6">
        <GiftBackdrop />
        <div className="relative flex flex-col items-center gap-5">
          <motion.span
            className="text-6xl"
            animate={{ y: [0, -12, 0], rotate: [0, -5, 5, 0] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
          >
            🎁
          </motion.span>
          <motion.p
            className="text-sm font-medium text-[#7A3B4A]"
            animate={{ opacity: [0.4, 1, 0.4] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
          >
            Fetching your gift…
          </motion.p>
        </div>
      </div>
    );
  }

  if (!slug || loadError) {
    return (
      <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-gradient-to-b from-[#F5DCE3] via-[#F7E6EA] to-[#FAF7F5] px-6 py-16">
        <GiftBackdrop />
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="relative w-full max-w-md rounded-3xl border border-white/70 bg-white/85 p-8 text-center shadow-xl backdrop-blur-sm sm:p-10"
        >
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#FBE8ED] text-[#C81E4C]">
            <span className="text-4xl" aria-hidden="true">🎁</span>
          </div>
          <h1 className="mt-6 font-serif text-3xl font-bold tracking-tight text-[#1E1E1E]">
            Open your gift
          </h1>
          <p className="mt-2.5 text-sm text-[#6E6365]">
            Paste the gift link or type the gift code to unwrap your surprise.
          </p>

          <form onSubmit={handleCodeSubmit} className="mt-7 flex flex-col gap-3">
            <input
              autoFocus
              value={code}
              onChange={(event) => {
                playTick();
                setCode(event.target.value);
              }}
              placeholder="Gift code or link"
              aria-label="Gift code or link"
              className="w-full rounded-xl border border-[#E5DFDB] bg-[#F5F1EE] px-4 py-3.5 text-center text-base font-medium text-[#1E1E1E] placeholder-[#9B9391] outline-none transition-colors focus:border-[#C81E4C] focus:bg-white"
            />
            {loadError && (
              <p className="text-sm font-medium text-[#C81E4C]" role="alert">
                {loadError}
              </p>
            )}
            <button
              type="submit"
              disabled={!code.trim()}
              className="mt-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#C81E4C] px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#AE1840] active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-[#E5E0DD] disabled:text-[#9E9795]"
            >
              Open my gift <span aria-hidden="true">🎁</span>
            </button>
          </form>
        </motion.div>
      </div>
    );
  }

  const data = revealedData
    ? {
        theirName: revealedData.recipientName,
        yourName: revealedData.senderName,
        turningAge: revealedData.turningAge,
        cake: revealedData.cake,
        balloons: revealedData.balloons || [],
        photos: revealedData.photos || [],
        letter: revealedData.letter,
      }
    : null;

  return (
    <>
      {unlocked && data ? (
        <GiftReveal data={data} />
      ) : (
        <>
          <LockedGate
            theirName={info?.recipientName}
            hint={info?.hint}
            pinLength={pinLength}
            error={pinError}
            shake={shake}
            value={enteredPin}
            onChange={handleEnteredPinChange}
            onSubmit={handleUnlock}
            isLoading={isUnlocking}
          />
        </>
      )}

      <AnimatePresence>
        {celebrating && (
          <BirthdayTransition
            key="gift-unlock-transition"
            onNavigate={revealGift}
            onComplete={finishCelebration}
          />
        )}
      </AnimatePresence>
    </>
  );
}
