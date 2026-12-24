import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { assetUrl, createGift, unlockGift, uploadPhotos } from '../api/birthday';
import BirthdayTransition from '../components/BirthdayTransition';
import { useNavigationGuard } from '../components/navigationGuardContext';
import { playChime, playClick, playPop, playTick } from '../utils/sfx';
import { warmBackend } from '../utils/apiWarmup';

const STEPS = [
  { num: '01', label: 'The star' },
  { num: '02', label: 'The cake' },
  { num: '03', label: 'Balloons' },
  { num: '04', label: 'Photos' },
  { num: '05', label: 'The letter' },
  { num: '06', label: 'Lock it' },
];

const STEP_META = {
  1: {
    heading: "Who's the birthday star?",
    sub: "You're about to make someone's day unforgettable",
  },
  2: {
    heading: 'Pick their cake',
    sub: 'Choose a sweet style for the celebration',
  },
  3: {
    heading: 'Add the balloons',
    sub: 'A little extra pop for their big day',
  },
  4: {
    heading: 'Add photos',
    sub: 'A few memories to make it personal',
  },
  5: {
    heading: 'Write the letter',
    sub: 'Say what you really feel',
  },
  6: {
    heading: 'Lock the gift',
    sub: 'Set a secret pass so only they can open it',
  },
};

const CAKES = [
  { id: 'chocolate', name: 'Chocolate Bliss', emoji: '🎂', note: 'Rich, classic & loved by all' },
  { id: 'strawberry', name: 'Strawberry Dream', emoji: '🍰', note: 'Sweet, pink & full of joy' },
  { id: 'vanilla', name: 'Vanilla Sprinkle', emoji: '🧁', note: 'Light, fun & celebratory' },
];

const CAKE_PALETTES = {
  chocolate: {
    base: '#8A5A34',
    baseDark: '#6B4225',
    frosting: '#F1E2D3',
    accent: '#D9A05B',
    sprinkle: '#F4C36A',
  },
  strawberry: {
    base: '#F3A9BA',
    baseDark: '#E3879D',
    frosting: '#FFF1F4',
    accent: '#C81E4C',
    sprinkle: '#E36F8C',
  },
  vanilla: {
    base: '#F3D98C',
    baseDark: '#E7C468',
    frosting: '#FFF9EC',
    accent: '#E0A82E',
    sprinkle: '#F2C14E',
  },
};

