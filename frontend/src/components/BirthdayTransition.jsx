import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

const HEART_PATH =
  'M85.36 20.44a22 22 0 0 0-31.12 0L50 24.68l-4.24-4.24a22 22 0 0 0-31.12 31.12l4.24 4.24L50 86.92l31.12-31.12 4.24-4.24a22 22 0 0 0 0-31.12z';

const ZIGZAG_IN = 'M-40 50 H-22 L-16 50 L-10 42 L-4 60 L3 26 L10 70 L16 50 L24 50 L30 44 L36 56 L42 50 H50';
const ZIGZAG_OUT = 'M50 50 H62 L68 44 L74 56 L80 50 H140';

const PARTICLES = Array.from({ length: 18 }).map((_, i) => {
  const angle = (i / 18) * Math.PI * 2 + Math.random() * 0.3;
  const radius = 120 + Math.random() * 70;
  return {
    id: i,
    x: Math.cos(angle) * radius,
    y: Math.sin(angle) * radius,
    size: 4 + Math.random() * 6,
    delay: Math.random() * 0.1,
  };
});

const lineTransition = {
  pathLength: { duration: 0.7, delay: 0.1, ease: 'easeInOut' },
};

export default function BirthdayTransition({ onNavigate, onComplete, label = 'Preparing your birthday surprise' }) {
  const [phase, setPhase] = useState('enter');

  useEffect(() => {
    // Play the heart animation, then navigate once it's formed so the new page
    // appears after the moment feels complete (not abrupt).
    const navigateTimer = window.setTimeout(() => {
      onNavigate();
      setPhase('exit');
    }, 2400);
    const completeTimer = window.setTimeout(() => {
      onComplete();
    }, 3000);

    return () => {
      window.clearTimeout(navigateTimer);
      window.clearTimeout(completeTimer);
    };
  }, [onNavigate, onComplete]);

  return (
    <motion.div
      className="pointer-events-none fixed inset-0 z-[100] flex items-center justify-center overflow-hidden"
      initial={{ opacity: 1 }}
      animate={{ opacity: phase === 'exit' ? 0 : 1 }}
      transition={{ duration: phase === 'exit' ? 0.6 : 0.35, ease: 'easeInOut' }}
      role="status"
      aria-live="polite"
      aria-label={label}
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,#FFF7FA_0%,#FBE3EB_55%,#F6CADA_100%)]" />

      <motion.div
        className="pointer-events-none absolute h-64 w-64 rounded-full bg-white/80 blur-3xl"
        initial={{ scale: 0.4, opacity: 0 }}
        animate={{ scale: [0.4, 1.15, 1], opacity: [0, 0.9, 0.7] }}
        transition={{ duration: 1.2, ease: 'easeInOut' }}
      />

      {PARTICLES.map((p) => (
        <motion.span
          key={`particle-${p.id}`}
          className="pointer-events-none absolute rounded-full bg-[#FF4D6D]"
          style={{ width: p.size, height: p.size }}
          initial={{ x: p.x, y: p.y, opacity: 0, scale: 0 }}
          animate={{ x: 0, y: 0, opacity: [0, 0.9, 0], scale: [0.2, 1, 0.3] }}
          transition={{ duration: 0.9, delay: 0.08 + p.delay, ease: 'easeInOut' }}
        />
      ))}

      <div className="relative flex h-64 w-64 items-center justify-center">
        <motion.span
          className="pointer-events-none absolute h-36 w-36 rounded-full border-2 border-[#FF4D6D]/35"
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: [0.5, 1.9], opacity: [0, 0.6, 0] }}
          transition={{ duration: 1.1, delay: 1.55, ease: 'easeOut' }}
        />

        <motion.svg
          viewBox="0 0 100 100"
          className="h-52 w-52 overflow-visible drop-shadow-[0_18px_28px_rgba(201,24,74,0.35)]"
          animate={{ scale: [1, 1.04, 1] }}
          transition={{ duration: 1.6, delay: 1.6, repeat: Infinity, ease: 'easeInOut' }}
        >
          <defs>
            <linearGradient id="birthdayTransitionHeart" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFB3C7" />
              <stop offset="50%" stopColor="#FF4D6D" />
              <stop offset="100%" stopColor="#C9184A" />
            </linearGradient>
          </defs>

          <motion.path
            d={ZIGZAG_IN}
            fill="none"
            stroke="#FF4D6D"
            strokeWidth={1.4}
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0, opacity: 1 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={lineTransition}
          />

          <motion.path
            d={ZIGZAG_OUT}
            fill="none"
            stroke="#FF4D6D"
            strokeWidth={1.4}
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0, opacity: 1 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ pathLength: { duration: 0.45, delay: 1.55, ease: 'easeInOut' } }}
          />

          <motion.path
            d={HEART_PATH}
            fill="none"
            stroke="#FF4D6D"
            strokeWidth={2.4}
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0, opacity: 1 }}
            animate={{ pathLength: 1, opacity: 0 }}
            transition={{
              pathLength: { duration: 0.85, delay: 0.7, ease: 'easeInOut' },
              opacity: { duration: 0.08, delay: 1.55 },
            }}
          />

          <motion.g
            style={{ transformOrigin: '50px 50px' }}
            initial={{ scale: 0.96 }}
            animate={{ scale: [0.96, 1, 1.06, 1, 1, 1.1, 0.99, 1.04, 1] }}
            transition={{
              duration: 1.4,
              delay: 1.55,
              times: [0, 0.13, 0.2, 0.27, 0.36, 0.42, 0.48, 0.54, 0.62],
              ease: 'easeInOut',
            }}
          >
            <motion.path
              d={HEART_PATH}
              fill="url(#birthdayTransitionHeart)"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.4, delay: 1.55, ease: 'easeInOut' }}
            />

            <motion.ellipse
              cx="33"
              cy="31"
              rx="7"
              ry="8"
              fill="#FFFFFF"
              transform="rotate(-22 33 31)"
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.45 }}
              transition={{ duration: 0.35, delay: 1.65, ease: 'easeOut' }}
            />
          </motion.g>
        </motion.svg>
      </div>
    </motion.div>
  );
}
