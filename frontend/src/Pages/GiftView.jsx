import { useCallback, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  getGift,
  getGiftByShareSlug,
  unlockGift,
  unlockGiftByShareSlug,
} from '../api/birthday';
import { useGiftInfo } from '../hooks/useGiftInfo';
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

function readOwnerToken(key) {
  if (!key) return '';
  try {
    return sessionStorage.getItem(`lf_owner_${key}`) || '';
  } catch {
    return '';
  }
}

function saveOwnerToken(gift) {
  if (!gift?.ownerToken) return;
  try {
    if (gift._id) sessionStorage.setItem(`lf_owner_${gift._id}`, gift.ownerToken);
    if (gift.slug) sessionStorage.setItem(`lf_owner_${gift.slug}`, gift.ownerToken);
  } catch {
    /* ignore storage errors */
  }
}

export default function GiftView() {
  const { slug, shareSlug } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  // /m/:shareSlug is the paid, public link. /gift/:slug is the creator preview / legacy link.
  const isShareLink = Boolean(shareSlug);
  const identifier = isShareLink ? shareSlug : slug;
  const infoFetcher = isShareLink ? getGiftByShareSlug : getGift;
  const unlockFetcher = isShareLink ? unlockGiftByShareSlug : unlockGift;

  const [code, setCode] = useState('');
  const { info, error: loadError, loaded, markSettled } = useGiftInfo(
    isShareLink ? 'share' : 'birthday',
    identifier,
    infoFetcher
  );

  const [enteredPin, setEnteredPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [shake, setShake] = useState(false);
  const [isUnlocking, setIsUnlocking] = useState(false);
  const [revealedData, setRevealedData] = useState(null);
  const [celebrating, setCelebrating] = useState(false);
  const [unlocked, setUnlocked] = useState(false);

  const pinLength = info?.pinLength ?? 4;

  const stateOwnerToken = location.state?.ownerToken || '';
  const ownerToken = readOwnerToken(identifier) || stateOwnerToken || readOwnerToken(revealedData?._id);
  const isOwnerPreview = !isShareLink && Boolean(location.state?.owner) && Boolean(ownerToken);

  const handleCodeSubmit = (event) => {
    event.preventDefault();
    const raw = code.trim();
    const cleaned = raw
      .replace(/^https?:\/\/[^/]+\//i, '')
      .replace(/[?#].*$/, '')
      .replace(/\/+$/, '');
    if (!cleaned) return;
    playClick();
    if (/^gift\//i.test(cleaned)) {
      navigate(`/gift/${encodeURIComponent(cleaned.replace(/^gift\//i, ''))}`);
      return;
    }
    const share = cleaned.replace(/^m\//i, '');
    navigate(`/m/${encodeURIComponent(share)}`);
  };

  const handleEnteredPinChange = (value) => {
    setPinError('');
    playTick();
    setEnteredPin(value.replace(/\D/g, '').slice(0, pinLength));
  };

  const handleUnlock = async (event) => {
    event.preventDefault();
    if (!identifier) return;
    setIsUnlocking(true);
    try {
      const gift = await unlockFetcher(identifier, enteredPin);
      markSettled();
      saveOwnerToken(gift);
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

  // No identifier -> ask for a link/code. For /m/:shareSlug with unknown/unpublished slug,
  // show a clean not-found screen directly (never the homepage or creation form).
  if (!identifier) {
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
              Open my gift <span aria-hidden="true">→</span>
            </button>
          </form>
        </motion.div>
      </div>
    );
  }

  if (loaded && loadError && !info) {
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
            <span className="text-4xl" aria-hidden="true">💌</span>
          </div>
          <h1 className="mt-6 font-serif text-3xl font-bold tracking-tight text-[#1E1E1E]">
            This gift isn’t available
          </h1>
          <p className="mt-2.5 text-sm text-[#6E6365]">
            The link may be invalid or the gift hasn’t been published yet. Please check the link you received.
          </p>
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
        <GiftReveal
          data={data}
          giftId={revealedData?._id || ''}
          ownerToken={ownerToken}
          isOwnerPreview={isOwnerPreview}
        />
      ) : (
        <LockedGate
          theirName={info?.recipientName}
          hint={info?.hint}
          pinLength={pinLength}
          error={pinError}
          shake={shake}
          value={enteredPin}
          onChange={handleEnteredPinChange}
          onSubmit={handleUnlock}
          isLoading={isUnlocking || (!loaded && !loadError)}
        />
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
