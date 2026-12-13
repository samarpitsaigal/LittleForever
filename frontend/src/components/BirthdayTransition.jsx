import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

const PALETTE = ['#C81E4C', '#F3C9D4', '#D98A4E', '#FFD166', '#A61731', '#E36F8C', '#8E4B6B', '#FF8FA3'];

const CONFETTI = Array.from({ length: 48 }).map((_, i) => {
  const angle = (i / 48) * Math.PI * 2 + Math.random() * 0.4;
  const distance = 140 + Math.random() * 240;
  return {
    id: i,
    x: Math.cos(angle) * distance,
    y: Math.sin(angle) * distance,
    rotate: Math.random() * 720 - 360,
    size: 7 + Math.random() * 9,
    color: PALETTE[i % PALETTE.length],
    round: Math.random() > 0.5,
    delay: Math.random() * 0.18,
    dur: 1.1 + Math.random() * 0.55,
  };
});

const HEARTS = Array.from({ length: 12 }).map((_, i) => ({
  id: i,
  left: 8 + Math.random() * 84,
  size: 16 + Math.random() * 22,
  delay: 0.1 + Math.random() * 0.7,
  dur: 1.6 + Math.random() * 1.1,
  sway: (Math.random() > 0.5 ? 1 : -1) * (20 + Math.random() * 40),
  rotate: Math.random() * 60 - 30,
  rise: 150 + Math.random() * 90,
}));

const BALLOONS = Array.from({ length: 7 }).map((_, i) => ({
  id: i,
  left: 6 + i * 14 + Math.random() * 3,
  size: 34 + Math.random() * 24,
  delay: Math.random() * 0.5,
  dur: 2 + Math.random() * 0.8,
  sway: (Math.random() > 0.5 ? 1 : -1) * (18 + Math.random() * 26),
}));

const SPARKS = Array.from({ length: 12 }).map((_, i) => ({
  id: i,
  left: 8 + Math.random() * 84,
  top: 10 + Math.random() * 72,
  size: 14 + Math.random() * 20,
  delay: Math.random() * 1.2,
  dur: 1.3 + Math.random() * 1,
}));

const TITLE = 'Happy Birthday';

const titleParent = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.5 } },
};

const titleChild = {
  hidden: { opacity: 0, y: 28, scale: 0.6 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: 'spring', stiffness: 240, damping: 16 },
  },
};

function HeartArt({ className = '' }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="heartGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FF8FA3" />
          <stop offset="55%" stopColor="#E3365B" />
          <stop offset="100%" stopColor="#A61731" />
        </linearGradient>
      </defs>
      <path
        d="M50 88C50 88 8 62 8 34.5C8 20 19.5 10 32 10C40 10 46.5 14.5 50 20.5C53.5 14.5 60 10 68 10C80.5 10 92 20 92 34.5C92 62 50 88 50 88Z"
        fill="url(#heartGrad)"
      />
      <ellipse cx="34" cy="30" rx="9" ry="6" fill="#FFFFFF" opacity="0.45" transform="rotate(-24 34 30)" />
    </svg>
  );
}

