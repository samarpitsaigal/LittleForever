import { useState } from 'react';
import './BirthdayCake.css';

const CAKE_THEMES = {
  chocolate: {
    label: 'Chocolate Bliss',
    kicker: 'rich & sweet',
    tierTop: 'radial-gradient(circle at 28% 22%, rgba(255,236,214,0.42), transparent 52%), linear-gradient(180deg, #8a5636 0%, #6a3b24 42%, #4d2918 100%)',
    tierMid: 'radial-gradient(circle at 28% 20%, rgba(255,236,214,0.34), transparent 55%), linear-gradient(180deg, #7a472c 0%, #5d331e 45%, #452313 100%)',
    tierBot: 'radial-gradient(circle at 24% 18%, rgba(255,236,214,0.28), transparent 55%), linear-gradient(180deg, #6a3d26 0%, #512d1a 40%, #3e2012 75%, #2f170d 100%)',
    frosting: '#f6e7d7',
    frostingAlt: '#e7cdb3',
    drip: 'linear-gradient(180deg, #5b331d 0%, #3f2112 60%, #2a140b 100%)',
    ribbon: 'linear-gradient(180deg, #f6d7a8 0%, #e0a75d 55%, #bf7a3f 100%)',
    bow: '#efc27a',
    pearlA: '#fff7ea',
    pearlB: '#f2d6a8',
    pearlC: '#cf8f4a',
    accentShadow: 'rgba(58, 30, 16, 0.35)',
    candleStripe: '#d89b52',
    centerStripe: '#f2cf8f',
    sprinkleA: '#ffd98a',
    sprinkleB: '#ffbf7a',
    sprinkleC: '#fff2cf',
  },
  strawberry: {
    label: 'Strawberry Dream',
    kicker: 'sweet & pink',
    tierTop: 'radial-gradient(circle at 25% 20%, rgba(255, 255, 255, 0.65), transparent 55%), linear-gradient(180deg, #fff2f5 0%, #fbd7e0 45%, #f2b8c8 100%)',
    tierMid: 'radial-gradient(circle at 25% 20%, rgba(255, 255, 255, 0.55), transparent 55%), linear-gradient(180deg, #ffeef2 0%, #f8ccd8 42%, #f2b3c6 100%)',
    tierBot: 'radial-gradient(circle at 22% 18%, rgba(255, 255, 255, 0.55), transparent 55%), linear-gradient(180deg, #fff0f2 0%, #f9d5c8 38%, #efb6c1 72%, #e29dad 100%)',
    frosting: '#fffdf9',
    frostingAlt: '#fff0e2',
    drip: 'linear-gradient(180deg, #d94f72 0%, #c81e4c 65%, #a61731 100%)',
    ribbon: 'linear-gradient(180deg, #f08aa7 0%, #e05f86 55%, #c83f67 100%)',
    bow: '#ee7ea0',
    pearlA: '#fffdf9',
    pearlB: '#f3d9b2',
    pearlC: '#d6a878',
    accentShadow: 'rgba(150, 60, 85, 0.25)',
    candleStripe: '#e87a99',
    centerStripe: '#e8b07a',
    sprinkleA: '#ff8fb0',
    sprinkleB: '#ffd1a1',
    sprinkleC: '#ffffff',
  },
  vanilla: {
    label: 'Vanilla Sprinkle',
    kicker: 'light & happy',
    tierTop: 'radial-gradient(circle at 25% 20%, rgba(255,255,255,0.75), transparent 55%), linear-gradient(180deg, #fffaf0 0%, #f7ebc8 45%, #efd89f 100%)',
    tierMid: 'radial-gradient(circle at 25% 20%, rgba(255,255,255,0.65), transparent 55%), linear-gradient(180deg, #fffdf3 0%, #f6e7b8 42%, #ecd38d 100%)',
    tierBot: 'radial-gradient(circle at 22% 18%, rgba(255,255,255,0.65), transparent 55%), linear-gradient(180deg, #fff9e8 0%, #f8e6b8 38%, #efda98 72%, #e4c97f 100%)',
    frosting: '#fffdf8',
    frostingAlt: '#fff6dc',
    drip: 'linear-gradient(180deg, #f2c86d 0%, #e3a93f 65%, #c8872f 100%)',
    ribbon: 'linear-gradient(180deg, #9ad7c4 0%, #6ab89a 55%, #4e9d80 100%)',
    bow: '#7bc8ad',
    pearlA: '#fffdf9',
    pearlB: '#f6e3a8',
    pearlC: '#d8b86a',
    accentShadow: 'rgba(150, 120, 60, 0.22)',
    candleStripe: '#7ecbab',
    centerStripe: '#f2c86d',
    sprinkleA: '#ff9aa9',
    sprinkleB: '#7fd0b2',
    sprinkleC: '#8ecbff',
  },
};

