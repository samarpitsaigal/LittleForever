import { useState, useRef, useEffect } from "react";
import { motion, useMotionValue, useTransform, AnimatePresence } from "framer-motion";

export default function KeyToHeartUnlock({ onUnlock }) {
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [progress, setProgress] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [maxDrag, setMaxDrag] = useState(280);

  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const trackRef = useRef(null);
  const keyAnchorRef = useRef(null);
  const lockAnchorRef = useRef(null);
  const dragKeyRef = useRef(null);
  const requestRef = useRef(null);
  const particlesRef = useRef([]);
  const petalsRef = useRef([]);
  const heartsRef = useRef([]);
  const waveTimeRef = useRef(0);
  const progressRef = useRef(0);
  const unlockedRef = useRef(false);
  const maxDragRef = useRef(280);

  const dragX = useMotionValue(0);
  const keyRotate = useTransform(dragX, [0, 70], [-90, 0]);

  useEffect(() => {
    maxDragRef.current = maxDrag;
  }, [maxDrag]);

  useEffect(() => {
    const measure = () => {
      const track = trackRef.current;
      const keyEl = keyAnchorRef.current;
      const lockEl = lockAnchorRef.current;
      if (!track || !keyEl || !lockEl) return;
      const t = track.getBoundingClientRect();
      const k = keyEl.getBoundingClientRect();
      const l = lockEl.getBoundingClientRect();
      // Move key so its tip goes into the lock body (slightly inside), not past it.
      const keyStart = k.left - t.left;
      const lockTarget = l.left - t.left + l.width * 0.18;
      const d = Math.max(140, lockTarget - keyStart);
      setMaxDrag(d);
      maxDragRef.current = d;
    };

    measure();
    const raf = window.requestAnimationFrame(measure);
    window.addEventListener("resize", measure);
    let ro;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(measure);
      if (trackRef.current) ro.observe(trackRef.current);
    }
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("resize", measure);
      if (ro) ro.disconnect();
    };
  }, []);

  useEffect(() => {
    const triggerUnlockBurst = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const lockEl = lockAnchorRef.current;
      const rect = lockEl?.getBoundingClientRect();
      const cx = rect ? rect.left + rect.width * 0.5 : canvas.width * 0.75;
      const cy = rect ? rect.top + rect.height * 0.5 : canvas.height / 2;
      for (let i = 0; i < 240; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 16 + 4;
        particlesRef.current.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 1,
          size: Math.random() * 5 + 1.5,
          color: Math.random() > 0.45 ? "#ffdf9e" : "#ff9eb5",
          type: Math.random() > 0.65 ? "star" : "dot",
        });
      }
    };

    const unsubscribe = dragX.on("change", (v) => {
      const limit = Math.max(maxDragRef.current, 1);
      const clamped = Math.max(0, Math.min(100, Math.round((v / limit) * 100)));
      setProgress(clamped);
      progressRef.current = clamped;
      if (clamped >= 96 && !unlockedRef.current) {
        unlockedRef.current = true;
        setIsUnlocked(true);
        triggerUnlockBurst();
        setTimeout(() => {
          if (onUnlock) onUnlock();
        }, 1400);
      }
    });
    return () => unsubscribe();
  }, [dragX, onUnlock]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    petalsRef.current = Array.from({ length: 22 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      size: Math.random() * 9 + 6,
      vx: (Math.random() - 0.5) * 0.9,
      vy: Math.random() * 0.6 + 0.2,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.03,
      opacity: Math.random() * 0.55 + 0.25,
    }));

    heartsRef.current = Array.from({ length: 16 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      size: Math.random() * 12 + 7,
      vy: -(Math.random() * 0.35 + 0.12),
      opacity: Math.random() * 0.3 + 0.1,
    }));

    const drawStar = (x, y, r, color, alpha) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.shadowBlur = 14;
      ctx.shadowColor = color;
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(r * 0.18, r * 0.18, 0, r);
        ctx.quadraticCurveTo(-r * 0.18, r * 0.18, 0, 0);
      }
      ctx.fill();
      ctx.restore();
    };

    const drawPetal = (p) => {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.globalAlpha = p.opacity;
      const grad = ctx.createRadialGradient(0, 0, 1, 0, 0, p.size);
      grad.addColorStop(0, "#ffb3c6");
      grad.addColorStop(1, "#a41645");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, -p.size);
      ctx.bezierCurveTo(p.size, -p.size * 0.6, p.size * 0.8, p.size, 0, p.size);
      ctx.bezierCurveTo(-p.size * 0.8, p.size, -p.size, -p.size * 0.6, 0, -p.size);
      ctx.fill();
      ctx.restore();
    };

    const drawMiniHeart = (h) => {
      ctx.save();
      ctx.translate(h.x, h.y);
      ctx.globalAlpha = h.opacity;
      ctx.fillStyle = "#f7b2ad";
      ctx.beginPath();
      const s = h.size / 10;
      ctx.moveTo(0, 3 * s);
      ctx.bezierCurveTo(0, 0, -5 * s, 0, -5 * s, 3 * s);
      ctx.bezierCurveTo(-5 * s, 6 * s, 0, 8.5 * s, 0, 10 * s);
      ctx.bezierCurveTo(0, 8.5 * s, 5 * s, 6 * s, 5 * s, 3 * s);
      ctx.bezierCurveTo(5 * s, 0, 0, 0, 0, 3 * s);
      ctx.fill();
      ctx.restore();
    };

    const drawMagicWaves = (w, h, time) => {
      const pNorm = progressRef.current / 100;
      const cy = h * 0.52;
      // Slower, smoother pulse for a gentle breathing feel.
      const pulse = 1 + Math.sin(time * 0.018) * 0.06 + pNorm * 0.35;
      const waves = [
        { amp: (30 + pNorm * 28) * pulse, freq: 0.0085, speed: 0.022, width: 3.4, color: "rgba(255, 232, 185, 0.82)", blur: 28, phase: 0 },
        { amp: (22 + pNorm * 20) * pulse, freq: 0.012, speed: -0.017, width: 2.4, color: "rgba(255, 170, 196, 0.72)", blur: 22, phase: 1.1 },
        { amp: (38 + pNorm * 26) * pulse, freq: 0.0062, speed: 0.014, width: 1.8, color: "rgba(255, 210, 140, 0.55)", blur: 18, phase: 2.2 },
        { amp: (16 + pNorm * 18) * pulse, freq: 0.016, speed: 0.026, width: 1.4, color: "rgba(255, 190, 215, 0.45)", blur: 14, phase: 0.6 },
        { amp: (46 + pNorm * 22) * pulse, freq: 0.0045, speed: -0.012, width: 1.1, color: "rgba(255, 245, 220, 0.35)", blur: 12, phase: 1.8 },
      ];

      // soft energy field
      const g = ctx.createLinearGradient(0, cy - 140, 0, cy + 140);
      g.addColorStop(0, "rgba(255, 180, 200, 0)");
      g.addColorStop(0.5, `rgba(255, 190, 170, ${0.05 + pNorm * 0.08})`);
      g.addColorStop(1, "rgba(255, 180, 200, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, cy - 160, w, 320);

      waves.forEach((cfg) => {
        ctx.save();
        ctx.beginPath();
        ctx.strokeStyle = cfg.color;
        ctx.lineWidth = cfg.width;
        ctx.shadowBlur = cfg.blur;
        ctx.shadowColor = cfg.color;
        ctx.globalAlpha = 0.95;
        for (let x = -10; x <= w + 10; x += 3) {
          const y =
            cy +
            Math.sin(x * cfg.freq + time * cfg.speed + cfg.phase) * cfg.amp +
            Math.cos(x * (cfg.freq * 0.65) - time * (cfg.speed * 0.7) + cfg.phase) * (cfg.amp * 0.45) +
            Math.sin(x * 0.002 + time * 0.008) * (10 + pNorm * 14);
          if (x === -10) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // echo line
        ctx.beginPath();
        ctx.globalAlpha = 0.28;
        ctx.lineWidth = Math.max(1, cfg.width * 0.55);
        for (let x = -10; x <= w + 10; x += 4) {
          const y =
            cy +
            18 +
            Math.sin(x * cfg.freq + time * cfg.speed + cfg.phase + 0.8) * (cfg.amp * 0.72) +
            Math.cos(x * (cfg.freq * 0.7) - time * (cfg.speed * 0.6)) * (cfg.amp * 0.25);
          if (x === -10) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.restore();
      });

      // sparkles riding waves (slower drift for a smooth feel)
      const sparkleCount = 18;
      for (let i = 0; i < sparkleCount; i++) {
        const x = ((time * 0.9 + i * (w / sparkleCount)) % (w + 40)) - 20;
        const y =
          cy +
          Math.sin(x * 0.01 + time * 0.025 + i) * (26 + pNorm * 30) +
          Math.cos(x * 0.02 - time * 0.018) * 10;
        drawStar(x, y, 2.2 + (i % 3) * 0.8, i % 2 ? "#ffe8b5" : "#ffc1d1", 0.25 + pNorm * 0.35);
      }

      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;
    };
    const animate = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      waveTimeRef.current += 1;
      const t = waveTimeRef.current;

      heartsRef.current.forEach((ht) => {
        ht.y += ht.vy - progressRef.current * 0.0015;
        ht.x += Math.sin(t * 0.01 + ht.y * 0.01) * 0.2;
        if (ht.y < -30) {
          ht.y = h + 30;
          ht.x = Math.random() * w;
        }
        drawMiniHeart(ht);
      });

      drawMagicWaves(w, h, t);

      petalsRef.current.forEach((p) => {
        p.x += p.vx + Math.sin(t * 0.01 + p.y * 0.02) * 0.25;
        p.y += p.vy;
        p.angle += p.spin;
        if (p.y > h + 30) {
          p.y = -20;
          p.x = Math.random() * w;
        }
        if (p.x > w + 30) p.x = -30;
        if (p.x < -30) p.x = w + 30;
        drawPetal(p);
      });

      // key trail / magic emission based on actual key position
      const keyEl = dragKeyRef.current;
      const keyRect = keyEl?.getBoundingClientRect();
      const keyTipX = keyRect ? keyRect.left + keyRect.width * 0.82 : w * 0.35;
      const keyTipY = keyRect ? keyRect.top + keyRect.height * 0.52 : h * 0.52;
      const keyCenterX = keyRect ? keyRect.left + keyRect.width * 0.45 : keyTipX - 30;
      const keyCenterY = keyRect ? keyRect.top + keyRect.height * 0.5 : keyTipY;
      const nearLock = progressRef.current > 55;
      const veryNear = progressRef.current > 82;

      if (!unlockedRef.current) {
        // soft trail from key body
        const trailCount = nearLock ? 3 : 1;
        for (let n = 0; n < trailCount; n++) {
          if (Math.random() > (nearLock ? 0.15 : 0.45)) {
            particlesRef.current.push({
              x: keyCenterX + (Math.random() - 0.5) * 26,
              y: keyCenterY + (Math.random() - 0.5) * 20,
              vx: -Math.random() * 2.6 - 0.4,
              vy: (Math.random() - 0.5) * 1.6,
              life: 1,
              size: Math.random() * 3.2 + 0.8,
              color: Math.random() > 0.4 ? "#ffe4a8" : "#ffb3c6",
              type: Math.random() > 0.6 ? "star" : "dot",
            });
          }
        }

        // magic emission from key tip when moving/near lock
        if (progressRef.current > 5) {
          const emitCount = veryNear ? 6 : nearLock ? 4 : 2;
          for (let n = 0; n < emitCount; n++) {
            if (Math.random() > (veryNear ? 0.05 : nearLock ? 0.2 : 0.55)) {
              const spread = veryNear ? 1.8 : nearLock ? 1.2 : 0.7;
              particlesRef.current.push({
                x: keyTipX + (Math.random() - 0.5) * 10,
                y: keyTipY + (Math.random() - 0.5) * 10,
                vx: (Math.random() * 2.8 + 0.8) * spread,
                vy: (Math.random() - 0.5) * 2.4 * spread,
                life: 1,
                size: Math.random() * 4.2 + 1.2,
                color: Math.random() > 0.35 ? "#ffe7a8" : "#ffbfd0",
                type: Math.random() > 0.45 ? "star" : "dot",
              });
            }
          }
        }

        // little burst rings near lock
        if (veryNear && Math.random() > 0.82) {
          particlesRef.current.push({
            x: keyTipX + 8,
            y: keyTipY,
            vx: 1.5,
            vy: (Math.random() - 0.5) * 0.8,
            life: 0.9,
            size: 7 + Math.random() * 5,
            color: "#fff0c8",
            type: "ring",
          });
        }
      }

      // ambient sparkles
      if (Math.random() > 0.55) {
        particlesRef.current.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.5,
          vy: -(Math.random() * 0.6 + 0.1),
          life: 1,
          size: Math.random() * 2.6 + 0.8,
          color: Math.random() > 0.5 ? "#ffe4a8" : "#ffd1dc",
          type: Math.random() > 0.7 ? "star" : "dot",
        });
      }

      // lock aura + emission (responds when key is near)
      if (!unlockedRef.current) {
        const lockEl = lockAnchorRef.current;
        const lr = lockEl?.getBoundingClientRect();
        if (lr) {
          const lockCx = lr.left + lr.width * 0.5;
          const lockCy = lr.top + lr.height * 0.52;

          // ambient aura around lock
          if (Math.random() > (nearLock ? 0.2 : 0.55)) {
            const a = Math.random() * Math.PI * 2;
            const rad = 24 + Math.random() * 28;
            particlesRef.current.push({
              x: lockCx + Math.cos(a) * rad,
              y: lockCy + Math.sin(a) * rad * 0.9,
              vx: Math.cos(a) * (nearLock ? 0.9 : 0.35),
              vy: Math.sin(a) * 0.5 - 0.25,
              life: 0.95,
              size: Math.random() * 2.8 + 1,
              color: veryNear ? "#ffe9a8" : nearLock ? "#ffd0da" : "#ffc0cf",
              type: Math.random() > 0.5 ? "star" : "dot",
            });
          }

          // emission from lock keyhole toward key when near
          if (nearLock) {
            const emitCount = veryNear ? 5 : 3;
            for (let n = 0; n < emitCount; n++) {
              if (Math.random() > (veryNear ? 0.08 : 0.28)) {
                particlesRef.current.push({
                  x: lockCx - 10 + (Math.random() - 0.5) * 10,
                  y: lockCy + 8 + (Math.random() - 0.5) * 12,
                  vx: -(Math.random() * 3.2 + 1.2),
                  vy: (Math.random() - 0.5) * 2.2,
                  life: 1,
                  size: Math.random() * 4 + 1.1,
                  color: Math.random() > 0.4 ? "#ffe8b0" : "#ffbfd0",
                  type: Math.random() > 0.45 ? "star" : "dot",
                });
              }
            }
          }

          // pulse ring from lock when very near
          if (veryNear && Math.random() > 0.84) {
            particlesRef.current.push({
              x: lockCx,
              y: lockCy + 4,
              vx: 0,
              vy: -0.2,
              life: 0.9,
              size: 10 + Math.random() * 6,
              color: "#ffe7b8",
              type: "ring",
            });
          }
        }
      }

      for (let idx = particlesRef.current.length - 1; idx >= 0; idx--) {
        const p = particlesRef.current[idx];
        p.x += p.vx + Math.sin(t * 0.03 + idx) * 0.15;
        p.y += p.vy + Math.cos(t * 0.02 + idx) * 0.08;
        p.life -= unlockedRef.current ? 0.01 : 0.016;
        const alpha = Math.max(p.life, 0);
        if (p.type === "star") {
          drawStar(p.x, p.y, p.size * 2.4, p.color, alpha);
        } else if (p.type === "ring") {
          ctx.save();
          ctx.globalAlpha = alpha * 0.7;
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 1.5;
          ctx.shadowBlur = 16;
          ctx.shadowColor = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (1.3 - p.life * 0.3), 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        } else {
          ctx.globalAlpha = alpha;
          ctx.fillStyle = p.color;
          ctx.shadowBlur = 14;
          ctx.shadowColor = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        if (p.life <= 0) particlesRef.current.splice(idx, 1);
      }
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;

      requestRef.current = requestAnimationFrame(animate);
    };
    animate();

    return () => {
      window.removeEventListener("resize", resize);
      cancelAnimationFrame(requestRef.current);
    };
  }, []);

  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progress / 100) * circumference;
  return (
    <motion.div
      ref={containerRef}
      className="fixed inset-0 z-[100] overflow-hidden flex flex-col items-center justify-center select-none touch-none"
      style={{
        background:
          "radial-gradient(circle at 75% 42%, #6d2842 0%, #3d1226 42%, #1d0713 100%)",
      }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
    >
      <canvas ref={canvasRef} className="absolute inset-0 pointer-events-none z-10" />

      <svg
        className="pointer-events-none absolute bottom-0 left-0 w-36 h-36 sm:w-44 sm:h-44 opacity-50 z-10"
        viewBox="0 0 180 180"
        fill="none"
      >
        <path d="M10 170 Q40 120 90 150 T165 160" stroke="#c98895" strokeWidth="1.5" />
        <path d="M18 170 Q15 110 45 70 T30 15" stroke="#c98895" strokeWidth="1.5" />
        <circle cx="48" cy="142" r="14" fill="#8e3b52" opacity="0.8" />
        <circle cx="48" cy="142" r="8" fill="#c76e83" />
        <circle cx="28" cy="112" r="9" fill="#9e455c" />
        <circle cx="80" cy="154" r="8" fill="#a84e65" />
      </svg>

      <svg
        className="pointer-events-none absolute bottom-0 right-0 w-36 h-36 sm:w-44 sm:h-44 opacity-50 z-10 -scale-x-100"
        viewBox="0 0 180 180"
        fill="none"
      >
        <path d="M10 170 Q40 120 90 150 T165 160" stroke="#c98895" strokeWidth="1.5" />
        <path d="M18 170 Q15 110 45 70 T30 15" stroke="#c98895" strokeWidth="1.5" />
        <circle cx="48" cy="142" r="14" fill="#8e3b52" opacity="0.8" />
        <circle cx="48" cy="142" r="8" fill="#c76e83" />
        <circle cx="28" cy="112" r="9" fill="#9e455c" />
        <circle cx="80" cy="154" r="8" fill="#a84e65" />
      </svg>

      <AnimatePresence>
        {isUnlocked && (
          <motion.div
            initial={{ scale: 0, opacity: 1 }}
            animate={{ scale: 45, opacity: 0 }}
            transition={{ duration: 1.45, ease: "easeOut" }}
            className="absolute z-40 w-32 h-32 rounded-full pointer-events-none"
            style={{
              background:
                "radial-gradient(circle, #fff8eb 0%, #ffe0a3 28%, #ff9eb5 62%, #5e1a36 88%, transparent 100%)",
            }}
          />
        )}
      </AnimatePresence>

      <motion.div
        animate={isUnlocked ? { opacity: 0, y: -20 } : { opacity: 1, y: 0 }}
        className="relative z-20 text-center mb-8 sm:mb-14 px-4"
      >
        <h1
          className="text-3xl sm:text-5xl md:text-6xl font-medium tracking-wide"
          style={{
            fontFamily: "'Playfair Display', Georgia, serif",
            color: "#fbe0bd",
            textShadow: "0 2px 24px rgba(255, 200, 150, 0.38)",
          }}
        >
          The Key to My Apology
        </h1>
        <p
          className="text-lg sm:text-2xl mt-2 italic tracking-wide"
          style={{
            fontFamily: "'Playfair Display', Georgia, serif",
            color: "#f3b5c4",
          }}
        >
          Unlock My Heart to Hear Me Out
        </p>
      </motion.div>

      <motion.div
        ref={trackRef}
        animate={isUnlocked ? { scale: 1.08, opacity: 0 } : { scale: 1, opacity: 1 }}
        transition={{ duration: 0.45 }}
        className="relative z-20 flex items-center justify-between w-[96vw] max-w-[860px] h-44 sm:h-48 px-1 sm:px-10"
      >
        {/* left anchor */}
        <div ref={keyAnchorRef} className="relative flex flex-col items-center w-[96px] sm:w-[120px]">
          <div className="w-20 h-20 sm:w-24 sm:h-24 flex items-center justify-center opacity-25 pointer-events-none">
            <svg viewBox="0 0 120 120" className="w-16 h-16 sm:w-20 sm:h-20 -rotate-90 drop-shadow-[0_0_18px_rgba(255,210,160,0.6)]">
              <circle cx="30" cy="60" r="18" fill="none" stroke="#ffdfaa" strokeWidth="5" />
              <circle cx="30" cy="60" r="9" fill="none" stroke="#ffb3c6" strokeWidth="2.5" />
              <rect x="48" y="56" width="52" height="8" rx="4" fill="#ffdfaa" />
              <rect x="82" y="64" width="6" height="14" rx="2" fill="#ffdfaa" />
              <rect x="92" y="64" width="6" height="10" rx="2" fill="#ffdfaa" />
            </svg>
          </div>
          <span
            className="text-xs italic mt-1 tracking-wide"
            style={{ fontFamily: "'Playfair Display', Georgia, serif", color: "#e8c4c9" }}
          >
            The Key
          </span>
        </div>

        {/* draggable key */}
        <motion.div
          ref={dragKeyRef}
          drag={isUnlocked ? false : "x"}
          dragConstraints={{ left: 0, right: maxDrag }}
          dragElastic={0.02}
          dragMomentum={false}
          onDragStart={() => setIsDragging(true)}
          onDragEnd={() => setIsDragging(false)}
          style={{ x: dragX }}
          className="absolute left-1 sm:left-2 top-1/2 -translate-y-1/2 z-30 cursor-grab active:cursor-grabbing flex items-center justify-center w-28 sm:w-32 h-24"
          whileTap={isUnlocked ? undefined : { scale: 0.98 }}
          animate={isUnlocked ? { y: [0, -2, 0], filter: "drop-shadow(0 0 24px rgba(255,225,160,0.9))" } : isDragging ? { y: [0, -1.5, 0, 1.5, 0] } : { y: [0, -3, 0, 2, 0] }}
          transition={isUnlocked ? { duration: 0.4 } : isDragging ? { duration: 0.25, repeat: Infinity, ease: "easeInOut" } : { duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
        >
          {/* progress bubble */}
          <AnimatePresence>
            {(progress > 0 || isDragging) && !isUnlocked && (
              <motion.div
                initial={{ opacity: 0, scale: 0.7, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.7 }}
                className="absolute -top-16 flex items-center justify-center w-20 h-20 pointer-events-none"
              >
                <svg className="w-20 h-20 -rotate-90 drop-shadow-[0_0_12px_rgba(255,220,160,0.7)]">
                  <circle
                    cx="40"
                    cy="40"
                    r={radius}
                    stroke="rgba(255, 224, 178, 0.2)"
                    strokeWidth="3.5"
                    fill="rgba(35, 10, 22, 0.65)"
                  />
                  <motion.circle
                    cx="40"
                    cy="40"
                    r={radius}
                    stroke="#ffe0a8"
                    strokeWidth="3.5"
                    fill="transparent"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute flex flex-col items-center justify-center leading-none">
                  <span className="text-sm font-bold text-amber-100">{progress}%</span>
                  <span className="text-[9px] text-pink-200/90 mt-0.5">
                    {progress >= 95 ? "Open!" : "In Place"}
                  </span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* key glow intensifies near lock */}
          <motion.div
            className="absolute inset-0 rounded-full pointer-events-none"
            animate={{
              boxShadow:
                progress > 70
                  ? [
                      "0 0 18px rgba(255,215,150,0.25)",
                      "0 0 55px rgba(255,215,150,0.7)",
                      "0 0 18px rgba(255,215,150,0.25)",
                    ]
                  : progress > 30
                  ? "0 0 20px rgba(255,215,150,0.22)"
                  : "0 0 0px rgba(255,215,150,0)",
              scale: progress > 80 ? [1, 1.12, 1] : progress > 40 ? [1, 1.04, 1] : 1,
            }}
            transition={{ duration: progress > 80 ? 0.55 : 1.2, repeat: progress > 30 && !isUnlocked ? Infinity : 0 }}
          />

          {/* magic beam from key tip toward lock */}
          <motion.div
            className="pointer-events-none absolute right-[-10px] top-1/2 h-[12px] -translate-y-1/2 rounded-full"
            style={{
              width: `${34 + progress * 1.0}px`,
              background: "linear-gradient(90deg, rgba(255,244,210,0.0) 0%, rgba(255,236,170,0.95) 35%, rgba(255,190,210,0.75) 65%, rgba(255,180,200,0.0) 100%)",
              filter: "blur(1px)",
              transformOrigin: "left center",
            }}
            animate={{
              opacity: progress > 8 ? [0.25, 0.95, 0.25] : 0,
              scaleY: progress > 75 ? [1, 2.2, 1] : progress > 35 ? [1, 1.5, 1] : [1, 1.2, 1],
              scaleX: progress > 75 ? [0.9, 1.1, 0.9] : 1,
            }}
            transition={{ duration: progress > 75 ? 0.28 : 0.7, repeat: progress > 8 && !isUnlocked ? Infinity : 0, ease: "easeInOut" }}
          />

          {/* visible spark emission from key tip */}
          <AnimatePresence>
            {progress > 8 && !isUnlocked && (
              <motion.div
                className="pointer-events-none absolute right-[-2px] top-1/2 -translate-y-1/2"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                {[...Array(6)].map((_, i) => (
                  <motion.span
                    key={i}
                    className="absolute rounded-full"
                    style={{
                      width: 4 + (i % 3) * 2,
                      height: 4 + (i % 3) * 2,
                      left: 0,
                      top: 0,
                      background: i % 2 ? "#ffe8a8" : "#ffc0d0",
                      boxShadow: `0 0 10px ${i % 2 ? "#ffe8a8" : "#ffc0d0"}`,
                    }}
                    animate={{
                      x: [0, 18 + i * 8, 34 + i * 10],
                      y: [0, (i % 2 === 0 ? -1 : 1) * (8 + i * 3), (i % 2 === 0 ? -1 : 1) * (14 + i * 4)],
                      opacity: [0, 1, 0],
                      scale: [0.4, 1.2, 0.2],
                    }}
                    transition={{
                      duration: 0.8 - Math.min(progress, 80) * 0.004,
                      repeat: Infinity,
                      delay: i * 0.12,
                      ease: "easeOut",
                    }}
                  />
                ))}
                {progress > 70 && (
                  <motion.span
                    className="absolute left-1 top-[-10px] h-5 w-5 rounded-full border border-[#ffe6a8]"
                    animate={{ scale: [0.4, 1.6], opacity: [0.8, 0] }}
                    transition={{ duration: 0.7, repeat: Infinity, ease: "easeOut" }}
                  />
                )}
              </motion.div>
            )}
          </AnimatePresence>

          <motion.svg
            style={{ rotate: keyRotate }}
            animate={{
              scale: 1 + progress * 0.0016 + (isDragging ? 0.03 : 0),
              filter: `drop-shadow(0 0 ${12 + progress * 0.45}px rgba(255,215,150,${0.6 + progress * 0.004})) drop-shadow(0 0 ${4 + progress * 0.15}px rgba(255,170,190,0.45))`,
            }}
            transition={{ type: "spring", stiffness: 220, damping: 18 }}
            viewBox="0 0 140 70"
            className="w-28 h-14 sm:w-32 sm:h-16"
          >
            <defs>
              <linearGradient id="keyGold" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#fff4d6" />
                <stop offset="45%" stopColor="#f5c694" />
                <stop offset="100%" stopColor="#d98994" />
              </linearGradient>
            </defs>
            <circle cx="28" cy="35" r="20" fill="none" stroke="url(#keyGold)" strokeWidth="5.5" />
            <circle cx="28" cy="35" r="11" fill="none" stroke="url(#keyGold)" strokeWidth="2.5" />
            <circle cx="28" cy="18" r="5" fill="none" stroke="url(#keyGold)" strokeWidth="3" />
            <circle cx="28" cy="52" r="5" fill="none" stroke="url(#keyGold)" strokeWidth="3" />
            <circle cx="11" cy="35" r="4.5" fill="url(#keyGold)" />
            <rect x="46" y="25" width="7" height="20" rx="3" fill="url(#keyGold)" />
            <rect x="52" y="30" width="74" height="10" rx="4" fill="url(#keyGold)" />
            <rect x="100" y="39" width="8" height="19" rx="2" fill="url(#keyGold)" />
            <rect x="112" y="39" width="7" height="13" rx="2" fill="url(#keyGold)" />
            <rect x="121" y="39" width="5" height="19" rx="2" fill="url(#keyGold)" />
          </motion.svg>
        </motion.div>
        {/* lock side */}
        <div ref={lockAnchorRef} className="relative z-40 flex flex-col items-center w-[96px] sm:w-[120px] mr-1 sm:mr-2">
          {/* aura behind lock */}
          <motion.div
            className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{ width: 150, height: 150, background: "radial-gradient(circle, rgba(255,214,170,0.35) 0%, rgba(255,150,180,0.18) 35%, rgba(255,150,180,0) 72%)" }}
            animate={
              isUnlocked
                ? { scale: [1, 1.6, 1.2], opacity: [0.4, 1, 0] }
                : progress > 70
                ? { scale: [1, 1.25, 1], opacity: [0.25, 0.7, 0.25] }
                : progress > 35
                ? { scale: [1, 1.1, 1], opacity: [0.15, 0.35, 0.15] }
                : { scale: 1, opacity: 0.12 }
            }
            transition={{ duration: isUnlocked ? 0.8 : 1.2, repeat: !isUnlocked && progress > 35 ? Infinity : 0, ease: "easeInOut" }}
          />

          {/* magic emission beam from lock toward key */}
          <motion.div
            className="pointer-events-none absolute left-[-18px] top-1/2 h-[12px] -translate-y-1/2 rounded-full"
            style={{
              width: `${26 + progress * 0.8}px`,
              background: "linear-gradient(270deg, rgba(255,244,210,0.0) 0%, rgba(255,236,170,0.95) 35%, rgba(255,190,210,0.75) 65%, rgba(255,180,200,0.0) 100%)",
              filter: "blur(1px)",
              transformOrigin: "right center",
            }}
            animate={{
              opacity: progress > 15 ? [0.2, 0.9, 0.2] : [0.05, 0.25, 0.05],
              scaleY: progress > 75 ? [1, 2.1, 1] : progress > 35 ? [1, 1.5, 1] : [1, 1.2, 1],
              scaleX: progress > 75 ? [0.9, 1.15, 0.9] : 1,
            }}
            transition={{ duration: progress > 75 ? 0.3 : 0.8, repeat: !isUnlocked ? Infinity : 0, ease: "easeInOut" }}
          />
          <motion.div
            animate={
              isUnlocked
                ? { scale: [1, 1.2, 1.05], rotate: [0, -3, 2, 0], filter: ["drop-shadow(0 0 20px #ff9eb5)", "drop-shadow(0 0 60px #ffe0a8)", "drop-shadow(0 0 30px #ffb7c8)"] }
                : progress > 80
                ? { scale: [1, 1.1, 1], rotate: [0, -1.5, 1.5, 0], filter: ["drop-shadow(0 0 22px #ff9eb5)", "drop-shadow(0 0 45px #ffe0a8)", "drop-shadow(0 0 22px #ff9eb5)"] }
                : progress > 45
                ? { scale: [1, 1.05, 1], rotate: [0, -0.8, 0.8, 0], filter: ["drop-shadow(0 0 14px #ff9eb5)", "drop-shadow(0 0 26px #ffd0a0)", "drop-shadow(0 0 14px #ff9eb5)"] }
                : { scale: [1, 1.015, 1], rotate: 0, filter: "drop-shadow(0 0 10px rgba(255,155,175,0.35))" }
            }
            transition={{ duration: progress > 80 ? 0.45 : progress > 45 ? 0.8 : 2.4, repeat: !isUnlocked ? Infinity : 0, ease: "easeInOut" }}
            className="relative w-24 h-24 sm:w-28 sm:h-28 flex items-center justify-center"
          >
            <svg
              viewBox="0 0 120 130"
              className="w-24 h-24 sm:w-28 sm:h-28"
            >
              <defs>
                <linearGradient id="lockRose" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#ffe5d9" />
                  <stop offset="50%" stopColor="#f4a6b5" />
                  <stop offset="100%" stopColor="#b54b68" />
                </linearGradient>
                <radialGradient id="lockBody" cx="50%" cy="40%" r="60%">
                  <stop offset="0%" stopColor="#ffd1dc" />
                  <stop offset="55%" stopColor="#c95b78" />
                  <stop offset="100%" stopColor="#6e233b" />
                </radialGradient>
              </defs>
              <motion.path
                animate={isUnlocked ? { y: -14, rotate: -8 } : progress > 85 ? { y: -3 } : { y: 0, rotate: 0 }}
                transition={{ duration: 0.35 }}
                d="M34 52 V34 A26 26 0 0 1 86 34 V52"
                fill="none"
                stroke="url(#lockRose)"
                strokeWidth="10"
                strokeLinecap="round"
                style={{ transformOrigin: "86px 52px" }}
              />
              <path
                d="M60 118 C60 118 14 88 14 55 C14 35 30 26 45 34 C53 38 58 45 60 49 C62 45 67 38 75 34 C90 26 106 35 106 55 C106 88 60 118 60 118 Z"
                fill="url(#lockBody)"
                stroke="url(#lockRose)"
                strokeWidth="3.5"
              />
              <path
                d="M60 108 C60 108 24 83 24 56 C24 42 35 36 46 42 C53 45 58 51 60 55 C62 51 67 45 74 42 C85 36 96 42 96 56 C96 83 60 108 60 108 Z"
                fill="none"
                stroke="#ffe4d6"
                strokeWidth="1.5"
                strokeDasharray="4 3"
                opacity="0.7"
              />
              {/* keyhole glows when key is near */}
              <motion.circle
                cx="60" cy="68" r="8.5"
                fill="#2b0b18"
                stroke="#ffe0d1"
                strokeWidth="1.5"
                animate={progress > 70 ? { fill: ["#2b0b18", "#6b2a3f", "#2b0b18"] } : { fill: "#2b0b18" }}
                transition={{ duration: 0.6, repeat: progress > 70 && !isUnlocked ? Infinity : 0 }}
              />
              <path d="M55.5 73 L64.5 73 L67 91 L53 91 Z" fill="#2b0b18" stroke="#ffe0d1" strokeWidth="1.5" strokeLinejoin="round" />
              {/* sparkle when close */}
              {progress > 85 && !isUnlocked && (
                <motion.circle
                  cx="60" cy="74" r="18"
                  fill="none"
                  stroke="#ffe8b0"
                  strokeWidth="1.5"
                  initial={{ opacity: 0, scale: 0.5 }}
                  animate={{ opacity: [0.2, 0.8, 0.2], scale: [0.8, 1.2, 0.8] }}
                  transition={{ duration: 0.8, repeat: Infinity }}
                  style={{ transformOrigin: "60px 74px" }}
                />
              )}
            </svg>
          </motion.div>
          <span
            className="text-xs italic mt-1 tracking-wide"
            style={{ fontFamily: "'Playfair Display', Georgia, serif", color: "#e8c4c9" }}
          >
            My Heart
          </span>
        </div>
      </motion.div>

      <motion.div
        animate={isUnlocked ? { opacity: 0, y: 20 } : { opacity: 1, y: 0 }}
        className="relative z-20 text-center mt-8 sm:mt-14 px-4"
      >
        <p
          className="text-xl sm:text-2xl font-medium tracking-wide"
          style={{
            fontFamily: "'Playfair Display', Georgia, serif",
            color: "#fbe0bd",
          }}
        >
          {progress >= 95 ? "Unlocking My Heart..." : "Slide the key into the lock"}
        </p>
        <p
          className="text-sm sm:text-base mt-1 tracking-wide"
          style={{
            fontFamily: "'Playfair Display', Georgia, serif",
            color: "#e6b8c4",
          }}
        >
          Forgive me, let&apos;s open our path forward
        </p>
        <button
          type="button"
          onClick={() => {
            if (unlockedRef.current) return;
            unlockedRef.current = true;
            setProgress(100);
            progressRef.current = 100;
            setIsUnlocked(true);
            setTimeout(() => { if (onUnlock) onUnlock(); }, 500);
          }}
          className="mt-5 text-xs text-[#f3cfda]/80 underline underline-offset-4 hover:text-[#ffe7ef] transition-colors"
        >
          Tap here to open
        </button>
      </motion.div>
    </motion.div>
  );
}