function RevealWords({ text, className = '', startDelay = 0, step = 0.09 }) {
  return (
    <span className={className} aria-label={text}>
      {text.split(' ').map((word, i) => (
        <motion.span
          key={i}
          className="inline-block will-change-transform"
          initial={{ opacity: 0, y: 30, filter: 'blur(8px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          transition={{ delay: startDelay + i * step, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        >
          {word}
          {'\u00A0'}
        </motion.span>
      ))}
    </span>
  );
}

function CakeArt({ variant = 'vanilla', className = '', blown = false, candles = true, cream = false }) {
  const palette = CAKE_PALETTES[variant] || CAKE_PALETTES.vanilla;
  const candleXs = [96, 120, 144];
  const candleColors = [palette.accent, '#FFFDFB', palette.accent];

  return (
    <svg viewBox="0 0 240 240" className={className} role="img" aria-label="Birthday cake">
      <ellipse cx="120" cy="214" rx="98" ry="13" fill="#E3D6D1" />
      <ellipse cx="120" cy="209" rx="82" ry="10" fill="#F4ECE8" />

      <rect x="42" y="150" width="156" height="54" rx="16" fill={palette.baseDark} />
      <rect x="42" y="150" width="156" height="20" rx="10" fill={palette.frosting} />
      {[56, 78, 100, 122, 144, 166, 184].map((x) => (
        <circle key={`bottom-${x}`} cx={x} cy="168" r="9" fill={palette.frosting} />
      ))}

      <rect x="56" y="108" width="128" height="48" rx="14" fill={palette.base} />
      <rect x="56" y="108" width="128" height="18" rx="9" fill={palette.frosting} />
      {[68, 88, 108, 128, 148, 168].map((x) => (
        <circle key={`middle-${x}`} cx={x} cy="124" r="8" fill={palette.frosting} />
      ))}

      <rect x="72" y="72" width="96" height="42" rx="12" fill={palette.baseDark} />
      <rect x="72" y="72" width="96" height="16" rx="8" fill={palette.frosting} />
      {[82, 100, 118, 136, 154].map((x) => (
        <circle key={`top-${x}`} cx={x} cy="86" r="7" fill={palette.frosting} />
      ))}

      {[
        [70, 182], [96, 192], [150, 184], [176, 190],
        [84, 136], [120, 140], [158, 134],
        [96, 100], [132, 102],
      ].map(([x, y], i) => (
        <rect
          key={`sprinkle-${i}`}
          x={x}
          y={y}
          width="7"
          height="3"
          rx="1.5"
          fill={palette.sprinkle}
          transform={`rotate(${i % 2 ? 20 : -18} ${x} ${y})`}
        />
      ))}

      <motion.g
        initial={false}
        animate={{ opacity: cream ? 1 : 0, y: cream ? 0 : -14 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
      >
        <path
          d="M72 76 Q96 66 120 76 Q144 66 168 76 L168 92 Q160 102 152 92 Q144 102 136 92 Q128 102 120 92 Q112 102 104 92 Q96 102 88 92 Q80 102 72 92 Z"
          fill="#FFFDFB"
        />
        <path
          d="M92 96 q -5 12 0 22 q 5 -9 0 -22 Z M140 94 q 5 12 0 24 q -5 -9 0 -24 Z"
          fill="#FFFDFB"
        />
      </motion.g>

      <motion.g
        initial={false}
        animate={{ opacity: candles ? 1 : 0, y: candles ? 0 : 10 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
      >
        {candleXs.map((cx, i) => (
          <g key={`candle-${cx}`}>
          <rect
            x={cx - 4}
            y="46"
            width="8"
            height="30"
            rx="3"
            fill={candleColors[i]}
            stroke="#E7D7CF"
            strokeWidth="0.5"
          />
          <line
            x1={cx}
            y1="46"
            x2={cx}
            y2="41"
            stroke="#7A5C46"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          {!blown ? (
            <>
              <motion.ellipse
                cx={cx}
                cy="35"
                rx="7"
                ry="11"
                fill="#FFD37A"
                animate={{ opacity: [0.28, 0.5, 0.32] }}
                transition={{ duration: 1.1 + i * 0.2, repeat: Infinity, ease: 'easeInOut' }}
              />
              <motion.ellipse
                cx={cx}
                cy="34"
                rx="3.6"
                ry="6.5"
                fill="#FFB347"
                animate={{ ry: [6, 7.6, 5.4, 7, 6], opacity: [1, 0.85, 1, 0.9, 1] }}
                transition={{ duration: 0.9 + i * 0.12, repeat: Infinity, ease: 'easeInOut' }}
              />
              <ellipse cx={cx} cy="35" rx="1.6" ry="3" fill="#FFF3C4" />
            </>
          ) : (
            <motion.circle
              cx={cx}
              cy="36"
              r="3.5"
              fill="#D6CCC7"
              initial={{ opacity: 0.85, cy: 36 }}
              animate={{ opacity: 0, cy: 20 }}
              transition={{ duration: 1.2, delay: i * 0.08, ease: 'easeOut' }}
            />
          )}
        </g>
        ))}
      </motion.g>
    </svg>
  );
}

const SUGGESTIONS = [
  'You make every day brighter',
  'Stay awesome, always',
  'More laughs, more memories',
  'Cheers to your best year',
  'Forever grateful for you',
  'Keep shining, birthday star',
];

const LETTER_SUGGESTIONS = [
  `Happy Birthday! 🎉 Today is all about you and the joy you bring into everyone's life. May this year be filled with laughter, love, and countless beautiful moments. Thank you for being the amazing person you are — I'm so lucky to have you. Here's to making more memories together!`,
  `Wishing you the happiest of birthdays! 🎂 You deserve every bit of happiness, success, and love in the world. Thank you for all the smiles, the endless support, and the moments we'll treasure forever. May your year ahead be as wonderful as you are. Cheers to you!`,
];

function BalloonIcon({ className }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <ellipse cx="12" cy="9" rx="6" ry="7" />
      <path d="M12 16v2" />
      <path d="M10.5 18h3l-1.5 2z" fill="currentColor" stroke="none" />
      <path d="M12 20c0 1.2-.8 1.8-.8 2.8" />
    </svg>
  );
}

function LockIcon({ className }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="4" y="10" width="16" height="11" rx="2.5" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
      <circle cx="12" cy="15.5" r="1.4" fill="currentColor" stroke="none" />
    </svg>
  );
}

function Confetti() {
  const [pieces] = useState(() =>
    Array.from({ length: 42 }).map((_, i) => ({
      id: i,
      left: Math.random() * 100,
      delay: Math.random() * 3,
      duration: 4 + Math.random() * 3,
      size: 6 + Math.random() * 8,
      color: ['#C81E4C', '#D98A4E', '#D97A8A', '#F3C9D4', '#8E4B6B', '#FFD166'][i % 6],
      round: Math.random() > 0.5,
      rotate: Math.random() * 360,
    }))
  );

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      {pieces.map((p) => (
        <motion.span
          key={p.id}
          className="absolute top-0"
          style={{
            left: `${p.left}%`,
            width: p.size,
            height: p.size,
            backgroundColor: p.color,
            borderRadius: p.round ? '9999px' : '2px',
          }}
          initial={{ y: '-10vh', rotate: p.rotate, opacity: 0 }}
          animate={{ y: '110vh', rotate: p.rotate + 720, opacity: [0, 1, 1, 0] }}
          transition={{ duration: p.duration, delay: p.delay, repeat: Infinity, ease: 'linear' }}
        />
      ))}
    </div>
  );
}

function LockedGate({ theirName, hint, pinLength, error, shake, value, onChange, onSubmit, isLoading }) {
  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-gradient-to-b from-[#F5DCE3] via-[#F7E6EA] to-[#FAF7F5] px-6 py-16">
      <div className="pointer-events-none absolute -left-24 top-10 h-64 w-64 rounded-full bg-[#F3C9D4]/60 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 bottom-10 h-72 w-72 rounded-full bg-[#F7D9B8]/50 blur-3xl" />

      <div
        className={`relative w-full max-w-md rounded-3xl border border-white/70 bg-white/80 p-8 text-center shadow-xl backdrop-blur-sm sm:p-10 ${
          shake ? 'animate-shake' : 'animate-fade-up'
        }`}
      >
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#FBE8ED] text-[#C81E4C]">
          <LockIcon className="animate-heartbeat h-9 w-9" />
        </div>

        <h1 className="mt-6 font-serif text-3xl font-bold tracking-tight text-[#1E1E1E]">
          A gift is locked for you
        </h1>
        <p className="mt-2.5 text-sm text-[#6E6365]">
          Hi <span className="font-semibold text-[#A61731]">{theirName || 'star'}</span> — enter
          the secret pass to unwrap your surprise.
        </p>

        <form onSubmit={onSubmit} className="mt-7">
          <input
            inputMode="numeric"
            autoFocus
            value={value}
            onChange={(e) => onChange(e.target.value)}
            maxLength={pinLength}
            placeholder="Enter your pass"
            aria-label="Secret pass"
            className="w-full rounded-xl border border-[#E5DFDB] bg-[#F5F1EE] px-4 py-3.5 text-center text-xl font-semibold tracking-[0.5em] text-[#1E1E1E] placeholder-[#9B9391] outline-none transition-colors focus:border-[#C81E4C] focus:bg-white"
          />

          {hint && (
            <p className="mt-3 text-xs text-[#8E8583]">
              Hint: <span className="font-medium text-[#6E6365]">{hint}</span>
            </p>
          )}
          {error && (
            <p className="mt-3 text-sm font-medium text-[#C81E4C]" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={isLoading || value.length !== pinLength}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#C81E4C] px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#AE1840] active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-[#E5E0DD] disabled:text-[#9E9795]"
          >
            {isLoading ? 'Unlocking…' : 'Unlock the gift'}
            {!isLoading && <span aria-hidden="true">🔓</span>}
          </button>
        </form>
      </div>
    </div>
  );
}

const DECOR = [
  { emoji: '🎈', left: '5%', top: '14%', size: 40, dur: 7, delay: 0, rot: 10 },
  { emoji: '🎈', left: '90%', top: '22%', size: 32, dur: 6, delay: 1.2, rot: -12 },
  { emoji: '✨', left: '12%', top: '72%', size: 26, dur: 5, delay: 0.6, rot: 14 },
  { emoji: '🎉', left: '86%', top: '68%', size: 34, dur: 8, delay: 0.3, rot: -8 },
  { emoji: '💗', left: '20%', top: '38%', size: 24, dur: 6.5, delay: 1.6, rot: 8 },
  { emoji: '✨', left: '78%', top: '42%', size: 22, dur: 7.5, delay: 0.9, rot: -10 },
];

const sceneAnimations = {
  intro: {
    enter: { opacity: 0, y: 60, scale: 0.92 },
    center: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: {
        duration: 0.6,
        ease: [0.22, 1, 0.36, 1],
        when: 'beforeChildren',
        staggerChildren: 0.11,
        delayChildren: 0.05,
      },
    },
    exit: { opacity: 0, y: -50, scale: 0.95, transition: { duration: 0.3 } },
  },
  cake: {
    enter: { opacity: 0 },
    center: {
      opacity: 1,
      transition: {
        duration: 0.4,
        when: 'beforeChildren',
        staggerChildren: 0.1,
        delayChildren: 0.05,
      },
    },
    exit: { opacity: 0, y: -30, transition: { duration: 0.3 } },
  },
  balloons: {
    enter: { opacity: 0, y: 50 },
    center: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.5,
        ease: [0.22, 1, 0.36, 1],
        when: 'beforeChildren',
        staggerChildren: 0.1,
      },
    },
    exit: { opacity: 0, y: -40, transition: { duration: 0.3 } },
  },
  photos: {
    enter: { opacity: 0, x: 120, rotate: 8 },
    center: {
      opacity: 1,
      x: 0,
      rotate: 0,
      transition: {
        type: 'spring',
        stiffness: 90,
        damping: 15,
        when: 'beforeChildren',
        staggerChildren: 0.09,
        delayChildren: 0.05,
      },
    },
    exit: { opacity: 0, x: -120, rotate: -8, transition: { duration: 0.3 } },
  },
  letter: {
    enter: { opacity: 0, y: 60, rotateX: -30, transformPerspective: 1000 },
    center: {
      opacity: 1,
      y: 0,
      rotateX: 0,
      transformPerspective: 1000,
      transition: {
        duration: 0.6,
        ease: [0.22, 1, 0.36, 1],
        when: 'beforeChildren',
        staggerChildren: 0.12,
      },
    },
    exit: {
      opacity: 0,
      y: -40,
      rotateX: 20,
      transformPerspective: 1000,
      transition: { duration: 0.32 },
    },
  },
  video: {
    enter: { opacity: 0, scale: 0.94, y: 30 },
    center: {
      opacity: 1,
      scale: 1,
      y: 0,
      transition: {
        duration: 0.5,
        ease: [0.22, 1, 0.36, 1],
        when: 'beforeChildren',
        staggerChildren: 0.12,
      },
    },
    exit: { opacity: 0, scale: 1.04, transition: { duration: 0.3 } },
  },
  finale: {
    enter: { opacity: 0, scale: 0.8, y: 30 },
    center: {
      opacity: 1,
      scale: 1,
      y: 0,
      transition: {
        type: 'spring',
        stiffness: 140,
        damping: 12,
        when: 'beforeChildren',
        staggerChildren: 0.12,
        delayChildren: 0.05,
      },
    },
    exit: { opacity: 0, scale: 1.1, transition: { duration: 0.3 } },
  },
};

const childVariants = {
  enter: { opacity: 0, y: 22 },
  center: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
  },
  exit: { opacity: 0, y: -14, transition: { duration: 0.2 } },
};

const NOTE_STYLES = [
  { bg: '#FFF7FA', border: '#F3CBD6', accent: '#C81E4C', ink: '#5A3040' },
  { bg: '#FFF9F1', border: '#EFD9BD', accent: '#C98A2E', ink: '#5B4326' },
  { bg: '#F6F9FF', border: '#D7E1F0', accent: '#5A78B0', ink: '#2F3E56' },
  { bg: '#F5FBF6', border: '#CFE6D2', accent: '#4F8F5B', ink: '#2F4A35' },
];

function BalloonScene({ messages }) {
  const [popped, setPopped] = useState(() => messages.map(() => false));
  const [bursts, setBursts] = useState([]);

  const pop = (index) => {
    if (popped[index]) return;
    playPop();
    setPopped((prev) => prev.map((p, i) => (i === index ? true : p)));
    const pieces = Array.from({ length: 18 }).map((_, i) => {
      const angle = (i / 18) * Math.PI * 2;
      const spread = 55 + (i % 5) * 14;
      return {
        id: `${index}-${i}-${Math.random().toString(36).slice(2)}`,
        x: Math.cos(angle) * spread,
        y: Math.sin(angle) * spread * 0.45 + 90 + (i % 4) * 26,
        rot: (i * 37) % 360,
        color: ['#FF6FA5', '#FFD166', '#FFB3C7', '#C81E4C', '#F7A8C4', '#FFE7A1', '#F06C8A', '#E36F8C'][i % 8],
        size: 7 + (i % 4) * 3,
        shape: i % 4,
        delay: (i % 6) * 0.015,
      };
    });
    setBursts((prev) => [...prev, { index, pieces }]);
    window.setTimeout(() => setBursts((prev) => prev.filter((b) => b.index !== index)), 1600);
  };

  const revealed = messages.map((msg, i) => ({ msg, i })).filter(({ i }) => popped[i]);
  const balloonEmoji = String.fromCodePoint(0x1F388);

  return (
    <>
      <motion.p
        variants={childVariants}
        className="text-xs font-semibold uppercase tracking-[0.35em] text-[#A61731]"
      >
        Balloon wishes
      </motion.p>
      <motion.h2
        variants={childVariants}
        className="mt-3 font-serif text-3xl font-bold text-[#1E1E1E] sm:text-4xl"
      >
        Tap a balloon to pop it
      </motion.h2>

      <div className="mx-auto mt-4 flex min-h-[150px] max-w-2xl flex-wrap items-end justify-center gap-x-5 gap-y-2 sm:gap-x-7">
        {messages.map((msg, i) => {
          const isPopped = popped[i];
          const burst = bursts.find((b) => b.index === i);
          return (
            <motion.button
              key={i}
              type="button"
              variants={childVariants}
              onClick={() => pop(i)}
              disabled={isPopped}
              aria-label={`Pop balloon ${i + 1}`}
              className="relative flex flex-col items-center disabled:cursor-default"
            >
              <span className="relative flex h-28 w-24 items-center justify-center sm:h-32 sm:w-28">
                {isPopped && (
                  <motion.span
                    className="absolute inset-0 rounded-full border-2 border-[#C81E4C]"
                    initial={{ scale: 0.4, opacity: 0.9 }}
                    animate={{ scale: 2.2, opacity: 0 }}
                    transition={{ duration: 0.55, ease: 'easeOut' }}
                  />
                )}
                <motion.span
                  className="text-6xl sm:text-7xl"
                  style={{ lineHeight: 1 }}
                  animate={
                    isPopped
                      ? { scale: [1, 1.45, 0], opacity: [1, 1, 0], rotate: [0, -10, 12] }
                      : { y: [0, -10, 0] }
                  }
                  transition={
                    isPopped
                      ? { duration: 0.42, ease: 'easeOut' }
                      : {
                          duration: 2.4 + (i % 3) * 0.4,
                          repeat: Infinity,
                          ease: 'easeInOut',
                          delay: i * 0.15,
                        }
                  }
                >
                  {balloonEmoji}
                </motion.span>
                {burst && (
                  <span className="pointer-events-none absolute left-1/2 top-10 z-[5]">
                    {burst.pieces.map((p) => (
                      <motion.span
                        key={p.id}
                        className="absolute block"
                        style={{
                          width: p.size,
                          height: p.shape === 2 ? p.size * 0.45 : p.size,
                          marginLeft: -p.size / 2,
                          marginTop: -p.size / 2,
                          backgroundColor: p.color,
                          borderRadius: p.shape === 0 ? '999px' : p.shape === 1 ? '2px' : '999px',
                          boxShadow: '0 2px 4px rgba(0,0,0,0.08)',
                        }}
                        initial={{ x: 0, y: 0, opacity: 1, scale: 0.7, rotate: 0 }}
                        animate={{ x: p.x, y: p.y, opacity: [1, 1, 0], scale: 1, rotate: p.rot }}
                        transition={{ duration: 1.25, delay: p.delay, ease: 'easeOut' }}
                      />
                    ))}
                  </span>
                )}
              </span>
              <span className="mt-1 h-6 w-px bg-[#C9B3B8]" />
            </motion.button>
          );
        })}
      </div>

      <div className="mx-auto mt-1 w-full max-w-2xl">
        {revealed.length === 0 ? (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-sm text-[#8E8583]"
          >
            Tap any balloon
          </motion.p>
        ) : (
          <motion.div
            layout
            className="flex max-h-[200px] flex-wrap justify-center gap-2 overflow-y-auto px-1 py-1"
          >
            {revealed.map(({ msg, i }) => {
              const note = NOTE_STYLES[i % NOTE_STYLES.length];
              return (
                <motion.div
                  key={i}
                  layout
                  initial={{ opacity: 0, scale: 0.82, y: 16, rotate: 0 }}
                  animate={{ opacity: 1, scale: 1, y: 0, rotate: i % 2 ? 1.6 : -1.6 }}
                  transition={{ type: 'spring', stiffness: 240, damping: 20 }}
                  style={{ backgroundColor: note.bg, borderColor: note.border, color: note.ink }}
                  className="relative max-w-full rounded-xl border px-4 pb-2.5 pt-3 text-left shadow-[0_8px_20px_-10px_rgba(74,40,55,0.5)]"
                >
                  <span
                    className="absolute -left-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full text-[10px] text-white shadow-sm"
                    style={{ backgroundColor: note.accent }}
                    aria-hidden="true"
                  >
                    {'\u2665'}
                  </span>
                  <p className="font-serif text-xs italic leading-snug sm:text-sm">
                    <span style={{ color: note.accent }}>{'\u201C'}</span>
                    {msg}
                    <span style={{ color: note.accent }}>{'\u201D'}</span>
                  </p>
                </motion.div>
              );
            })}
          </motion.div>
        )}
      </div>
    </>
  );
}

const SIDE_ART_HEARTS = Array.from({ length: 6 }).map((_, i) => ({
  left: 12 + ((i * 27) % 72),
  size: 12 + ((i * 5) % 10),
  drift: (i % 2 ? 1 : -1) * (8 + (i % 3) * 6),
  dur: 3.2 + (i % 4) * 0.45,
  delay: i * 0.5,
}));

function letterChunks(text) {
  const clean = (text || '').trim();
  if (!clean) return [];
  const lines = clean
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.length > 1) return lines;
  const sentences = clean.match(/[^.!?]+[.!?]+/g);
  if (sentences && sentences.length > 1) return sentences.map((s) => s.trim());
  return [clean];
}

function LetterSideArt() {
  return (
    <div className="relative hidden h-56 w-44 shrink-0 lg:block" aria-hidden="true">
      {SIDE_ART_HEARTS.map((h, i) => (
        <motion.span
          key={i}
          className="absolute bottom-2 text-[#E36F8C]"
          style={{ left: `${h.left}%`, fontSize: h.size }}
          animate={{ y: [0, -140], x: [0, h.drift, 0], opacity: [0, 0.95, 0] }}
          transition={{ duration: h.dur, delay: h.delay, repeat: Infinity, ease: 'easeOut' }}
        >
          ♥
        </motion.span>
      ))}

      <motion.div
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 drop-shadow-[0_18px_26px_rgba(200,30,76,0.28)]"
        animate={{ y: [0, -10, 0], rotate: [-3, 3, -3] }}
        transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
      >
        <motion.svg
          viewBox="0 0 120 90"
          className="h-24 w-32"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: 'spring', stiffness: 180, damping: 16, delay: 0.3 }}
        >
          <rect
            x="6"
            y="10"
            width="108"
            height="70"
            rx="8"
            fill="#FFF7FA"
            stroke="#E7B8C5"
            strokeWidth="2"
          />
          <path
            d="M8 18 L60 56 L112 18"
            fill="none"
            stroke="#E36F8C"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path d="M8 78 L46 48 M112 78 L74 48" stroke="#F3CBD6" strokeWidth="2" />
          <motion.text
            x="60"
            y="54"
            textAnchor="middle"
            fontSize="16"
            fill="#C81E4C"
            animate={{ scale: [1, 1.25, 1] }}
            transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
            style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
          >
            ♥
          </motion.text>
        </motion.svg>
      </motion.div>

      <motion.span
        className="absolute right-1 top-6 text-xl"
        animate={{ opacity: [0.2, 1, 0.2], scale: [0.8, 1.1, 0.8], rotate: [0, 20, 0] }}
        transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
      >
        ✨
      </motion.span>
      <motion.span
        className="absolute bottom-8 left-0 text-lg"
        animate={{ opacity: [0.2, 1, 0.2], scale: [0.8, 1.1, 0.8], rotate: [0, -20, 0] }}
        transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut', delay: 0.6 }}
      >
        ✨
      </motion.span>
    </div>
  );
}

