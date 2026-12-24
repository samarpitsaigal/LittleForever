import React, { useEffect, useState } from 'react';
import './SealLoader.css';

const SealLoader = ({
  isOpen,
  progress = 0,
  isDone = false,
  title,
  doneSubText = 'Your apology is now locked with love.',
  securingSubText = 'Securing your secret password...',
  lockingSubText = 'Locking your apology safely...',
}) => {
  const [isLocking, setIsLocking] = useState(false);

  useEffect(() => {
    let timer;
    if (isOpen) {
      // Thoda delay dekar lock ka shackle band (click) hoga
      timer = setTimeout(() => setIsLocking(true), 350);
    } else {
      setIsLocking(false);
    }
    return () => clearTimeout(timer);
  }, [isOpen]);

  const displayTitle = title || (isDone ? 'Sealed Safely!' : 'Sealing with Love...');
  const subText = isDone
    ? doneSubText
    : progress >= 50
    ? securingSubText
    : lockingSubText;

  return (
    <div className={`seal-overlay ${isOpen ? 'active' : ''} ${isLocking ? 'locking' : ''}`}>
      <div className="loader-stage">
        <div className="glow-ring">
          <div className="orbit-dot" />
        </div>
        <div className="glow-arc">
          <div className="orbit-dot" />
        </div>
        <div className="glow-arc-inner" />

        <span className="mini-heart h1">♥</span>
        <span className="mini-heart h2">♥</span>
        <span className="mini-heart h3">✦</span>
        <span className="mini-heart h4">♥</span>

        <div className="heart-lock-wrap">
          <svg viewBox="0 0 120 140" width="120" height="140">
            <defs>
              <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#fff0c4" />
                <stop offset="45%" stopColor="#e5b87b" />
                <stop offset="100%" stopColor="#b9834d" />
              </linearGradient>

              <radialGradient id="glassHeart" cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#ffe6ee" stopOpacity="0.95" />
                <stop offset="45%" stopColor="#f7a8be" stopOpacity="0.88" />
                <stop offset="100%" stopColor="#b85a7a" stopOpacity="0.92" />
              </radialGradient>

              <linearGradient id="keyholeGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#6e3d28" />
                <stop offset="100%" stopColor="#d4a05d" />
              </linearGradient>
            </defs>

            <path
              className="shackle"
              d="M36 58 L36 38 A24 24 0 0 1 84 38 L84 58"
              fill="none"
              stroke="url(#goldGrad)"
              strokeWidth="11"
              strokeLinecap="round"
            />

            <path
              d="M60 126 C60 126 15 96 15 62 C15 41 32 30 48 36 C54 38 58 43 60 48 C62 43 66 38 72 36 C88 30 105 41 105 62 C105 96 60 126 60 126 Z"
              fill="url(#glassHeart)"
              stroke="url(#goldGrad)"
              strokeWidth="4.5"
            />

            <path
              d="M27 58 C27 46 37 40 46 43 C40 49 35 55 34 65 Z"
              fill="rgba(255, 255, 255, 0.55)"
            />

            <circle cx="60" cy="74" r="9.5" fill="url(#keyholeGrad)" stroke="#ffe8ba" strokeWidth="1.5" />
            <path d="M55.5 80 L52 99 L68 99 L64.5 80 Z" fill="url(#keyholeGrad)" stroke="#ffe8ba" strokeWidth="1.2" />
          </svg>
        </div>
      </div>

      <div className="title-text">{displayTitle}</div>
      <div className="sub-text">{subText}</div>

      <div className="progress-track">
        <div className="progress-fill" style={{ width: `${progress}%` }} />
      </div>
    </div>
  );
};

export default SealLoader;
