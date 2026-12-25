import { useState } from 'react';
import './BirthdayCake.css';

const BirthdayCake = ({ onLitChange }) => {
  const [candlesLit, setCandlesLit] = useState(false);
  const [hasLit, setHasLit] = useState(false);

  const particles = Array.from({ length: 24 }, (_, i) => ({
    id: i,
    left: `${4 + Math.random() * 92}%`,
    delay: `${Math.random() * 4}s`,
    duration: `${3.5 + Math.random() * 3}s`,
    size: `${10 + Math.random() * 12}px`,
    type: i % 2 === 0 ? 'heart' : 'spark',
  }));

  const renderCandle = (key, extraClass = '') => (
    <div key={key} className={`candle ${extraClass}`}>
      {candlesLit && <span className="candle-halo" aria-hidden="true" />}
      <div className={`flame ${candlesLit ? 'lit' : 'extinguished'}`}>
        <span className="flame-core" />
      </div>
      <div className="wick" />
      <div className="wax" />
      <div className="candle-foot" />
    </div>
  );

  return (
    <div className={`cake-overlay ${candlesLit ? 'glow-active' : ''} ${candlesLit ? 'lit-focus' : ''}`}>
      {/* Floating Hearts & Sparkles across the whole page */}
      <div className="particles-container">
        {particles.map((p) => (
          <span
            key={p.id}
            className={`particle ${p.type}`}
            style={{
              left: p.left,
              animationDelay: p.delay,
              animationDuration: p.duration,
              fontSize: p.type === 'heart' ? p.size : undefined,
              width: p.type === 'spark' ? '7px' : undefined,
              height: p.type === 'spark' ? '7px' : undefined,
            }}
          >
            {p.type === 'heart' ? '♥' : ''}
          </span>
        ))}
      </div>

      <div className={`cake-heading ${candlesLit ? 'dimmed' : ''}`}>
        <p className="cake-kicker">✦ Make a wish ✦</p>
        <h2 className="cake-title">A little cake, just for you</h2>
      </div>

      {/* Main Cake Stage */}
      <div className={`cake-wrapper ${candlesLit ? 'glow-active lit-highlight' : ''}`}>
        {/* Ambient Warm Glow */}
        <div className="warm-glow" />
        <span className="cake-glint glint-one" aria-hidden="true">✦</span>
        <span className="cake-glint glint-two" aria-hidden="true">✦</span>
        <span className="cake-glint glint-three" aria-hidden="true">✧</span>

        {/* 3-Tier Cake */}
        <div className="cake">
          {/* Top Tier Candles (5) */}
          <div className="candles-row top-candles">
            {[0, 1, 2, 3, 4].map((idx) => renderCandle(idx, idx === 2 ? 'center-candle' : ''))}
          </div>
          <div className="top-tier-rim" />

          {/* Tier 1 (Top) */}
          <div className="tier tier-top">
            <div className="tier-shine" />
            <div className="icing-drips">
              <i /><i /><i /><i /><i />
            </div>
            <div className="sprinkles">
              <i /><i /><i /><i /><i />
            </div>
            <div className="frosting-swags">
              <span /><span /><span />
            </div>
            <div className="pearl-row">
              <i /><i /><i /><i /><i /><i /><i />
            </div>
            <div className="scallop-border" />
          </div>

          {/* Middle Tier Side Candles (2) */}
          <div className="candles-row mid-candles">
            {renderCandle('mid-left', 'side-candle left')}
            {renderCandle('mid-right', 'side-candle right')}
          </div>

          {/* Tier 2 (Middle) */}
          <div className="tier tier-mid">
            <div className="tier-shine" />
            <div className="ribbon-band">
              <span className="ribbon-bow" />
            </div>
            <div className="sprinkles">
              <i /><i /><i /><i /><i /><i />
            </div>
            <div className="frosting-swags">
              <span /><span /><span /><span />
            </div>
            <div className="pearl-row">
              <i /><i /><i /><i /><i /><i /><i /><i /><i />
            </div>
            <div className="scallop-border" />
          </div>

          {/* Bottom Tier Side Candles (2) */}
          <div className="candles-row bot-candles">
            {renderCandle('bot-left', 'side-candle left')}
            {renderCandle('bot-right', 'side-candle right')}
          </div>

          {/* Tier 3 (Bottom) */}
          <div className="tier tier-bot">
            <div className="berry-drip left" />
            <div className="berry-drip right" />
            <div className="tier-shine" />
            <div className="sprinkles">
              <i /><i /><i /><i /><i /><i /><i />
            </div>
            <div className="frosting-swags">
              <span /><span /><span /><span /><span />
            </div>
            <div className="rosette-row">
              <i /><i /><i /><i /><i /><i /><i />
            </div>
            <div className="scallop-border" />
          </div>

          {/* Cake Stand */}
          <div className="cake-stand">
            <div className="stand-plate" />
            <div className="stand-rim" />
            <div className="stand-stem" />
            <div className="stand-base" />
          </div>
        </div>

        {/* Toggle Button */}
        <button
          type="button"
          className="action-btn"
          onClick={() => {
            setCandlesLit((lit) => {
              const next = !lit;
              if (next) setHasLit(true);
              onLitChange?.(next);
              return next;
            });
          }}
        >
          <span className="action-btn-glow" aria-hidden="true" />
          {candlesLit
            ? 'Blow Out Candles 🎂'
            : hasLit
              ? 'Relight Candles ✨'
              : 'Light the Candles ✨'}
        </button>
      </div>
    </div>
  );
};

export default BirthdayCake;