function LetterScene({ letter, yourName }) {
  const chunks = letterChunks(letter);

  return (
    <>
      <motion.p
        variants={childVariants}
        className="text-xs font-semibold uppercase tracking-[0.35em] text-[#A61731]"
      >
        The letter
      </motion.p>

      <div className="mx-auto mt-6 flex w-full flex-col items-center justify-center gap-6 lg:flex-row lg:items-center lg:gap-8">
        <motion.div
          initial={{
            opacity: 0,
            rotateX: -20,
            y: 40,
            scale: 0.96,
            transformPerspective: 1200,
          }}
          animate={{ opacity: 1, rotateX: 0, y: 0, scale: 1 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1], delay: 0.1 }}
          className="relative w-full max-w-xl overflow-hidden rounded-3xl border border-[#E9D6C6] bg-[linear-gradient(175deg,#FFFDF8_0%,#FBF2E4_60%,#F7E9D6_100%)] p-6 text-left shadow-[0_26px_60px_-24px_rgba(120,80,50,0.55)] sm:p-8 lg:max-w-md"
        >
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.06]"
            style={{
              backgroundImage:
                'repeating-linear-gradient(180deg, transparent 0, transparent 27px, #7A5336 28px)',
            }}
          />

          <motion.div
            className="pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/70 to-transparent"
            initial={{ x: '-150%' }}
            animate={{ x: '450%' }}
            transition={{ duration: 1.6, delay: 0.45, ease: 'easeInOut' }}
            style={{ mixBlendMode: 'overlay' }}
          />

          <span className="pointer-events-none absolute left-3 top-2 text-lg text-[#C81E4C]/30">
            ❦
          </span>
          <span className="pointer-events-none absolute bottom-2 right-3 text-lg text-[#C81E4C]/30">
            ❦
          </span>

          <motion.div
            className="absolute -right-3 -top-3 flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-[#D62651] to-[#9C1236] text-white shadow-lg"
            initial={{ scale: 0, rotate: -40 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 220, damping: 12, delay: 0.7 }}
          >
            <span className="text-lg" aria-hidden="true">
              ♥
            </span>
          </motion.div>

          <div className="relative space-y-2 font-serif text-base leading-relaxed text-[#4A3A2E] sm:text-lg">
            {chunks.map((chunk, i) => (
              <motion.p
                key={i}
                className="whitespace-pre-wrap"
                initial={{ opacity: 0, y: 12, filter: 'blur(4px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                transition={{ delay: 0.5 + i * 0.22, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              >
                {chunk}
              </motion.p>
            ))}
          </div>

          {yourName && (
            <motion.p
              className="relative mt-6 text-right font-serif text-xl italic text-[#A61731]"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.7 + chunks.length * 0.22, duration: 0.6 }}
            >
              — {yourName}
            </motion.p>
          )}
        </motion.div>

        <LetterSideArt />
      </div>
    </>
  );
}

function HeartArrowScene({ onNext }) {
  const areaRef = useRef(null);
  const [pull, setPull] = useState(0); // 0..1
  const [phase, setPhase] = useState('ready'); // ready | aiming | flying | hit
  const pullRef = useRef(0);
  const phaseRef = useRef('ready');

  useEffect(() => { pullRef.current = pull; }, [pull]);
  useEffect(() => { phaseRef.current = phase; }, [phase]);

  const launch = useCallback((power) => {
    if (phaseRef.current !== 'aiming' && phaseRef.current !== 'ready') return;
    const p = Math.max(0.25, Math.min(1, power ?? pullRef.current));
    pullRef.current = p;
    setPull(p);
    setPhase('flying');
    window.setTimeout(() => {
      setPhase('hit');
      window.setTimeout(() => {
        onNext?.();
      }, 1200);
    }, 650);
  }, [onNext]);

  const onPointerDown = (e) => {
    if (phaseRef.current === 'flying' || phaseRef.current === 'hit') return;
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setPhase('aiming');
  };

  const onPointerMove = (e) => {
    if (phaseRef.current !== 'aiming') return;
    const rect = areaRef.current?.getBoundingClientRect();
    if (!rect) return;
    const anchorX = rect.left + rect.width * 0.24;
    const dx = anchorX - e.clientX;
    const max = rect.width * 0.16;
    const next = Math.max(0, Math.min(1, dx / max));
    setPull(next);
  };

  const onPointerUp = () => {
    if (phaseRef.current !== 'aiming') return;
    if (pullRef.current < 0.18) {
      setPull(0);
      setPhase('ready');
      return;
    }
    launch(pullRef.current);
  };

  const bowLeft = 8;
  const arrowRest = 16;
  const arrowTravel = 58;
  const arrowLeft = arrowRest + (phase === 'flying' || phase === 'hit' ? arrowTravel : -pull * 8);

  return (
    <div className="mx-auto w-full max-w-3xl px-1">
      <motion.p
        variants={childVariants}
        className="text-xs font-semibold uppercase tracking-[0.35em] text-[#A61731]"
      >
        A little love first
      </motion.p>
      <motion.h2
        variants={childVariants}
        className="mt-4 font-serif text-3xl font-bold text-[#1E1E1E] sm:text-4xl"
      >
        Pull the arrow, hit the heart
      </motion.h2>
      <motion.p variants={childVariants} className="mx-auto mt-3 max-w-sm text-sm text-[#6E6365]">
        Hold the bow, pull back, and release.
      </motion.p>

      <motion.div
        variants={childVariants}
        ref={areaRef}
        className="relative mx-auto mt-8 h-56 w-full max-w-3xl select-none overflow-visible sm:h-64"
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
        style={{ touchAction: 'none' }}
      >
        {[
          { l: 12, t: 14, d: 0 },
          { l: 86, t: 18, d: 0.4 },
          { l: 50, t: 82, d: 0.8 },
          { l: 28, t: 74, d: 1.1 },
        ].map((sp, i) => (
          <motion.span
            key={i}
            className="pointer-events-none absolute text-[#E8A9B8]"
            style={{ left: `${sp.l}%`, top: `${sp.t}%` }}
            animate={{ opacity: [0.2, 0.9, 0.2], scale: [0.8, 1.2, 0.8] }}
            transition={{ duration: 2.2, delay: sp.d, repeat: Infinity, ease: 'easeInOut' }}
          >
            ✦
          </motion.span>
        ))}

        <div className="pointer-events-none absolute bottom-8 left-10 right-10 h-px bg-[#ECD6DC]/70" />

        {/* Bow (hold target) */}
        <div
          className="absolute top-1/2 -translate-y-1/2 cursor-grab active:cursor-grabbing"
          style={{ left: `${bowLeft}%` }}
          onPointerDown={onPointerDown}
        >
          <motion.div
            animate={phase === 'aiming' ? { scale: 1.02 } : { scale: 1 }}
            transition={{ type: 'spring', stiffness: 260, damping: 20 }}
          >
            <svg width="72" height="140" viewBox="0 0 90 170" aria-hidden="true" className="drop-shadow-[0_6px_10px_rgba(120,70,30,0.18)]">
              <path d="M70 10 C15 45, 15 125, 70 160" fill="none" stroke="#C48A5A" strokeWidth="5" strokeLinecap="round" />
              <path d="M70 10 C28 50, 28 120, 70 160" fill="none" stroke="#E2B98E" strokeWidth="2" strokeLinecap="round" />
              <line x1="68" y1="12" x2={68 - pull * 26} y2="85" stroke="#D8CFCB" strokeWidth="1.8" />
              <line x1={68 - pull * 26} y1="85" x2="68" y2="158" stroke="#D8CFCB" strokeWidth="1.8" />
              <rect x="60" y="74" width="14" height="22" rx="4" fill="#A8643A" />
            </svg>
          </motion.div>
          {(phase === 'ready' || phase === 'aiming') && (
            <motion.div
              className="pointer-events-none absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-white/80 px-2.5 py-1 text-[10px] font-semibold text-[#A61731] shadow-sm"
              animate={{ y: [0, -2, 0], opacity: [0.85, 1, 0.85] }}
              transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
            >
              {phase === 'aiming' ? 'Release!' : 'Hold & pull'}
            </motion.div>
          )}
        </div>

        {/* Arrow */}
        <motion.div
          className="pointer-events-none absolute top-1/2 z-10 -translate-y-1/2"
          style={{ left: `${arrowLeft}%` }}
          animate={
            phase === 'hit'
              ? { x: [0, 4, 0], y: [0, -2, 0] }
              : phase === 'flying'
                ? { y: [0, -5, 0] }
                : { y: 0 }
          }
          transition={
            phase === 'flying'
              ? { duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }
              : phase === 'hit'
                ? { duration: 0.25 }
                : { duration: 0.2 }
          }
        >
          <div className="relative flex items-center">
            <div className="h-[3px] w-20 rounded-full bg-gradient-to-r from-[#D9C2A8] via-[#EEDFCC] to-[#D2A86A] shadow-sm sm:w-28" />
            <div className="ml-[-2px] h-0 w-0 border-y-[6px] border-l-[12px] border-y-transparent border-l-[#B86B7A]" />
            <div className="absolute -left-1 -top-[6px] h-0 w-0 border-y-[5px] border-r-[10px] border-y-transparent border-r-[#E9AFC0]" />
            <div className="absolute -left-1 top-[4px] h-0 w-0 border-y-[5px] border-r-[10px] border-y-transparent border-r-[#E9AFC0]" />
          </div>
        </motion.div>

        {/* Heart target */}
        <div className="absolute right-[8%] top-1/2 -translate-y-1/2">
          <motion.div
            animate={
              phase === 'hit'
                ? { scale: [1, 1.22, 0.96, 1.08, 1], rotate: [0, -6, 6, 0] }
                : { scale: [1, 1.05, 1] }
            }
            transition={
              phase === 'hit'
                ? { duration: 0.7, ease: 'easeOut' }
                : { duration: 1.8, repeat: Infinity, ease: 'easeInOut' }
            }
            className="relative"
          >
            <svg width="92" height="84" viewBox="0 0 120 110" aria-hidden="true" className="drop-shadow-[0_10px_18px_rgba(200,30,76,0.28)] sm:h-[96px] sm:w-[104px]">
              <defs>
                <linearGradient id="heartGradArrow" x1="0" x2="1" y1="0" y2="1">
                  <stop offset="0%" stopColor="#F06C8F" />
                  <stop offset="100%" stopColor="#C81E4C" />
                </linearGradient>
              </defs>
              <path d="M60 100 C20 72, 6 52, 6 34 C6 18, 18 6, 34 6 C46 6, 56 12, 60 24 C64 12, 74 6, 86 6 C102 6, 114 18, 114 34 C114 52, 100 72, 60 100 Z" fill="url(#heartGradArrow)" />
              <path d="M30 28 C36 18, 50 16, 56 26" fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth="4" strokeLinecap="round" />
            </svg>

            <AnimatePresence>
              {phase === 'hit' && (
                <>
                  {Array.from({ length: 10 }).map((_, i) => {
                    const angle = (i / 10) * Math.PI * 2;
                    const dist = 30 + (i % 3) * 8;
                    return (
                      <motion.span
                        key={i}
                        className="absolute left-1/2 top-1/2 text-sm"
                        initial={{ x: 0, y: 0, opacity: 0, scale: 0.4 }}
                        animate={{ x: Math.cos(angle) * dist, y: Math.sin(angle) * dist, opacity: [0, 1, 0], scale: [0.4, 1.1, 0.6] }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.9, ease: 'easeOut' }}
                      >
                        {i % 3 === 0 ? '❤' : i % 3 === 1 ? '✦' : '💕'}
                      </motion.span>
                    );
                  })}
                </>
              )}
            </AnimatePresence>
          </motion.div>
        </div>

        <div className="absolute bottom-0 left-0 right-0 flex justify-center">
          {phase === 'flying' && <p className="text-sm font-medium text-[#A61731]">Here it goes…</p>}
          {phase === 'hit' && (
            <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="text-sm font-semibold text-[#A61731]">
              Bullseye! Opening your surprise…
            </motion.p>
          )}
        </div>
      </motion.div>
    </div>
  );
}