export default function BirthdayTransition({ onNavigate, onComplete }) {
  const [phase, setPhase] = useState('enter');

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const navigateTimer = window.setTimeout(() => {
      onNavigate();
      setPhase('exit');
    }, 2600);
    const completeTimer = window.setTimeout(() => {
      onComplete();
    }, 3200);

    return () => {
      window.clearTimeout(navigateTimer);
      window.clearTimeout(completeTimer);
      document.body.style.overflow = previousOverflow;
    };
  }, [onNavigate, onComplete]);

  return (
    <motion.div
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden"
      initial={{ opacity: 0 }}
      animate={{ opacity: phase === 'exit' ? 0 : 1 }}
      transition={{ duration: phase === 'exit' ? 0.55 : 0.22, ease: 'easeOut' }}
      role="status"
      aria-live="polite"
      aria-label="Preparing your birthday surprise"
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_38%,#FDE7EE_0%,#F3C9D4_45%,#C81E4C_135%)]" />

      <motion.div
        className="pointer-events-none absolute -left-24 top-8 h-72 w-72 rounded-full bg-[#FFD166]/40 blur-3xl"
        animate={{ scale: [1, 1.25, 1], opacity: [0.5, 0.8, 0.5] }}
        transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="pointer-events-none absolute -right-24 bottom-8 h-80 w-80 rounded-full bg-[#C81E4C]/30 blur-3xl"
        animate={{ scale: [1.15, 1, 1.15], opacity: [0.4, 0.7, 0.4] }}
        transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
      />

      {SPARKS.map((s) => (
        <motion.span
          key={`spark-${s.id}`}
          className="pointer-events-none absolute select-none"
          style={{ left: `${s.left}%`, top: `${s.top}%`, fontSize: s.size }}
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: [0, 1, 0], scale: [0.4, 1.2, 0.4], rotate: [0, 20, -10] }}
          transition={{ duration: s.dur, delay: s.delay, repeat: Infinity, ease: 'easeInOut' }}
        >
          ✨
        </motion.span>
      ))}

      {BALLOONS.map((b) => (
        <motion.span
          key={`balloon-${b.id}`}
          className="pointer-events-none absolute bottom-0 select-none"
          style={{ left: `${b.left}%`, fontSize: b.size }}
          initial={{ y: '12vh', opacity: 0 }}
          animate={{ y: '-125vh', x: [0, b.sway, 0], rotate: [0, 8, -6, 0], opacity: [0, 1, 1, 0.9] }}
          transition={{ duration: b.dur + 1.2, delay: b.delay, ease: 'easeInOut' }}
        >
          🎈
        </motion.span>
      ))}

      <div className="pointer-events-none absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2">
        {CONFETTI.map((p) => (
          <motion.span
            key={`confetti-${p.id}`}
            className="absolute"
            style={{
              width: p.size,
              height: p.size,
              backgroundColor: p.color,
              borderRadius: p.round ? '9999px' : '2px',
            }}
            initial={{ x: 0, y: 0, scale: 0, opacity: 0, rotate: 0 }}
            animate={{
              x: p.x,
              y: p.y,
              scale: [0, 1, 1, 0.55],
              opacity: [0, 1, 1, 0],
              rotate: p.rotate,
            }}
            transition={{ duration: p.dur, delay: 0.12 + p.delay, ease: 'easeOut' }}
          />
        ))}
      </div>

      <div className="relative z-20 flex flex-col items-center px-6 text-center">
        <div className="relative flex h-44 w-44 items-center justify-center">
          <motion.span
            className="absolute h-28 w-28 rounded-full border-2 border-white/70"
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: [0.6, 2.1], opacity: [0.7, 0] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeOut' }}
          />
          <motion.span
            className="absolute h-28 w-28 rounded-full border-2 border-white/50"
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: [0.6, 2.1], opacity: [0.6, 0] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeOut', delay: 0.6 }}
          />
          <motion.span
            className="absolute h-24 w-24 rounded-full bg-white/40 blur-2xl"
            animate={{ scale: [0.85, 1.2, 0.85], opacity: [0.5, 0.85, 0.5] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
          />

          <motion.div
            className="relative drop-shadow-[0_18px_30px_rgba(166,23,49,0.35)]"
            initial={{ scale: 0, rotate: -35, y: 40 }}
            animate={{ scale: [0, 1.25, 1], rotate: [-35, 12, 0], y: 0 }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          >
            <motion.div
              animate={{ scale: [1, 1.08, 1], y: [0, -8, 0] }}
              transition={{ duration: 1.3, repeat: Infinity, ease: 'easeInOut' }}
            >
              <HeartArt className="h-28 w-28" />
            </motion.div>
          </motion.div>

          {HEARTS.map((h) => (
            <motion.span
              key={`heart-${h.id}`}
              className="pointer-events-none absolute bottom-1/3 select-none"
              style={{ left: `${h.left}%`, fontSize: h.size }}
              initial={{ opacity: 0, scale: 0, y: 0 }}
              animate={{
                opacity: [0, 1, 1, 0],
                scale: [0.3, 1, 0.9, 0.4],
                y: -h.rise,
                x: [0, h.sway, 0],
                rotate: [0, h.rotate],
              }}
              transition={{ duration: h.dur, delay: h.delay, repeat: Infinity, ease: 'easeOut' }}
            >
              💗
            </motion.span>
          ))}
        </div>

        <motion.h1
          variants={titleParent}
          initial="hidden"
          animate="show"
          className="mt-4 font-serif text-4xl font-bold tracking-tight text-[#A61731] sm:text-6xl"
        >
          {TITLE.split('').map((char, i) =>
            char === ' ' ? (
              <span key={`space-${i}`} className="inline-block w-3" />
            ) : (
              <motion.span key={`char-${i}`} variants={titleChild} className="inline-block">
                {char}
              </motion.span>
            )
          )}
        </motion.h1>

        <motion.p
          className="mt-3 text-sm font-medium text-[#7A3B4A]"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1, duration: 0.5 }}
        >
          Preparing something special for you
          <motion.span
            className="inline-block"
            animate={{ opacity: [0.2, 1, 0.2] }}
            transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
          >
            …
          </motion.span>
        </motion.p>
      </div>
    </motion.div>
  );
}