const normalizeVariant = (value = '') => {
  const v = String(value || '').trim().toLowerCase();
  if (!v) return '';
  if (v.includes('choco')) return 'chocolate';
  if (v.includes('straw')) return 'strawberry';
  if (v.includes('vanilla')) return 'vanilla';
  if (CAKE_THEMES[v]) return v;
  return '';
};

const resolveCakeVariant = (cake, variant, cakeName) => {
  const candidates = [
    variant,
    cakeName,
    cake?.id,
    cake?.cakeId,
    cake?.value,
    cake?.type,
    cake?.flavor,
    cake?.flavour,
    cake?.name,
    cake?.label,
  ];
  for (const c of candidates) {
    const resolved = normalizeVariant(c);
    if (resolved) return resolved;
  }
  return 'strawberry';
};

const BirthdayCake = ({ onLitChange, variant = 'strawberry', cakeName, cake = null }) => {
  const [candlesLit, setCandlesLit] = useState(false);
  const [hasLit, setHasLit] = useState(false);
  const resolvedVariant = resolveCakeVariant(cake, variant, cakeName);
  const theme = CAKE_THEMES[resolvedVariant] || CAKE_THEMES.strawberry;
  const displayName = cake?.name || cakeName || theme.label;

  const particles = Array.from({ length: 24 }, (_, i) => ({
    id: i,
    left: `${4 + Math.random() * 92}%`,
    delay: `${Math.random() * 4}s`,
    duration: `${3.5 + Math.random() * 3}s`,
    size: `${10 + Math.random() * 12}px`,
    type: i % 2 === 0 ? 'heart' : 'spark',
  }));

  const renderCandle = (key, extraClass = '', isCenter = false) => (
    <div key={key} className={`candle ${extraClass}`}>
      {candlesLit && <span className="candle-halo" aria-hidden="true" />}
      <div className={`flame ${candlesLit ? 'lit' : 'extinguished'}`}>
        <span className="flame-core" />
      </div>
      <div className="wick" />
      <div
        className="wax"
        style={{
          background: `repeating-linear-gradient(-45deg, #fff8ee 0px, #fff8ee 6px, ${isCenter ? theme.centerStripe : theme.candleStripe} 6px, ${isCenter ? theme.centerStripe : theme.candleStripe} 12px)`,
        }}
      />
      <div className="candle-foot" />
    </div>
  );

  return (
    <div
      className={`cake-overlay ${candlesLit ? 'glow-active' : ''} ${candlesLit ? 'lit-focus' : ''}`}
      data-cake-variant={resolvedVariant}
      style={{
        '--cake-tier-top': theme.tierTop,
        '--cake-tier-mid': theme.tierMid,
        '--cake-tier-bot': theme.tierBot,
        '--cake-frosting': theme.frosting,
        '--cake-frosting-alt': theme.frostingAlt,
        '--cake-drip': theme.drip,
        '--cake-ribbon': theme.ribbon,
        '--cake-bow': theme.bow,
        '--cake-pearl-a': theme.pearlA,
        '--cake-pearl-b': theme.pearlB,
        '--cake-pearl-c': theme.pearlC,
        '--cake-accent-shadow': theme.accentShadow,
        '--cake-sprinkle-a': theme.sprinkleA,
        '--cake-sprinkle-b': theme.sprinkleB,
        '--cake-sprinkle-c': theme.sprinkleC,
      }}
    >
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
        <h2 className="cake-title">A little {resolvedVariant} cake, just for you</h2>
        <p className="cake-flavor-note">{displayName}</p>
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
            {[0, 1, 2, 3, 4].map((idx) => renderCandle(idx, idx === 2 ? 'center-candle' : '', idx === 2))}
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