function GiftIntroScene({ onNext, theirName }) {
  const videoRef = useRef(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return undefined;

    video.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    return () => video.pause();
  }, []);

  return (
    <div className="relative mx-auto flex w-full max-w-lg flex-col items-center px-1 pt-6 sm:pt-10">
      <div
        className="pointer-events-none absolute -inset-6 rounded-[3rem] bg-[#F3C9D4]/50 blur-3xl"
        aria-hidden="true"
      />

      <motion.p
        variants={childVariants}
        className="relative text-center text-xs font-semibold uppercase tracking-[0.35em] text-[#A61731]"
      >
        A birthday wish, just for you
      </motion.p>

      <motion.div
        variants={childVariants}
        className="relative mx-auto mt-5 w-fit max-w-full overflow-hidden rounded-3xl border-4 border-white/80 bg-[#1E1E1E] shadow-[0_30px_70px_-25px_rgba(120,80,50,0.6)]"
      >
        <video
          ref={videoRef}
          className="block h-[62vh] max-h-[760px] w-auto max-w-full object-contain sm:h-[70vh] md:h-[74vh]"
          src="/video/gift.mp4"
          playsInline
          controls
          preload="auto"
          onEnded={onNext}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
        >
          Your browser does not support video playback.
        </video>

        <div className="pointer-events-none absolute inset-x-0 top-0 bg-gradient-to-b from-black/55 via-black/20 to-transparent px-4 pb-10 pt-4 text-center">
          <motion.p
            initial={{ opacity: 0, y: -14, filter: 'blur(6px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{ delay: 0.35, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            className="font-serif text-xl font-semibold leading-tight text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.6)] sm:text-2xl"
          >
            <span className="block">Happy Birthday</span>
            {theirName && (
              <motion.span
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.75, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                className="mt-1 block bg-gradient-to-r from-[#FFD1A9] via-[#FFF1C9] to-[#FFB6C9] bg-clip-text font-serif text-lg font-bold italic tracking-wide text-transparent drop-shadow-[0_2px_10px_rgba(255,170,190,0.5)] sm:text-xl"
              >
                {theirName}
              </motion.span>
            )}
          </motion.p>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.05, duration: 0.6 }}
            className="mt-1.5 text-[10px] uppercase tracking-[0.25em] text-white/85 sm:text-[11px]"
          >
            ✦ Make a wish ✦
          </motion.p>
        </div>
      </motion.div>

      <motion.p variants={childVariants} className="mt-4 text-center text-sm text-[#6E6365]">
        {playing ? 'This one is for you…' : 'Tap play to watch your wish'}
      </motion.p>
    </div>
  );
}

function VideoScene({ onNext, theirName }) {
  const videoRef = useRef(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return undefined;

    video.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    return () => video.pause();
  }, []);

  return (
    <div className="flex w-full flex-col items-center pt-4 sm:pt-8">
      <motion.p
        variants={childVariants}
        className="text-xs font-semibold uppercase tracking-[0.35em] text-[#A61731]"
      >
        One last thing
      </motion.p>

      <motion.div
        variants={childVariants}
        className="relative mx-auto mt-5 w-fit max-w-full overflow-hidden rounded-2xl border border-white/70 bg-[#1E1E1E] shadow-[0_26px_60px_-24px_rgba(120,80,50,0.55)]"
      >
        <video
          ref={videoRef}
          className="block h-[62vh] max-h-[780px] w-auto max-w-full object-contain sm:h-[70vh] md:h-[74vh]"
          src="/video/happy.mp4"
          playsInline
          controls
          preload="auto"
          onEnded={onNext}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
        >
          Your browser does not support video playback.
        </video>
      </motion.div>

      <motion.p variants={childVariants} className="mt-3 text-sm text-[#6E6365]">
        {theirName ? `A little something special for ${theirName}…` : 'A little something special…'}
      </motion.p>
      <motion.p variants={childVariants} className="mt-1 text-xs text-[#B5A9AB]">
        {playing ? 'Video playing' : 'Tap play to watch'}
      </motion.p>
    </div>
  );
}

const FINALE_SPARKS = [
  { left: '4%', top: '16%', size: 18, delay: 0, dur: 2.6, icon: '✦' },
  { left: '13%', top: '68%', size: 13, delay: 0.5, dur: 3.1, icon: '♥' },
  { left: '26%', top: '8%', size: 12, delay: 0.9, dur: 2.8, icon: '✧' },
  { left: '80%', top: '12%', size: 16, delay: 0.3, dur: 3.3, icon: '✦' },
  { left: '91%', top: '60%', size: 14, delay: 0.7, dur: 2.5, icon: '♥' },
  { left: '72%', top: '82%', size: 11, delay: 1.1, dur: 3, icon: '✧' },
  { left: '38%', top: '90%', size: 15, delay: 0.2, dur: 2.9, icon: '✦' },
  { left: '58%', top: '4%', size: 10, delay: 1.4, dur: 3.4, icon: '♥' },
];

function FinaleScene({ theirName, yourName }) {
  return (
    <div className="relative mx-auto w-full max-w-xl px-2">
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        {FINALE_SPARKS.map((spark, i) => (
          <motion.span
            key={i}
            className="absolute select-none text-[#D97A8A]/70"
            style={{
              left: spark.left,
              top: spark.top,
              fontSize: spark.size,
            }}
            animate={{ y: [0, -16, 0], opacity: [0.35, 1, 0.35], rotate: [0, 20, 0] }}
            transition={{
              duration: spark.dur,
              delay: spark.delay,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          >
            {spark.icon}
          </motion.span>
        ))}
      </div>

      <motion.div variants={childVariants} className="relative mx-auto flex h-28 w-28 items-center justify-center">
        <motion.span
          className="absolute h-20 w-20 rounded-full border border-[#E7A9B8]"
          animate={{ scale: [1, 1.9], opacity: [0.7, 0] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: 'easeOut' }}
        />
        <motion.span
          className="absolute h-20 w-20 rounded-full border border-[#E7A9B8]"
          animate={{ scale: [1, 1.9], opacity: [0.7, 0] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: 'easeOut', delay: 1.2 }}
        />
        <motion.span
          className="relative flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-[#FFE0E8] via-[#F9B6C8] to-[#EC8FA8] shadow-[0_14px_40px_-10px_rgba(200,30,76,0.6)]"
          animate={{ y: [0, -9, 0], rotate: [0, -6, 6, 0], scale: [1, 1.08, 1] }}
          transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
        >
          <span className="text-4xl" aria-hidden="true">💖</span>
        </motion.span>
      </motion.div>

      <motion.div
        variants={childVariants}
        className="relative mt-5 overflow-hidden rounded-3xl border border-white/80 bg-white/70 p-7 text-center shadow-[0_25px_60px_-25px_rgba(120,80,50,0.45)] backdrop-blur-sm sm:p-9"
      >
        <span className="pointer-events-none absolute left-4 top-3 text-lg text-[#C81E4C]/25" aria-hidden="true">❦</span>
        <span className="pointer-events-none absolute bottom-3 right-4 text-lg text-[#C81E4C]/25" aria-hidden="true">❦</span>
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.05]"
          style={{
            backgroundImage:
              'repeating-linear-gradient(180deg, transparent 0, transparent 31px, #7A5336 32px)',
          }}
        />

        <motion.p
          variants={childVariants}
          className="relative text-[11px] font-semibold uppercase tracking-[0.35em] text-[#A61731]"
        >
          A little wish for you
        </motion.p>

        <motion.h2
          variants={childVariants}
          className="relative mt-3 font-serif text-3xl font-bold tracking-tight text-[#A61731] sm:text-5xl"
        >
          <RevealWords text="Hope this made you smile" />
        </motion.h2>

        <motion.div
          variants={childVariants}
          className="relative mx-auto mt-5 h-px w-16 bg-gradient-to-r from-transparent via-[#E7B8C5] to-transparent"
        />

        <motion.p variants={childVariants} className="relative mt-5 text-base text-[#6E6365]">
          Happy Birthday, {theirName || 'star'} — here&apos;s to an amazing year ahead.
        </motion.p>

        {yourName && (
          <motion.div variants={childVariants} className="relative mt-7 flex items-center justify-center gap-3">
            <span className="h-px w-8 bg-[#E7C9D0]" />
            <p className="font-serif text-xl italic text-[#1E1E1E]">With love, {yourName}</p>
            <span className="h-px w-8 bg-[#E7C9D0]" />
          </motion.div>
        )}
      </motion.div>

      <motion.div variants={childVariants} className="mt-6 flex items-center justify-center gap-2">
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            className="text-lg text-[#C81E4C]"
            animate={{ y: [0, -7, 0], scale: [1, 1.25, 1] }}
            transition={{ duration: 1.4, repeat: Infinity, delay: i * 0.18, ease: 'easeInOut' }}
          >
            ♥
          </motion.span>
        ))}
      </motion.div>

      <motion.p
        variants={childVariants}
        className="mt-4 text-center text-[11px] uppercase tracking-[0.3em] text-[#B5A9AB]"
      >
        Made with love
      </motion.p>
    </div>
  );
}

function CakeScene({ cake }) {
  const [blown, setBlown] = useState(false);
  const [cream, setCream] = useState(false);
  const [candles, setCandles] = useState(false);

  useEffect(() => {
    const creamTimer = window.setTimeout(() => setCream(true), 1300);
    const candleTimer = window.setTimeout(() => setCandles(true), 2100);
    return () => {
      window.clearTimeout(creamTimer);
      window.clearTimeout(candleTimer);
    };
  }, []);

  return (
    <>
      <motion.p
        variants={childVariants}
        className="text-xs font-semibold uppercase tracking-[0.35em] text-[#A61731]"
      >
        Make a wish
      </motion.p>

      <div className="relative mx-auto mt-6 flex h-[260px] w-full max-w-lg items-center justify-center">
        <motion.div
          initial={{ y: -340, opacity: 0, rotate: -12 }}
          animate={{ y: [-340, 0, -26, 0], opacity: [0, 1, 1, 1], rotate: [-12, 2, -1, 0] }}
          transition={{ duration: 1.15, times: [0, 0.62, 0.82, 1], ease: 'easeOut' }}
          className="relative will-change-transform"
        >
          <motion.div
            animate={{ y: [0, -7, 0] }}
            transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
            className="drop-shadow-[0_18px_24px_rgba(200,30,76,0.18)]"
          >
            <CakeArt
              variant={cake?.id}
              className="h-56 w-56 sm:h-64 sm:w-64"
              blown={blown}
              cream={cream}
              candles={candles}
            />
          </motion.div>

          {[
            [-112, -72],
            [104, -84],
            [-96, 54],
            [112, 42],
            [0, -120],
          ].map(([x, y], i) => (
            <motion.span
              key={i}
              className="pointer-events-none absolute left-1/2 top-1/2 text-lg"
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 1, 0], scale: [0.5, 1.15, 0.5] }}
              transition={{
                duration: 2.4 + (i % 3) * 0.5,
                repeat: Infinity,
                delay: 1.2 + i * 0.4,
                ease: 'easeInOut',
              }}
              style={{ x, y }}
              aria-hidden="true"
            >
              ✨
            </motion.span>
          ))}
        </motion.div>
      </div>

      <motion.h2
        variants={childVariants}
        className="mt-2 font-serif text-4xl font-bold tracking-tight text-[#1E1E1E] sm:text-5xl"
      >
        {cake?.name || 'Birthday Cake'}
      </motion.h2>

      {cake?.note && (
        <motion.p variants={childVariants} className="mt-3 text-base text-[#6E6365]">
          {cake.note}
        </motion.p>
      )}

      <AnimatePresence>
        {candles && (
          <motion.div
            key="blow"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
            className="mt-6"
          >
            <button
              type="button"
              onClick={() => setBlown((b) => !b)}
              className="inline-flex items-center gap-2 rounded-full border border-[#E7B8C5] bg-white/80 px-5 py-2.5 text-sm font-semibold text-[#A61731] shadow-sm backdrop-blur-sm transition-all hover:bg-white active:scale-95"
            >
              {blown ? 'Relight the candles 🕯️' : 'Blow the candles 🎂'}
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {blown && (
        <motion.p
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-3 text-sm font-medium text-[#A61731]"
        >
          Wish made — may it come true ✨
        </motion.p>
      )}
    </>
  );
}

function photoSrc(photo) {
  if (!photo) return '';
  if (photo.url) return assetUrl(photo.url);
  if (photo.filename) return assetUrl(`/uploads/${photo.filename}`);
  return '';
}

function PhotoScene({ photos }) {
  const [active, setActive] = useState(null);

  return (
    <>
      <motion.p
        variants={childVariants}
        className="text-xs font-semibold uppercase tracking-[0.35em] text-[#A61731]"
      >
        A special memory
      </motion.p>
      <motion.h2
        variants={childVariants}
        className="mt-4 font-serif text-3xl font-bold text-[#1E1E1E] sm:text-4xl"
      >
        Moments we treasure
      </motion.h2>

      <motion.div variants={childVariants} className="mx-auto mt-8 w-full max-w-3xl">
        <div className="relative mx-auto h-10 w-[92%]">
          <div className="absolute left-0 right-0 top-5 h-[3px] rounded-full bg-gradient-to-r from-[#D8B08A] via-[#C89A6A] to-[#D8B08A] shadow-[0_1px_2px_rgba(120,70,30,0.25)]" />
          <div className="absolute -left-1 top-[14px] h-4 w-4 rounded-full bg-[#C89A6A] shadow-sm" />
          <div className="absolute -right-1 top-[14px] h-4 w-4 rounded-full bg-[#C89A6A] shadow-sm" />
          <svg className="pointer-events-none absolute left-0 top-5 h-6 w-full overflow-visible" viewBox="0 0 100 20" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0,0 Q50,18 100,0" fill="none" stroke="rgba(200,154,106,0.35)" strokeWidth="1.5" />
          </svg>
        </div>

        <div className="mx-auto -mt-1 flex w-full flex-wrap items-start justify-center gap-4 px-2 sm:gap-6">
          {photos.map((photo, i) => {
            const swing = i % 2 === 0 ? 2.2 : -2.2;
            const delay = i * 0.18;
            const duration = 2.8 + (i % 3) * 0.35;
            const dropDelay = 0.15 + i * 0.12;

            return (
              <motion.div
                key={photo.id || photo.filename || photo.url || i}
                className="relative flex flex-col items-center"
                initial={{ opacity: 0, y: -40 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: dropDelay, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              >
                <motion.div
                  className="flex flex-col items-center"
                  style={{ transformOrigin: 'top center' }}
                  animate={{ rotate: [swing, -swing, swing] }}
                  transition={{ duration, delay, repeat: Infinity, ease: 'easeInOut' }}
                >
                  <div className="relative flex flex-col items-center">
                    <span className="block h-8 w-px bg-[#B9936A]/80 sm:h-10" />
                    <span className="relative -mt-px flex h-4 w-6 items-center justify-center rounded-sm bg-gradient-to-b from-[#F2D6A6] to-[#D4A95E] shadow-[0_1px_2px_rgba(0,0,0,0.25)]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#FFF6DD]" />
                    </span>
                  </div>

                  <motion.button
                    type="button"
                    onClick={() => setActive(i)}
                    whileHover={{ scale: 1.04, rotate: 0 }}
                    whileTap={{ scale: 0.98 }}
                    className={`group relative -mt-1 overflow-hidden rounded-md border-[5px] border-white bg-[#F5F1EE] shadow-[0_10px_24px_rgba(30,20,20,0.18)] ${photos.length === 1 ? 'h-64 w-52 sm:h-80 sm:w-64' : 'h-44 w-36 sm:h-56 sm:w-44'}`}
                    aria-label={`Open memory ${i + 1}`}
                  >
                    <img
                      src={photoSrc(photo)}
                      alt={photo.name || `Memory ${i + 1}`}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-white/10" />
                    <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/55 to-transparent px-2 pb-2 pt-6 text-[10px] font-medium tracking-wide text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                      Tap to view
                    </span>
                  </motion.button>

                  <div className="mt-2 h-2 w-2/3 rounded-full bg-black/10 blur-[3px]" />
                </motion.div>
              </motion.div>
            );
          })}
        </div>

        <motion.p
          className="mt-5 text-center text-xs font-medium tracking-wide text-[#8A5A67]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
        >
          Tap a photo to see it up close
        </motion.p>
      </motion.div>

      {createPortal(
        <AnimatePresence>
          {active !== null && photos[active] && (
            <motion.div
              className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setActive(null)}
              role="dialog"
              aria-modal="true"
              aria-label="Photo preview"
            >
              <motion.img
                src={photoSrc(photos[active])}
                alt={photos[active]?.name || 'Memory'}
                className="block h-auto max-h-[88vh] w-auto max-w-[90vw] rounded-2xl object-contain shadow-2xl sm:max-w-3xl"
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                onClick={(event) => event.stopPropagation()}
              />
              <button
                type="button"
                onClick={() => setActive(null)}
                aria-label="Close photo preview"
                className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-xl font-medium text-[#1E1E1E] shadow-lg"
              >
                ×
              </button>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </>
  );
}

function FloatingDecor() {
  return (
    <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
      {DECOR.map((d, i) => (
        <motion.span
          key={i}
          className="absolute select-none opacity-30"
          style={{ left: d.left, top: d.top, fontSize: d.size }}
          animate={{ y: [0, -18, 0], rotate: [0, d.rot, 0] }}
          transition={{ duration: d.dur, delay: d.delay, repeat: Infinity, ease: 'easeInOut' }}
        >
          {d.emoji}
        </motion.span>
      ))}
    </div>
  );
}

const GIFT_SIDE_BALLOONS = [
  { size: 30, dur: 3.6, delay: 0 },
  { size: 40, dur: 4.2, delay: 0.5 },
  { size: 26, dur: 3.4, delay: 1 },
];

const GIFT_SIDE_SPARKS = Array.from({ length: 10 }).map((_, i) => ({
  id: i,
  left: i % 2 === 0 ? 3 + ((i * 5) % 12) : 85 + ((i * 3) % 12),
  top: 8 + ((i * 41) % 80),
  size: 14 + ((i * 7) % 12),
  delay: (i % 5) * 0.35,
  dur: 1.8 + ((i * 3) % 9) / 10,
}));

function GiftSideDecor({ name }) {
  return (
    <div
      className="pointer-events-none absolute inset-0 z-0 hidden overflow-hidden xl:block"
      aria-hidden="true"
    >
      <motion.div
        className="absolute bottom-12 left-10 max-w-[240px] text-left"
        initial={{ opacity: 0, x: -24, y: 20 }}
        animate={{ opacity: 1, x: 0, y: 0 }}
        transition={{ duration: 1, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
      >
        <p className="font-serif text-[11px] font-semibold uppercase tracking-[0.5em] text-[#A61731]/60">
          Happy Birthday
        </p>
        <p className="mt-1 bg-gradient-to-r from-[#C81E4C] via-[#E36F8C] to-[#D98A4E] bg-clip-text font-serif text-5xl font-bold leading-[0.95] text-transparent">
          {name || 'Star'}
        </p>
        <motion.span
          className="mt-3 block h-[2px] w-24 origin-left bg-gradient-to-r from-[#C81E4C] to-transparent"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ delay: 0.9, duration: 0.9, ease: 'easeOut' }}
        />
      </motion.div>

      <div className="absolute right-10 top-1/2 flex -translate-y-1/2 flex-col items-center gap-5">
        <motion.span
          className="text-6xl drop-shadow-[0_12px_20px_rgba(200,30,76,0.18)]"
          animate={{ scale: [1, 1.12, 1], y: [0, -6, 0] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
        >
          💗
        </motion.span>
        <div className="flex items-end gap-1">
          {GIFT_SIDE_BALLOONS.map((b, i) => (
            <motion.span
              key={i}
              style={{ fontSize: b.size }}
              animate={{ y: [0, -16, 0], rotate: [0, -6, 6, 0] }}
              transition={{ duration: b.dur, repeat: Infinity, ease: 'easeInOut', delay: b.delay }}
            >
              🎈
            </motion.span>
          ))}
        </div>
        <motion.span
          className="text-2xl"
          animate={{ opacity: [0.3, 1, 0.3], rotate: [0, 20, 0] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
        >
          ✨
        </motion.span>
      </div>

      {GIFT_SIDE_SPARKS.map((s) => (
        <motion.span
          key={s.id}
          className="absolute select-none"
          style={{ left: `${s.left}%`, top: `${s.top}%`, fontSize: s.size }}
          animate={{ opacity: [0, 1, 0], scale: [0.5, 1.1, 0.5] }}
          transition={{ duration: s.dur, delay: s.delay, repeat: Infinity, ease: 'easeInOut' }}
        >
          ✨
        </motion.span>
      ))}
    </div>
  );
}

const NOTE_FREQ = {
  C3: 130.81,
  F3: 174.61,
  G3: 196.0,
  A3: 220.0,
  B3: 246.94,
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  G5: 783.99,
};

// A warm music-box rendition of "Happy Birthday" with soft pad chords underneath
const MELODY = [
  ['G4', 0.5], ['G4', 0.5], ['A4', 1], ['G4', 1], ['C5', 1], ['B4', 2],
  ['G4', 0.5], ['G4', 0.5], ['A4', 1], ['G4', 1], ['D5', 1], ['C5', 2],
  ['G4', 0.5], ['G4', 0.5], ['G5', 1], ['E5', 1], ['C5', 1], ['B4', 1], ['A4', 2],
  ['F5', 0.5], ['F5', 0.5], ['E5', 1], ['C5', 1], ['D5', 1], ['C5', 2],
];

const PHRASE_CHORDS = [
  { atBeat: 0, bass: 'C3', pad: ['C4', 'E4', 'G4'], lenBeats: 6 },
  { atBeat: 6, bass: 'G3', pad: ['B3', 'D4', 'G4'], lenBeats: 6 },
  { atBeat: 12, bass: 'A3', pad: ['C4', 'E4', 'A4'], lenBeats: 7 },
  { atBeat: 19, bass: 'F3', pad: ['F4', 'A4', 'C5'], lenBeats: 3 },
  { atBeat: 22, bass: 'C3', pad: ['C4', 'E4', 'G4'], lenBeats: 3 },
];

const BEAT_SECONDS = 0.42;

function playVoice(ctx, freq, startAt, duration, destination, options = {}) {
  const {
    type = 'sine',
    peak = 0.12,
    attack = 0.03,
    release = 0.25,
  } = options;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const filter = ctx.createBiquadFilter();

  osc.type = type;
  osc.frequency.value = freq;

  filter.type = 'lowpass';
  filter.frequency.value = 2600;

  const safePeak = Math.max(0.0002, peak);
  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.exponentialRampToValueAtTime(safePeak, startAt + Math.max(0.005, attack));
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration + release);

  osc.connect(gain);
  gain.connect(filter);
  filter.connect(destination);

  osc.start(startAt);
  osc.stop(startAt + duration + release + 0.05);
}

function scheduleMusic(ctx, startAt, destination) {
  let cursor = startAt;
  let totalBeats = 0;

  for (const [name, beats] of MELODY) {
    const duration = beats * BEAT_SECONDS;
    playVoice(ctx, NOTE_FREQ[name], cursor, duration * 0.92, destination, {
      type: 'sine',
      peak: 0.17,
      attack: 0.02,
      release: 0.24,
    });
    cursor += duration;
    totalBeats += beats;
  }

  for (const chord of PHRASE_CHORDS) {
    const chordStart = startAt + chord.atBeat * BEAT_SECONDS;
    const chordDuration = chord.lenBeats * BEAT_SECONDS;

    playVoice(ctx, NOTE_FREQ[chord.bass], chordStart, chordDuration * 0.88, destination, {
      type: 'sine',
      peak: 0.1,
      attack: 0.05,
      release: 0.5,
    });

    for (const padNote of chord.pad) {
      playVoice(ctx, NOTE_FREQ[padNote], chordStart, chordDuration * 0.9, destination, {
        type: 'triangle',
        peak: 0.035,
        attack: 0.45,
        release: 0.6,
      });
    }
  }

  return startAt + totalBeats * BEAT_SECONDS;
}

function MusicPlayer({ muted = false }) {
  const ctxRef = useRef(null);
  const masterRef = useRef(null);
  const timerRef = useRef(null);
  const mutedRef = useRef(muted);
  const [playing, setPlaying] = useState(false);

  const start = useCallback(() => {
    if (!ctxRef.current || ctxRef.current.state === 'closed') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const master = ctx.createGain();
      master.gain.value = mutedRef.current ? 0.0001 : 0.6;
      master.connect(ctx.destination);

      const delay = ctx.createDelay(1);
      delay.delayTime.value = 0.28;
      const feedback = ctx.createGain();
      feedback.gain.value = 0.26;
      const wet = ctx.createGain();
      wet.gain.value = 0.18;
      master.connect(delay);
      delay.connect(feedback);
      feedback.connect(delay);
      delay.connect(wet);
      wet.connect(ctx.destination);

      ctxRef.current = ctx;
      masterRef.current = master;
    }

    const ctx = ctxRef.current;
    ctx.resume().catch(() => {});
    setPlaying(true);

    if (!timerRef.current) {
      const loop = () => {
        const currentCtx = ctxRef.current;
        const master = masterRef.current;
        if (!currentCtx || !master) return;

        if (currentCtx.state !== 'running') {
          timerRef.current = window.setTimeout(loop, 400);
          return;
        }

        const startAt = currentCtx.currentTime + 0.15;
        const endAt = scheduleMusic(currentCtx, startAt, master);
        const ms = Math.max(1500, (endAt - currentCtx.currentTime - 0.5) * 1000);
        timerRef.current = window.setTimeout(loop, ms);
      };
      loop();
    }
  }, []);

  const stop = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    const ctx = ctxRef.current;
    const master = masterRef.current;

    if (ctx && master) {
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(master.gain.value, now);
      master.gain.linearRampToValueAtTime(0.0001, now + 0.4);
      window.setTimeout(() => {
        ctx.close().catch(() => {});
      }, 450);
    }

    ctxRef.current = null;
    masterRef.current = null;
    setPlaying(false);
  }, []);

  const toggle = () => {
    const running = ctxRef.current?.state === 'running';
    if (playing && running) {
      stop();
    } else {
      start();
    }
  };

  useEffect(() => {
    start();

    const wake = () => {
      const ctx = ctxRef.current;
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
    };
    window.addEventListener('pointerdown', wake);
    window.addEventListener('keydown', wake);
    return () => {
      window.removeEventListener('pointerdown', wake);
      window.removeEventListener('keydown', wake);
    };
  }, [start]);

  useEffect(() => {
    mutedRef.current = muted;
    const ctx = ctxRef.current;
    const master = masterRef.current;
    if (!ctx || !master) return;

    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(master.gain.value, now);
    master.gain.linearRampToValueAtTime(muted ? 0.0001 : 0.6, now + 0.3);
  }, [muted]);

  useEffect(
    () => () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      const ctx = ctxRef.current;
      ctxRef.current = null;
      masterRef.current = null;
      if (ctx) ctx.close().catch(() => {});
    },
    []
  );

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={muted}
      aria-pressed={playing && !muted}
      aria-label={playing ? 'Pause background music' : 'Play background music'}
      className="fixed bottom-5 right-5 z-30 inline-flex items-center gap-2 rounded-full border border-white/70 bg-white/85 px-4 py-2.5 text-xs font-semibold text-[#A61731] shadow-lg backdrop-blur-sm transition-all hover:bg-white active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
    >
      <span className="flex h-4 w-4 items-center justify-center" aria-hidden="true">
        {playing ? (
          <span className="flex items-end gap-[2px]">
            {[0.4, 1, 0.6].map((h, i) => (
              <motion.span
                key={i}
                className="w-[2px] origin-bottom rounded-full bg-[#C81E4C]"
                style={{ height: 6 + h * 8 }}
                animate={{ scaleY: [0.35, 1, 0.55] }}
                transition={{
                  duration: 0.8,
                  repeat: Infinity,
                  delay: i * 0.15,
                  ease: 'easeInOut',
                }}
              />
            ))}
          </span>
        ) : (
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-4 w-4"
          >
            <path d="M9 18V5l12-2v13" />
            <circle cx="6" cy="18" r="3" />
            <circle cx="18" cy="16" r="3" />
          </svg>
        )}
      </span>
      {playing ? 'Music on' : 'Music off'}
    </button>
  );
}

function GiftReveal({ data }) {
  const { theirName, yourName, cake, balloons, photos, letter } = data;
  const filledBalloons = balloons.filter((m) => m.trim().length > 0);

  const scenes = [
    { id: 'arrow' },
    { id: 'intro' },
    ...(cake ? [{ id: 'cake' }] : []),
    ...(filledBalloons.length ? [{ id: 'balloons' }] : []),
    ...(photos.length ? [{ id: 'photos' }] : []),
    ...(letter ? [{ id: 'letter' }] : []),
    { id: 'video' },
    { id: 'finale' },
  ];

  const sceneCount = scenes.length;
  const [index, setIndex] = useState(0);
  const [opened] = useState(true);

  const goNext = useCallback(() => {
    setIndex((i) => Math.min(i + 1, sceneCount - 1));
  }, [sceneCount]);

  const goPrev = useCallback(() => {
    setIndex((i) => Math.max(i - 1, 0));
  }, []);

  const goTo = (target) => {
    if (target === index) return;
    setIndex(target);
  };

  const replay = () => {
    setIndex(0);
  };

  useEffect(() => {
    if (!opened) return undefined;
    const onKey = (e) => {
      if (e.key === 'ArrowRight' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [goNext, goPrev, opened]);

  const current = scenes[index];
  const isLast = index === sceneCount - 1;

  useEffect(() => {
    if (!opened) return undefined;
    if (current.id !== 'cake') return undefined;
    if (index >= sceneCount - 1) return undefined;

    const timer = window.setTimeout(() => {
      setIndex((i) => Math.min(i + 1, sceneCount - 1));
    }, 5800);

    return () => window.clearTimeout(timer);
  }, [opened, index, sceneCount, current.id]);

  const nextLabel = isLast
    ? 'Watch again'
    : current.id === 'arrow'
      ? 'Skip to video'
      : current.id === 'letter'
        ? 'Play the video'
        : 'Continue';

  const renderScene = () => {
    switch (current.id) {
      case 'arrow':
        return <HeartArrowScene onNext={goNext} />;

      case 'intro':
        return <GiftIntroScene onNext={goNext} theirName={theirName} />;

      case 'cake':
        return <CakeScene cake={cake} />;

      case 'balloons':
        return <BalloonScene messages={filledBalloons} />;

      case 'photos':
        return <PhotoScene photos={photos} />;

      case 'letter':
        return <LetterScene letter={letter} yourName={yourName} />;

      case 'video':
        return <VideoScene onNext={goNext} theirName={theirName} />;

      case 'finale':
      default:
        return <FinaleScene theirName={theirName} yourName={yourName} />;
    }
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-hidden bg-gradient-to-b from-[#F5DCE3] via-[#F7E6EA] to-[#FAF7F5]">
      <Confetti />
      <FloatingDecor />
      <GiftSideDecor name={theirName} />
      <MusicPlayer muted={current.id === 'arrow' || current.id === 'intro' || current.id === 'video'} />

      {/* the gift wish video is the first reveal scene */}

      {/* Progress dots */}
      <div className="relative z-10 mx-auto flex w-full max-w-3xl items-center justify-center gap-2 px-6 pt-8">
        {scenes.map((s, i) => (
          <button
            key={s.id}
            type="button"
            onClick={() => goTo(i)}
            aria-label={`Go to scene ${i + 1} of ${sceneCount}`}
            aria-current={i === index ? 'step' : undefined}
            className="group py-2"
          >
            <span
              className={`block h-1.5 rounded-full transition-all duration-300 ${
                i === index
                  ? 'w-8 bg-[#C81E4C]'
                  : i < index
                    ? 'w-4 bg-[#D97A8A]'
                    : 'w-4 bg-[#E7C9D0] group-hover:bg-[#D97A8A]'
              }`}
            />
          </button>
        ))}
      </div>

      {/* Scene stage */}
      <div className="relative z-10 flex flex-1 items-center justify-center px-6 py-6">
        <div className="w-full max-w-2xl">
          <AnimatePresence mode="wait">
            <motion.div
              key={current.id}
              variants={sceneAnimations[current.id] || sceneAnimations.intro}
              initial="enter"
              animate="center"
              exit="exit"
              className="text-center"
            >
              {renderScene()}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Controls */}
      <div className="relative z-10 mx-auto flex w-full max-w-2xl items-center justify-between gap-4 px-6 pb-10">
        <button
          type="button"
          onClick={goPrev}
          disabled={index === 0}
          className="inline-flex items-center gap-2 rounded-xl border border-[#E8DFDC] bg-white/70 px-5 py-3 text-sm font-medium text-[#6E6365] backdrop-blur-sm transition-all hover:border-[#E7B8C5] hover:text-[#A61731] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <span aria-hidden="true">←</span>
          Back
        </button>

        <button
          type="button"
          onClick={isLast ? replay : goNext}
          className="inline-flex items-center gap-2 rounded-xl bg-[#C81E4C] px-6 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#AE1840] active:scale-[0.99]"
        >
          {nextLabel}
          <span aria-hidden="true">{isLast ? '↻' : '→'}</span>
        </button>
      </div>
    </div>
  );
}

export { LockedGate, GiftReveal };

// Draft is scoped to the current history entry (location.key is preserved on reload,
// but a fresh visit from Home gets a new key -> empty form).
const getDraftKey = (locationKey) => `birthday_draft_${locationKey || 'default'}`;
const loadDraft = (draftKey) => {
  if (typeof window === 'undefined') return null;
  try {
    localStorage.removeItem('birthday_draft_v1'); // old unscoped draft
    return JSON.parse(localStorage.getItem(draftKey) || 'null');
  } catch { return null; }
};

export default function Birthday() {
  const navigate = useNavigate();
  const location = useLocation();
  const draftKey = getDraftKey(location.key);
  const [initialDraft] = useState(() => loadDraft(draftKey));
  const [currentStep, setCurrentStep] = useState(() => {
    const n = Number(initialDraft?.step);
    return n >= 1 && n <= 6 ? n : 1;
  });
  const [formData, setFormData] = useState(() => {
    const f = initialDraft?.formData || {};
    const messages = Array.isArray(f.balloonMessages) && f.balloonMessages.length === 5
      ? f.balloonMessages.map((m) => String(m ?? '').slice(0, 50))
      : ['', '', '', '', ''];
    return {
      theirName: String(f.theirName ?? ''),
      yourName: String(f.yourName ?? ''),
      turningAge: String(f.turningAge ?? ''),
      balloonMessages: messages,
      letter: String(f.letter ?? '').slice(0, 2000),
    };
  });
  const [selectedCake, setSelectedCake] = useState(() =>
    String(initialDraft?.selectedCake ?? '')
  );
  const [photos, setPhotos] = useState([]);
  const [suggestionWarning, setSuggestionWarning] = useState('');
  const [pin, setPin] = useState('');
  const [pinLength, setPinLength] = useState(() => {
    const len = Number(initialDraft?.pinLength);
    return len === 4 || len === 6 ? len : 4;
  });
  const [pinHint, setPinHint] = useState(() =>
    typeof initialDraft?.pinHint === 'string' ? initialDraft.pinHint.slice(0, 60) : ''
  );
  const [giftLocked, setGiftLocked] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [enteredPin, setEnteredPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [shake, setShake] = useState(false);
  const [slug, setSlug] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [createError, setCreateError] = useState('');
  const [isUnlocking, setIsUnlocking] = useState(false);
  const [revealedData, setRevealedData] = useState(null);
  const [celebrating, setCelebrating] = useState(false);

  // Wake a sleeping API while the visitor fills in the gift, so locking is instant.
  useEffect(() => { warmBackend() }, []);

  // Persist draft (step + form + cake + pass settings) so reload keeps the same step
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const draft = { step: currentStep, formData, selectedCake, pinLength, pinHint };
      localStorage.setItem(draftKey, JSON.stringify(draft));
    } catch { /* ignore storage errors */ }
  }, [currentStep, formData, selectedCake, pinLength, pinHint, draftKey]);

  // Warn before leaving while the visitor is still filling in a gift.
  const navigationGuard = useNavigationGuard();
  const hasUnsavedChanges = useMemo(() => {
    if (giftLocked) return false;
    return Boolean(
      formData.theirName.trim() ||
        formData.yourName.trim() ||
        formData.turningAge.trim() ||
        formData.balloonMessages.some((m) => m.trim()) ||
        formData.letter.trim() ||
        selectedCake ||
        photos.length ||
        pin ||
        pinHint
    );
  }, [formData, selectedCake, photos.length, pin, pinHint, giftLocked]);

  useEffect(() => {
    if (!navigationGuard) return undefined;
    navigationGuard.register(
      hasUnsavedChanges,
      'You have started filling in a birthday gift. Leaving now will take you to another page.'
    );
    return () => navigationGuard.register(false, '');
  }, [navigationGuard, hasUnsavedChanges]);

  // On small screens the form and the sticky actions share one scrolling column.
  // Bring the new step's fields back into view whenever the step changes.
  const formTopRef = useRef(null);
  const previousStepRef = useRef(currentStep);
  useEffect(() => {
    if (previousStepRef.current === currentStep) return;
    previousStepRef.current = currentStep;
    if (typeof window !== 'undefined' && window.matchMedia('(max-width: 1023px)').matches) {
      formTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [currentStep]);

  const isStep1Valid =
    formData.theirName.trim().length > 0 && formData.yourName.trim().length > 0;
  const isStep2Valid = selectedCake !== '';
  const isStep3Valid = formData.balloonMessages.some((m) => m.trim().length > 0);
  const isStep5Valid = formData.letter.trim().length > 0;
  const isStep6Valid = pin.length === pinLength;

  const canContinue =
    (currentStep === 1 && isStep1Valid) ||
    (currentStep === 2 && isStep2Valid) ||
    (currentStep === 3 && isStep3Valid) ||
    currentStep === 4 ||
    (currentStep === 5 && isStep5Valid) ||
    (currentStep === 6 && isStep6Valid);

  const handleChange = (e) => {
    const { name, value } = e.target;
    playTick();
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleBalloonChange = (index, value) => {
    setSuggestionWarning('');
    playTick();
    setFormData((prev) => {
      const next = [...prev.balloonMessages];
      next[index] = value.slice(0, 50);
      return { ...prev, balloonMessages: next };
    });
  };

  const handleSuggestionClick = (text) => {
    const emptyIndex = formData.balloonMessages.findIndex((m) => m.trim() === '');
    if (emptyIndex === -1) {
      setSuggestionWarning('All 5 balloon fields are already filled.');
      return;
    }
    setSuggestionWarning('');
    playPop();
    setFormData((prev) => {
      const next = [...prev.balloonMessages];
      next[emptyIndex] = text.slice(0, 50);
      return { ...prev, balloonMessages: next };
    });
  };

  const handlePhotoAdd = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const remaining = 5 - photos.length;
    const next = files.slice(0, Math.max(remaining, 0)).map((file) => ({
      id: `${file.name}-${file.size}-${Math.random().toString(36).slice(2)}`,
      name: file.name,
      url: URL.createObjectURL(file),
      file,
    }));
    setPhotos((prev) => [...prev, ...next]);
    e.target.value = '';
    if (next.length) playPop();
  };

  const handlePhotoRemove = (id) => {
    playClick();
    setPhotos((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target) URL.revokeObjectURL(target.url);
      return prev.filter((p) => p.id !== id);
    });
  };

  const handlePinChange = (value) => {
    playTick();
    setPin(value.replace(/\D/g, '').slice(0, pinLength));
  };

  const handlePinLengthChange = (len) => {
    playClick();
    setPinLength(len);
    setPin((prev) => prev.slice(0, len));
  };

  const handleEnteredPinChange = (value) => {
    setPinError('');
    playTick();
    setEnteredPin(value.replace(/\D/g, '').slice(0, pinLength));
  };

  const handleUnlock = async (e) => {
    e.preventDefault();
    if (!slug) {
      setPinError('This gift could not be found. Please create it again.');
      return;
    }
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

  const lockGift = async () => {
    setIsCreating(true);
    setCreateError('');
    try {
      let uploadedPhotos = [];
      if (photos.length) {
        uploadedPhotos = await uploadPhotos(photos.map((p) => p.file));
      }

      const gift = await createGift({
        recipientName: formData.theirName,
        senderName: formData.yourName,
        turningAge: formData.turningAge ? Number(formData.turningAge) : null,
        cake: CAKES.find((c) => c.id === selectedCake),
        balloons: formData.balloonMessages,
        photos: uploadedPhotos,
        letter: formData.letter,
        pin,
        pinLength,
        pinHint,
      });

      try { localStorage.removeItem(draftKey); } catch { /* ignore */ }
      setSlug(gift.slug);
      setGiftLocked(true);
      navigate(`/gift/${gift.slug}`, { state: { owner: true } });
    } catch (err) {
      setCreateError(err.message || 'Could not lock the gift. Please try again.');
    } finally {
      setIsCreating(false);
    }
  };

  const handleNext = async (e) => {
    e.preventDefault();
    if (!canContinue || isCreating) return;
    playChime();
    if (currentStep === 6) {
      await lockGift();
      return;
    }
    setCurrentStep((prev) => Math.min(prev + 1, 6));
  };

  const goBack = () => {
    playClick();
    setCurrentStep((prev) => Math.max(prev - 1, 1));
  };

  const meta = STEP_META[currentStep] || STEP_META[1];

  if (giftLocked) {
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
      : {
          theirName: formData.theirName,
          yourName: formData.yourName,
          turningAge: formData.turningAge,
          cake: CAKES.find((c) => c.id === selectedCake),
          balloons: formData.balloonMessages,
          photos,
          letter: formData.letter,
        };

    return (
      <>
        {unlocked ? (
          <GiftReveal data={data} />
        ) : (
          <>
            <LockedGate
              theirName={formData.theirName}
              hint={pinHint}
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
              key="unlock-transition"
              onNavigate={revealGift}
              onComplete={finishCelebration}
            />
          )}
        </AnimatePresence>
      </>
    );
  }

  return (
    <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-12 bg-[#FAF7F5] text-[#1E1E1E]">
      {/* Left Sidebar Panel (Soft Blush Gradient + Doodles + Stepper) */}
      <aside className="relative lg:col-span-5 bg-gradient-to-b from-[#F5DCE3] via-[#F7E6EA] to-[#F9F3F2] px-8 py-10 sm:px-12 sm:py-12 flex flex-col justify-between overflow-hidden border-b lg:border-b-0 lg:border-r border-[#EDE3E4]">
        {/* Subtle Hand-Drawn Line Doodles (SVG) */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-45"
          viewBox="0 0 400 700"
          fill="none"
        >
          {/* Top-right Party Popper */}
          <g transform="translate(325, 25) rotate(12)" stroke="#D98A4E" strokeWidth="1.4" strokeLinecap="round">
            <path d="M0 24 L14 6 L22 20 Z" />
            <path d="M18 4 L24 0 M23 10 L30 9 M14 0 L13 -6" />
          </g>

          {/* Mini Cake Doodle */}
          <g transform="translate(260, 125) rotate(-8)" stroke="#D97A8A" strokeWidth="1.4" strokeLinecap="round">
            <rect x="4" y="14" width="24" height="12" rx="2" />
            <path d="M4 19 Q10 22 16 19 T28 19" />
            <line x1="16" y1="8" x2="16" y2="14" />
            <circle cx="16" cy="5" r="1.5" />
          </g>

          {/* Balloon Doodle */}
          <g transform="translate(175, 375)" stroke="#D97A8A" strokeWidth="1.4" strokeLinecap="round">
            <ellipse cx="12" cy="14" rx="10" ry="12" />
            <path d="M12 26 L10 29 L14 29 Z" />
            <path d="M12 29 C12 35 9 39 11 45" />
          </g>

          {/* Cake + Star Doodle */}
          <g transform="translate(265, 385)" stroke="#D98A4E" strokeWidth="1.4" strokeLinecap="round">
            <rect x="4" y="18" width="28" height="14" rx="2" />
            <line x1="13" y1="11" x2="13" y2="18" />
            <line x1="23" y1="11" x2="23" y2="18" />
            <path d="M38 4 L40 9 L45 9 L41 12 L42 17 L38 14 L34 17 L35 12 L31 9 L36 9 Z" />
          </g>

          {/* Gift Box Doodle */}
          <g transform="translate(335, 375) rotate(8)" stroke="#D97A8A" strokeWidth="1.4" strokeLinecap="round">
            <rect x="4" y="10" width="20" height="16" rx="1.5" />
            <rect x="2" y="6" width="24" height="4" rx="1" />
            <line x1="14" y1="6" x2="14" y2="26" />
          </g>
        </svg>

        {/* Top Content: Badge + Step Number + Heading */}
        <div className="relative z-10">
          {/* Birthday Pill Badge */}
          <div className="inline-flex items-center gap-2 rounded-full bg-white/75 backdrop-blur-xs px-3.5 py-1.5 text-xs font-medium text-[#5A4E51] shadow-2xs">
            <svg
              className="h-3.5 w-3.5 text-[#A81C34]"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M20 21v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8" />
              <path d="M4 16s.5-1 2-1 2.5 2 4 2 2.5-2 4-2 2.5 2 4 2 2-1 2-1" />
              <path d="M2 21h20" />
              <path d="M7 8v3" />
              <path d="M12 8v3" />
              <path d="M17 8v3" />
              <path d="M7 4h.01" />
              <path d="M12 4h.01" />
              <path d="M17 4h.01" />
            </svg>
            <span>Birthday</span>
          </div>

          {/* Big Step Indicator: 01 / 05 */}
          <div className="mt-8 flex items-baseline gap-1.5">
            <span className="font-serif text-7xl sm:text-8xl font-bold tracking-tight text-[#A61731] leading-none">
              {String(currentStep).padStart(2, '0')}
            </span>
            <span className="text-sm font-medium text-[#8C7B7E]">/ 06</span>
          </div>

          {/* Step Heading */}
          <h1 className="mt-5 font-serif text-3xl sm:text-4xl font-bold text-[#1E1E1E] tracking-tight">
            {meta.heading}
          </h1>
          <p className="mt-2.5 text-sm sm:text-base text-[#6E6365]">{meta.sub}</p>
        </div>

        {/* Bottom Progress Stepper List */}
        <nav aria-label="Progress" className="relative z-10 mt-12 pt-4">
          <ul className="divide-y divide-[#E7D8DA]">
            {STEPS.map((step, idx) => {
              const stepNumber = idx + 1;
              const isActive = stepNumber === currentStep;
              return (
                <li key={step.num} className="py-3 flex items-center gap-4 text-xs sm:text-sm">
                  <span
                    className={`font-semibold tracking-wider ${
                      isActive ? 'text-[#A61731]' : 'text-[#B5A9AB]'
                    }`}
                  >
                    {step.num}
                  </span>
                  <span
                    className={`${
                      isActive
                        ? 'font-semibold text-[#1E1E1E]'
                        : 'font-normal text-[#A89D9F]'
                    }`}
                  >
                    {step.label}
                  </span>
                </li>
              );
            })}
          </ul>
        </nav>
      </aside>

      {/* Right Main Form Area */}
      <main className="lg:col-span-7 flex flex-col justify-between px-8 pb-6 pt-6 sm:px-16 sm:pt-8 lg:py-12">
        <form id="star-form" ref={formTopRef} onSubmit={handleNext} className="max-w-2xl w-full scroll-mt-20 pt-2 lg:scroll-mt-4">
          {currentStep === 1 && (
            <div className="max-w-lg space-y-6">
              {/* Field 1: Their name */}
              <div className="relative pt-5">
                <label
                  htmlFor="theirName"
                  className="absolute top-0 left-0 inline-block rounded-t-lg border border-b-0 border-[#E5DFDB] bg-[#F2EDE9] px-3 py-1 text-xs font-medium text-[#C81E4C]"
                >
                  Their name
                </label>
                <input
                  id="theirName"
                  name="theirName"
                  type="text"
                  value={formData.theirName}
                  onChange={handleChange}
                  placeholder="e.g. Ishita"
                  className="w-full rounded-xl rounded-tl-none border border-[#E5DFDB] bg-[#F5F1EE] px-4 py-3.5 text-sm sm:text-base text-[#1E1E1E] placeholder-[#9B9391] outline-none transition-colors focus:border-[#C81E4C] focus:bg-white"
                />
              </div>

              {/* Field 2: Your name */}
              <div className="relative pt-5">
                <label
                  htmlFor="yourName"
                  className="absolute top-0 left-0 inline-block rounded-t-lg border border-b-0 border-[#E5DFDB] bg-[#F2EDE9] px-3 py-1 text-xs font-medium text-[#C81E4C]"
                >
                  Your name
                </label>
                <input
                  id="yourName"
                  name="yourName"
                  type="text"
                  value={formData.yourName}
                  onChange={handleChange}
                  placeholder="e.g. Samarpit"
                  className="w-full rounded-xl rounded-tl-none border border-[#E5DFDB] bg-[#F5F1EE] px-4 py-3.5 text-sm sm:text-base text-[#1E1E1E] placeholder-[#9B9391] outline-none transition-colors focus:border-[#C81E4C] focus:bg-white"
                />
              </div>

              {/* Field 3: Turning age (optional) */}
              <div className="relative pt-5">
                <label
                  htmlFor="turningAge"
                  className="absolute top-0 left-0 inline-block rounded-t-lg border border-b-0 border-[#E5DFDB] bg-[#F2EDE9] px-3 py-1 text-xs font-medium text-[#C81E4C]"
                >
                  Turning age <span className="font-normal text-[#8E8583]">(optional)</span>
                </label>
                <input
                  id="turningAge"
                  name="turningAge"
                  type="number"
                  min="1"
                  max="120"
                  value={formData.turningAge}
                  onChange={handleChange}
                  placeholder="e.g. 25"
                  className="w-full rounded-xl rounded-tl-none border border-[#E5DFDB] bg-[#F5F1EE] px-4 py-3.5 text-sm sm:text-base text-[#1E1E1E] placeholder-[#9B9391] outline-none transition-colors focus:border-[#C81E4C] focus:bg-white"
                />
              </div>
            </div>
          )}

          {currentStep === 2 && (
            <div>
              <p className="text-sm font-medium text-[#6E6365] mb-5">Choose one cake</p>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {CAKES.map((cake) => {
                  const active = selectedCake === cake.id;
                  return (
                    <button
                      key={cake.id}
                      type="button"
                      onClick={() => {
                        playPop();
                        setSelectedCake(cake.id);
                      }}
                      className={`group relative rounded-2xl border p-5 text-left transition-all duration-200 ${
                        active
                          ? 'border-[#C81E4C] bg-[#FFF5F7] shadow-md ring-2 ring-[#F3C9D4]'
                          : 'border-[#E8E1DD] bg-white hover:-translate-y-1 hover:border-[#E7B8C5] hover:shadow-sm'
                      }`}
                    >
                      <div className="flex h-24 w-24 items-center justify-center rounded-2xl bg-[#FAF1F3]">
                        <CakeArt variant={cake.id} className="h-20 w-20" />
                      </div>
                      <h3 className="mt-4 text-base font-semibold text-[#1E1E1E]">{cake.name}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-[#7A7072]">{cake.note}</p>
                      {active && (
                        <span className="absolute right-4 top-4 inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#C81E4C] text-xs text-white">
                          ✓
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {currentStep === 3 && (
            <div className="max-w-xl">
              <p className="text-sm font-medium text-[#6E6365] mb-5">
                Write a short message for each balloon
              </p>
              <div className="flex flex-col gap-4">
                {formData.balloonMessages.map((msg, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-3 rounded-xl border border-[#E5DFDB] bg-[#F5F1EE] px-4 py-3 transition-colors focus-within:border-[#C81E4C] focus-within:bg-white"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FBE8ED] text-[#C81E4C]">
                      <BalloonIcon className="h-5 w-5" />
                    </div>
                    <input
                      type="text"
                      value={msg}
                      onChange={(e) => handleBalloonChange(index, e.target.value)}
                      maxLength={50}
                      placeholder={`Balloon message ${index + 1}`}
                      className="min-w-0 flex-1 bg-transparent text-sm sm:text-base text-[#1E1E1E] placeholder-[#9B9391] outline-none"
                      aria-label={`Balloon message ${index + 1}`}
                    />
                    <span className="shrink-0 text-xs font-medium tabular-nums text-[#8E8583]">
                      {msg.length}/50
                    </span>
                  </div>
                ))}
              </div>

              <p className="mt-6 text-sm text-[#6E6365]">
                Need a spark? <span className="font-medium text-[#C81E4C]">Tap to use</span>
              </p>
              <div className="mt-3 grid grid-cols-2 gap-3">
                {SUGGESTIONS.map((text) => (
                  <button
                    key={text}
                    type="button"
                    onClick={() => handleSuggestionClick(text)}
                    className="rounded-xl border border-[#E8DFDC] bg-white px-3 py-2.5 text-left text-sm text-[#5A4E51] transition-all hover:-translate-y-0.5 hover:border-[#E7B8C5] hover:bg-[#FFF8FA] hover:text-[#A61731]"
                  >
                    {text}
                  </button>
                ))}
              </div>
              {suggestionWarning && (
                <p className="mt-3 text-sm text-[#C81E4C]" role="status" aria-live="polite">
                  {suggestionWarning}
                </p>
              )}
            </div>
          )}

          {currentStep === 4 && (
            <div className="max-w-xl">
              <p className="text-sm font-medium text-[#6E6365] mb-5">
                Upload a few memories <span className="font-normal text-[#8E8583]">(optional)</span>
              </p>

              <label
                htmlFor="photos"
                className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#E0C9CE] bg-[#FBF6F7] px-6 py-10 text-center transition-colors hover:border-[#C81E4C] hover:bg-[#FFF5F7]"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#FBE8ED] text-[#C81E4C]">
                  <svg
                    className="h-6 w-6"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <rect x="3" y="3" width="18" height="18" rx="2" />
                    <circle cx="8.5" cy="8.5" r="1.5" />
                    <path d="m21 15-5-5L5 21" />
                  </svg>
                </span>
                <span className="text-sm font-semibold text-[#1E1E1E]">Click to add photos</span>
                <span className="text-xs text-[#8E8583]">
                  {photos.length}/5 added · PNG or JPG
                </span>
                <input
                  id="photos"
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handlePhotoAdd}
                  disabled={photos.length >= 5}
                  className="sr-only"
                />
              </label>

              {photos.length > 0 && (
                <div className="mt-5 grid grid-cols-3 gap-3">
                  {photos.map((photo) => (
                    <div
                      key={photo.id}
                      className="group relative aspect-square overflow-hidden rounded-xl border border-[#E8E1DD] bg-[#F5F1EE]"
                    >
                      <img
                        src={photo.url}
                        alt={photo.name}
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => handlePhotoRemove(photo.id)}
                        aria-label={`Remove ${photo.name}`}
                        className="absolute right-2 top-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-sm text-white opacity-0 transition-opacity hover:bg-black/80 focus:opacity-100 group-hover:opacity-100"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {currentStep === 5 && (
            <div className="max-w-xl">
              <p className="text-sm font-medium text-[#6E6365] mb-5">
                Write your birthday message
              </p>
              <div className="relative">
                <textarea
                  id="letter"
                  name="letter"
                  value={formData.letter}
                  onChange={handleChange}
                  maxLength={2000}
                  rows={9}
                  placeholder={`Dear ${formData.theirName || 'friend'},`}
                  className="w-full resize-none rounded-xl border border-[#E5DFDB] bg-[#F5F1EE] px-4 py-3.5 pb-10 text-sm sm:text-base text-[#1E1E1E] placeholder-[#9B9391] outline-none transition-colors focus:border-[#C81E4C] focus:bg-white"
                />
                <span className="pointer-events-none absolute bottom-3 right-4 text-xs font-medium tabular-nums text-[#8E8583]">
                  {formData.letter.length}/2000
                </span>
              </div>

              <p className="mt-5 text-sm text-[#6E6365]">
                Need a spark? <span className="font-medium text-[#C81E4C]">Tap to use</span>
              </p>
              <div className="mt-3 flex flex-col gap-3">
                {LETTER_SUGGESTIONS.map((text) => (
                  <button
                    key={text}
                    type="button"
                    onClick={() => {
                      playPop();
                      setFormData((prev) => ({ ...prev, letter: text.slice(0, 2000) }));
                    }}
                    className="rounded-xl border border-[#E8DFDC] bg-white px-4 py-3 text-left text-sm leading-relaxed text-[#5A4E51] transition-all hover:-translate-y-0.5 hover:border-[#E7B8C5] hover:bg-[#FFF8FA] hover:text-[#A61731]"
                  >
                    {text}
                  </button>
                ))}
              </div>
            </div>
          )}

          {currentStep === 6 && (
            <div className="max-w-lg">
              <p className="text-sm font-medium text-[#6E6365] mb-5">
                Set a secret pass so only they can open it
              </p>

              {/* Pass length toggle */}
              <div className="mb-5">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#8E8583]">
                  Pass length
                </p>
                <div className="inline-flex rounded-xl border border-[#E5DFDB] bg-[#F5F1EE] p-1">
                  {[4, 6].map((len) => (
                    <button
                      key={len}
                      type="button"
                      onClick={() => handlePinLengthChange(len)}
                      className={`rounded-lg px-4 py-1.5 text-sm font-medium transition-colors ${
                        pinLength === len
                          ? 'bg-[#C81E4C] text-white shadow-sm'
                          : 'text-[#6E6365] hover:text-[#A61731]'
                      }`}
                    >
                      {len} digits
                    </button>
                  ))}
                </div>
              </div>

              {/* Pass input */}
              <div className="relative pt-5">
                <label
                  htmlFor="pin"
                  className="absolute top-0 left-0 inline-block rounded-t-lg border border-b-0 border-[#E5DFDB] bg-[#F2EDE9] px-3 py-1 text-xs font-medium text-[#C81E4C]"
                >
                  Secret pass
                </label>
                <input
                  id="pin"
                  type="password"
                  inputMode="numeric"
                  autoComplete="new-password"
                  value={pin}
                  onChange={(e) => handlePinChange(e.target.value)}
                  maxLength={pinLength}
                  placeholder={'•'.repeat(pinLength)}
                  className="w-full rounded-xl rounded-tl-none border border-[#E5DFDB] bg-[#F5F1EE] px-4 py-3.5 text-center text-lg font-semibold tracking-[0.5em] text-[#1E1E1E] placeholder-[#C9BFBF] outline-none transition-colors focus:border-[#C81E4C] focus:bg-white"
                />
              </div>
              <p className="mt-2 text-right text-xs font-medium tabular-nums text-[#8E8583]">
                {pin.length}/{pinLength} digits
              </p>

              {/* Hint input */}
              <div className="relative mt-4 pt-5">
                <label
                  htmlFor="pinHint"
                  className="absolute top-0 left-0 inline-block rounded-t-lg border border-b-0 border-[#E5DFDB] bg-[#F2EDE9] px-3 py-1 text-xs font-medium text-[#C81E4C]"
                >
                  Hint <span className="font-normal text-[#8E8583]">(optional)</span>
                </label>
                <input
                  id="pinHint"
                  type="text"
                  value={pinHint}
                  onChange={(e) => {
                    playTick();
                    setPinHint(e.target.value.slice(0, 60));
                  }}
                  placeholder="e.g. Our favourite number"
                  className="w-full rounded-xl rounded-tl-none border border-[#E5DFDB] bg-[#F5F1EE] px-4 py-3.5 text-sm sm:text-base text-[#1E1E1E] placeholder-[#9B9391] outline-none transition-colors focus:border-[#C81E4C] focus:bg-white"
                />
              </div>

              <div className="mt-6 flex items-start gap-3 rounded-xl border border-[#E7D8DA] bg-[#FBF6F7] px-4 py-3 text-sm text-[#6E6365]">
                <span className="mt-0.5 shrink-0 text-[#C81E4C]">
                  <LockIcon className="h-5 w-5" />
                </span>
                <p>
                  Your gift will be locked. Only someone who enters this pass can open the
                  surprise.
                </p>
              </div>
            </div>
          )}
        </form>

        {/* Bottom actions: pinned on small screens so the form can scroll freely */}
        <div className="sticky bottom-0 z-20 -mx-8 mt-8 flex items-center justify-between gap-3 border-t border-[#EAE2DE] bg-[#FAF7F5]/95 px-8 py-4 backdrop-blur-md sm:-mx-16 sm:px-16 lg:static lg:mx-0 lg:mt-12 lg:max-w-2xl lg:flex-col lg:items-end lg:border-0 lg:bg-transparent lg:px-0 lg:py-0 lg:backdrop-blur-none">
          <button
            type="button"
            onClick={goBack}
            disabled={currentStep === 1 || isCreating}
            className="inline-flex items-center gap-2 rounded-xl border border-[#E8DFDC] bg-white/70 px-5 py-3 text-sm font-medium text-[#6E6365] transition-all hover:border-[#E7B8C5] hover:text-[#A61731] disabled:cursor-not-allowed disabled:opacity-40 lg:hidden"
          >
            ← Back
          </button>
          <div className="flex flex-col items-end gap-2">
            {currentStep === 6 && createError && (
              <p className="text-sm font-medium text-[#C81E4C]" role="alert">
                {createError}
              </p>
            )}
            <button
              type="submit"
              form="star-form"
              disabled={!canContinue || isCreating}
              className={`inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-medium transition-all ${
                canContinue && !isCreating
                  ? 'bg-[#C81E4C] text-white shadow-sm hover:bg-[#AE1840] cursor-pointer active:scale-[0.99]'
                  : 'bg-[#E5E0DD] text-[#9E9795] cursor-not-allowed'
              }`}
            >
              <span>
                {isCreating
                  ? 'Locking…'
                  : currentStep === 1
                    ? "Let's begin"
                    : currentStep === 6
                      ? 'Lock the gift'
                      : 'Continue'}
              </span>
              {!isCreating && (
                <span aria-hidden="true">{currentStep === 6 ? '🔒' : '→'}</span>
              )}
            </button>
          </div>
        </div>
      </main>


    </div>
  );
}


{/* <div>

    const mongoose = require('mongoose');

const birthdayGiftSchema = new mongoose.Schema({
  // Step 01: The star (किसका बर्थडे है और कौन भेज रहा है)
  recipientName: {
    type: String,
    required: true,
    trim: true,
  },
  senderName: {
    type: String,
    required: true,
    trim: true,
  },
  turningAge: {
    type: Number,
    default: null, // Optional field
  },

  // Step 02: The cake
  selectedCake: {
    type: String,
    enum: ['Midnight Chocolate', 'Strawberry Blush', 'Vanilla Gold'],
    required: true,
  },

  // Step 03: Fill the balloons (3 से 5 रीज़न/मैसेज)
  balloons: {
    type: [String],
    validate: {
      validator: function (arr) {
        return arr.length >= 3 && arr.length <= 5;
      },
      message: 'Balloons must contain between 3 and 5 messages.',
    },
    required: true,
  },

  // Step 04: Hang up some memories (Cloudinary या S3 के Image URLs)
  memories: [
    {
      imageUrl: { type: String, required: true },
      caption: { type: String, default: '' }, // अगर आगे चलकर कैप्शन ऐड करना हो
    },
  ],

  // Step 05: Write your birthday letter
  letter: {
    type: String,
    required: true,
    maxlength: 2000, // जैसा UI में 2000 कैरेक्टर की लिमिट दिख रही थी
  },

  // Step 06: Lock your gift (PIN और Hint)
  security: {
    pin: {
      type: String, // String में रखें ताकि '0123' जैसे 0 से शुरू होने वाले PIN सेव हो सकें
      required: true,
    },
    pinLength: {
      type: Number,
      enum: [4, 6],
      default: 4,
    },
    hint: {
      type: String,
      default: '',
    },
  },

  // Gift Status & Metadata (ड्राफ्ट और पेमेंट ट्रैक करने के लिए)
  status: {
    type: String,
    enum: ['draft', 'completed', 'paid'],
    default: 'draft',
  },
  slug: {
    type: String,
    unique: true, // शेयर करने वाले यूनीक लिंक के लिए (जैसे /gift/shivani-xyz)
  }
}, { 
  timestamps: true // createdAt और updatedAt अपने आप मैनेज होंगे
});

module.exports = mongoose.model('BirthdayGift', birthdayGiftSchema);

</div> */}





