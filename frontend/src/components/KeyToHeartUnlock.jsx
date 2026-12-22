import { useState, useRef, useEffect } from "react";
import { motion, useMotionValue, useTransform, AnimatePresence } from "framer-motion";

export default function KeyToHeartUnlock({ onUnlock }) {
  const [isMended, setIsMended] = useState(false);
  const [progress, setProgress] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [trackWidth, setTrackWidth] = useState(320);

  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const trackRef = useRef(null);
  const requestRef = useRef(null);
  const particlesRef = useRef([]);
  const petalsRef = useRef([]);
  const heartsRef = useRef([]);
  const waveTimeRef = useRef(0);
  const progressRef = useRef(0);
  const isDraggingRef = useRef(false);
  const isMendedRef = useRef(false);

  const dragX = useMotionValue(0);

  const fillWidth = useTransform(dragX, [0, Math.max(trackWidth, 1)], ["0%", "100%"]);
  const bubbleScale = useTransform(dragX, [0, Math.max(trackWidth, 1)], [1, 1.12]);

  useEffect(() => {
    const measure = () => {
      const el = trackRef.current;
      if (!el) return;
      const w = el.getBoundingClientRect().width;
      const bubbleW = window.innerWidth < 640 ? 72 : 80;
      const next = Math.max(120, w - bubbleW);
      setTrackWidth(next);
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

  const triggerMendBurst = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const track = trackRef.current?.getBoundingClientRect();
    const cx = track ? track.right - 30 : canvas.width * 0.72;
    const cy = track ? track.top + track.height / 2 : canvas.height / 2;
    for (let i = 0; i < 260; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 16 + 3;
      particlesRef.current.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        size: Math.random() * 4.8 + 1.5,
        color: Math.random() > 0.4 ? "#ffdf9e" : "#ff85a2",
        type: Math.random() > 0.65 ? "star" : "dot",
      });
    }
  };

  useEffect(() => {
    const unsubscribe = dragX.on("change", (v) => {
      const limit = Math.max(trackWidth, 1);
      const clamped = Math.max(0, Math.min(100, Math.round((v / limit) * 100)));
      setProgress(clamped);
      progressRef.current = clamped;
      if (clamped >= 97 && !isMendedRef.current) {
        isMendedRef.current = true;
        setIsMended(true);
        triggerMendBurst();
        setTimeout(() => {
          if (onUnlock) onUnlock();
        }, 1500);
      }
    });
    return () => unsubscribe();
  }, [dragX, trackWidth, onUnlock]);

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

    petalsRef.current = Array.from({ length: 24 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      size: Math.random() * 10 + 5,
      vx: (Math.random() - 0.5) * 0.9,
      vy: Math.random() * 0.65 + 0.25,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.03,
      opacity: Math.random() * 0.65 + 0.25,
    }));

    heartsRef.current = Array.from({ length: 18 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      size: Math.random() * 14 + 8,
      vy: -(Math.random() * 0.4 + 0.15),
      opacity: Math.random() * 0.35 + 0.1,
      sway: Math.random() * Math.PI * 2,
    }));

    const drawStar = (x, y, r, color, alpha) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.shadowBlur = 12;
      ctx.shadowColor = color;
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(r * 0.16, r * 0.16, 0, r);
        ctx.quadraticCurveTo(-r * 0.16, r * 0.16, 0, 0);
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

    const drawMiniHeart = (h, time) => {
      ctx.save();
      ctx.translate(h.x + Math.sin(time * 0.02 + h.sway) * 14, h.y);
      ctx.globalAlpha = h.opacity;
      ctx.fillStyle = "#f7b2ad";
      ctx.shadowBlur = 10;
      ctx.shadowColor = "#ff9eb5";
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

    const drawMagicWaves = (w, cy, time) => {
      const pNorm = progressRef.current / 100;
      const pulse = 1 + Math.sin(time * 0.05) * 0.1 + pNorm * 0.35;
      const waves = [
        { amp: (28 + pNorm * 18) * pulse, freq: 0.008, speed: 0.055, width: 3.2, color: "rgba(255, 223, 168, 0.82)", blur: 24 },
        { amp: (22 + pNorm * 14) * pulse, freq: 0.011, speed: -0.04, width: 2.2, color: "rgba(255, 160, 190, 0.68)", blur: 18 },
        { amp: (38 + pNorm * 18) * pulse, freq: 0.006, speed: 0.03, width: 1.5, color: "rgba(255, 232, 185, 0.52)", blur: 14 },
        { amp: (16 + pNorm * 12) * pulse, freq: 0.014, speed: 0.065, width: 1.2, color: "rgba(255, 195, 210, 0.45)", blur: 12 },
        { amp: (44 + pNorm * 16) * pulse, freq: 0.0048, speed: -0.026, width: 1, color: "rgba(255, 245, 220, 0.32)", blur: 10 },
      ];

      const g = ctx.createLinearGradient(0, cy - 140, 0, cy + 140);
      g.addColorStop(0, "rgba(255, 180, 200, 0)");
      g.addColorStop(0.5, `rgba(255, 190, 170, ${0.05 + pNorm * 0.1})`);
      g.addColorStop(1, "rgba(255, 180, 200, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, cy - 160, w, 320);

      waves.forEach((cfg, idx) => {
        ctx.save();
        ctx.beginPath();
        ctx.strokeStyle = cfg.color;
        ctx.lineWidth = cfg.width;
        ctx.shadowBlur = cfg.blur;
        ctx.shadowColor = "#ffcf8c";
        ctx.globalAlpha = 0.95;
        for (let x = -10; x <= w + 10; x += 3) {
          const y =
            cy +
            Math.sin(x * cfg.freq + time * cfg.speed + idx * 1.2) * cfg.amp +
            Math.cos(x * (cfg.freq * 0.7) - time * (cfg.speed * 0.7) + idx) * (cfg.amp * 0.4) +
            Math.sin(x * 0.002 + time * 0.02) * (10 + pNorm * 16);
          if (x === -10) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        ctx.beginPath();
        ctx.globalAlpha = 0.24;
        ctx.lineWidth = Math.max(1, cfg.width * 0.55);
        for (let x = -10; x <= w + 10; x += 4) {
          const y =
            cy + 18 +
            Math.sin(x * cfg.freq + time * cfg.speed + idx * 1.2 + 0.8) * (cfg.amp * 0.72);
          if (x === -10) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.restore();
      });

      const sparkleCount = 20;
      for (let i = 0; i < sparkleCount; i++) {
        const x = ((time * 2.4 + i * (w / sparkleCount)) % (w + 40)) - 20;
        const y =
          cy +
          Math.sin(x * 0.01 + time * 0.06 + i) * (28 + pNorm * 34) +
          Math.cos(x * 0.02 - time * 0.04) * 12;
        drawStar(x, y, 2.2 + (i % 3) * 0.8, i % 2 ? "#ffe8b5" : "#ffc1d1", 0.25 + pNorm * 0.4);
      }
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;
    };

    const animate = () => {
      const w = canvas.width;
      const h = canvas.height;
      const cy = h / 2;
      ctx.clearRect(0, 0, w, h);
      waveTimeRef.current += 1;
      const t = waveTimeRef.current;

      heartsRef.current.forEach((ht) => {
        ht.y += ht.vy - progressRef.current * 0.0015;
        if (ht.y < -30) {
          ht.y = h + 30;
          ht.x = Math.random() * w;
        }
        drawMiniHeart(ht, t);
      });

      drawMagicWaves(w, cy, t);

      petalsRef.current.forEach((p) => {
        p.x += p.vx + Math.sin(t * 0.01 + p.y * 0.02) * 0.25;
        p.y += p.vy;
        p.angle += p.spin;
        if (p.y > h + 20) {
          p.y = -20;
          p.x = Math.random() * w;
        }
        if (p.x > w + 20) p.x = -20;
        if (p.x < -20) p.x = w + 20;
        drawPetal(p);
      });

      const track = trackRef.current?.getBoundingClientRect();
      const bubbleW = window.innerWidth < 640 ? 72 : 80;
      const bubbleX = track ? track.left + (progressRef.current / 100) * (track.width - bubbleW) + bubbleW / 2 : w * 0.4;
      const bubbleY = track ? track.top + track.height / 2 : cy;
      if (!isMendedRef.current) {
        const count = isDraggingRef.current ? 4 : 2;
        for (let i = 0; i < count; i++) {
          if (Math.random() > 0.2) {
            particlesRef.current.push({
              x: bubbleX + (Math.random() - 0.5) * 46,
              y: bubbleY + (Math.random() - 0.5) * 46,
              vx: -Math.random() * 3.2 - 0.6,
              vy: (Math.random() - 0.5) * 2.4,
              life: 1,
              size: Math.random() * 3.6 + 1,
              color: Math.random() > 0.35 ? "#ffe4a8" : "#ffb3c6",
              type: Math.random() > 0.55 ? "star" : "dot",
            });
          }
        }
        if (progressRef.current > 10) {
          const emit = progressRef.current > 80 ? 5 : 2;
          for (let n = 0; n < emit; n++) {
            if (Math.random() > 0.22) {
              particlesRef.current.push({
                x: bubbleX + 18 + Math.random() * 10,
                y: bubbleY + (Math.random() - 0.5) * 16,
                vx: Math.random() * 3.4 + 1.2,
                vy: (Math.random() - 0.5) * 2.2,
                life: 1,
                size: Math.random() * 3.8 + 1.2,
                color: Math.random() > 0.4 ? "#ffe9b0" : "#ffc2d2",
                type: Math.random() > 0.45 ? "star" : "dot",
              });
            }
          }
        }
      }

      if (Math.random() > 0.58) {
        particlesRef.current.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.5,
          vy: -(Math.random() * 0.6 + 0.15),
          life: 1,
          size: Math.random() * 2.6 + 0.8,
          color: Math.random() > 0.5 ? "#ffe4a8" : "#ffd1dc",
          type: Math.random() > 0.7 ? "star" : "dot",
        });
      }

      for (let idx = particlesRef.current.length - 1; idx >= 0; idx--) {
        const p = particlesRef.current[idx];
        p.x += p.vx + Math.sin(t * 0.03 + idx) * 0.12;
        p.y += p.vy + Math.cos(t * 0.02 + idx) * 0.08;
        p.life -= isMendedRef.current ? 0.011 : 0.016;
        const alpha = Math.max(p.life, 0);
        if (p.type === "star") {
          drawStar(p.x, p.y, p.size * 2.4, p.color, alpha);
        } else {
          ctx.globalAlpha = alpha;
          ctx.fillStyle = p.color;
          ctx.shadowBlur = 12;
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

  return (
    <motion.div
      ref={containerRef}
      className="fixed inset-0 z-[100] overflow-hidden flex flex-col items-center justify-center select-none touch-none"
      style={{
        background:
          "radial-gradient(circle at 50% 45%, #5c1e38 0%, #340f21 48%, #180610 100%)",
      }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
    >
      <canvas ref={canvasRef} className="absolute inset-0 pointer-events-none z-10" />

      <AnimatePresence>
        {isMended && (
          <motion.div
            initial={{ scale: 0, opacity: 1 }}
            animate={{ scale: 42, opacity: 0 }}
            transition={{ duration: 1.4, ease: "easeOut" }}
            className="absolute z-40 w-32 h-32 rounded-full pointer-events-none"
            style={{
              background:
                "radial-gradient(circle, #fff8eb 0%, #ffe0a3 28%, #ff85a2 62%, #5c1e38 88%, transparent 100%)",
            }}
          />
        )}
      </AnimatePresence>

      <motion.div
        animate={isMended ? { opacity: 0, y: -24 } : { opacity: 1, y: 0 }}
        className="relative z-20 text-center mb-10 sm:mb-16 px-4"
      >
        <h1
          className="text-3xl sm:text-5xl md:text-6xl font-medium tracking-wide"
          style={{
            fontFamily: "'Playfair Display', Georgia, serif",
            color: "#fbe8d8",
            textShadow: "0 2px 24px rgba(255, 190, 170, 0.4)",
          }}
        >
          Let&apos;s Make Things Right
        </h1>
        <p
          className="text-lg sm:text-2xl mt-2 italic tracking-wide"
          style={{
            fontFamily: "'Playfair Display', Georgia, serif",
            color: "#f39eb4",
          }}
        >
          Drag to Mend My Heart
        </p>
      </motion.div>

      <motion.div
        animate={isMended ? { scale: 1.12, opacity: 0 } : { scale: 1, opacity: 1 }}
        transition={{ duration: 0.45 }}
        className="relative z-20 flex items-center justify-between w-[94vw] max-w-[620px] h-44 sm:h-48 px-1 sm:px-2"
      >
        <div className="relative flex flex-col items-center shrink-0 w-[92px] sm:w-[120px]">
          <div className="relative w-24 h-24 sm:w-28 sm:h-28 flex items-center justify-center">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
              className="absolute inset-0 rounded-full border border-pink-300/35 border-t-amber-200/80 shadow-[0_0_24px_rgba(255,140,175,0.45)]"
            />
            <motion.div
              className="absolute inset-2 rounded-full bg-pink-400/10 blur-md"
              animate={{ scale: [1, 1.15, 1], opacity: [0.5, 0.9, 0.5] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
            />
            <svg viewBox="0 0 120 120" className="w-16 h-16 sm:w-20 sm:h-20 drop-shadow-[0_0_18px_rgba(255,130,165,0.85)]">
              <defs>
                <linearGradient id="crystalLeft" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#ffe5ec" />
                  <stop offset="50%" stopColor="#ff8fab" />
                  <stop offset="100%" stopColor="#b5335a" />
                </linearGradient>
                <linearGradient id="crystalRight" x1="100%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#ffd1dc" />
                  <stop offset="55%" stopColor="#f26a8d" />
                  <stop offset="100%" stopColor="#8c1d40" />
                </linearGradient>
              </defs>
              <motion.path
                animate={{ x: isDragging ? -1 : -5, rotate: isDragging ? -1 : -6, y: [0, -1, 0] }}
                transition={{ x: { duration: 0.4 }, rotate: { duration: 0.4 }, y: { duration: 2, repeat: Infinity, ease: "easeInOut" } }}
                d="M58 104 C58 104 16 74 16 44 C16 25 32 16 47 24 C54 28 57 34 59 38 L52 52 L61 66 L50 82 Z"
                fill="url(#crystalLeft)"
                stroke="#fff0f3"
                strokeWidth="1.5"
                style={{ transformOrigin: "40px 60px" }}
              />
              <motion.path
                animate={{ x: isDragging ? 1 : 5, rotate: isDragging ? 1 : 6, y: [0, 1, 0] }}
                transition={{ x: { duration: 0.4 }, rotate: { duration: 0.4 }, y: { duration: 2, repeat: Infinity, ease: "easeInOut", delay: 0.2 } }}
                d="M62 104 L55 82 L66 66 L57 52 L63 38 C66 34 69 28 76 24 C91 16 106 25 106 44 C106 74 62 104 62 104 Z"
                fill="url(#crystalRight)"
                stroke="#fff0f3"
                strokeWidth="1.5"
                style={{ transformOrigin: "80px 60px" }}
              />
            </svg>
          </div>
          <span className="text-xs sm:text-sm mt-1 tracking-wide" style={{ fontFamily: "'Playfair Display', Georgia, serif", color: "#e8c4c9" }}>
            Bring Me
          </span>
        </div>

        <div ref={trackRef} className="relative flex-1 mx-2 sm:mx-4 h-20 flex items-center">
          <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-3 sm:h-3.5 rounded-full bg-rose-950/70 border border-pink-300/35 overflow-hidden shadow-[0_0_20px_rgba(255,140,175,0.28)]">
            <motion.div
              style={{ width: fillWidth }}
              className="h-full rounded-full bg-gradient-to-r from-pink-400 via-amber-200 to-yellow-100 shadow-[0_0_22px_#ffdf9e]"
            />
            <motion.div
              className="absolute inset-y-0 w-16 bg-gradient-to-r from-transparent via-white/35 to-transparent"
              animate={{ x: ["-20%", "180%"] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: "linear" }}
            />
          </div>

          <motion.div
            drag={isMended ? false : "x"}
            dragConstraints={{ left: 0, right: trackWidth }}
            dragElastic={0.02}
            dragMomentum={false}
            onDragStart={() => { setIsDragging(true); isDraggingRef.current = true; }}
            onDragEnd={() => { setIsDragging(false); isDraggingRef.current = false; }}
            style={{ x: dragX, scale: bubbleScale }}
            className="absolute left-0 top-1/2 -translate-y-1/2 z-30 cursor-grab active:cursor-grabbing flex items-center justify-center w-[72px] h-[72px] sm:w-20 sm:h-20"
            whileHover={isMended ? undefined : { scale: 1.08 }}
          >
            <div className="absolute -top-9 text-base sm:text-lg font-medium text-amber-100 drop-shadow-[0_0_12px_rgba(255,220,160,0.85)] pointer-events-none">
              {progress}%
            </div>

            <motion.div
              className="absolute inset-[-6px] rounded-full pointer-events-none"
              animate={{
                boxShadow: progress > 70
                  ? ["0 0 18px rgba(255,210,150,0.35)", "0 0 40px rgba(255,210,150,0.75)", "0 0 18px rgba(255,210,150,0.35)"]
                  : "0 0 14px rgba(255,190,170,0.25)",
              }}
              transition={{ duration: 0.8, repeat: progress > 70 && !isMended ? Infinity : 0 }}
            />

            <motion.div
              className="relative w-[72px] h-[72px] sm:w-20 sm:h-20 rounded-full flex items-center justify-center border border-white/60 backdrop-blur-md"
              style={{
                background:
                  "radial-gradient(circle at 30% 25%, rgba(255,255,255,0.55) 0%, rgba(255,195,215,0.22) 40%, rgba(255,120,160,0.18) 100%)",
                boxShadow:
                  "0 0 32px rgba(255, 200, 150, 0.75), inset 0 0 22px rgba(255, 255, 255, 0.55), inset -6px -8px 18px rgba(255, 130, 175, 0.35)",
              }}
              animate={isDragging ? { y: [0, -1.5, 0, 1.5, 0] } : { y: [0, -2.5, 0, 2, 0] }}
              transition={{ duration: isDragging ? 0.35 : 2.6, repeat: Infinity, ease: "easeInOut" }}
            >
              <div className="absolute top-2.5 left-3.5 w-6 h-3 rounded-full bg-white/60 blur-[1px] -rotate-45 pointer-events-none" />
              <motion.svg
                animate={{ scale: isDragging ? [1, 1.2, 1] : [1, 1.1, 1] }}
                transition={{ duration: isDragging ? 0.45 : 1.1, repeat: Infinity }}
                viewBox="0 0 100 100"
                className="w-10 h-10 sm:w-11 sm:h-11 drop-shadow-[0_0_16px_rgba(255,215,140,0.95)]"
              >
                <defs>
                  <radialGradient id="innerBubbleHeart" cx="45%" cy="35%" r="65%">
                    <stop offset="0%" stopColor="#fff4c4" />
                    <stop offset="45%" stopColor="#ff9eb5" />
                    <stop offset="100%" stopColor="#e84a76" />
                  </radialGradient>
                </defs>
                <path
                  d="M50 86 C50 86 14 62 14 38 C14 23 26 14 38 20 C44 23 48 29 50 33 C52 29 56 23 62 20 C74 14 86 23 86 38 C86 62 50 86 50 86 Z"
                  fill="url(#innerBubbleHeart)"
                />
              </motion.svg>
            </motion.div>
          </motion.div>
        </div>

        <div className="relative flex flex-col items-center shrink-0 w-[92px] sm:w-[120px]">
          <motion.div
            animate={
              progress > 82
                ? { scale: [1, 1.12, 1], filter: ["drop-shadow(0 0 16px #ff8fab)", "drop-shadow(0 0 34px #ffd89a)", "drop-shadow(0 0 16px #ff8fab)"] }
                : { scale: [1, 1.03, 1], filter: "drop-shadow(0 0 14px rgba(255,125,160,0.55))" }
            }
            transition={{ duration: progress > 82 ? 0.6 : 2, repeat: Infinity }}
            className="relative w-24 h-24 sm:w-28 sm:h-28 flex items-center justify-center"
          >
            <motion.div
              animate={{ rotate: -360 }}
              transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
              className="absolute inset-0 rounded-full border border-pink-200/45 border-b-amber-100/80 shadow-[0_0_32px_rgba(255,150,180,0.55)]"
            />
            <div className="absolute inset-2.5 rounded-full border border-white/25 bg-white/5 backdrop-blur-sm" />
            <svg viewBox="0 0 100 100" className="w-14 h-14 sm:w-16 sm:h-16 drop-shadow-[0_0_24px_rgba(255,125,160,0.9)]">
              <defs>
                <radialGradient id="wholeHeartGrad" cx="40%" cy="32%" r="68%">
                  <stop offset="0%" stopColor="#ffd1dc" />
                  <stop offset="50%" stopColor="#ff6b8b" />
                  <stop offset="100%" stopColor="#b82952" />
                </radialGradient>
              </defs>
              <motion.path
                animate={progress > 85 ? { scale: [1, 1.06, 1] } : { scale: 1 }}
                transition={{ duration: 0.7, repeat: progress > 85 ? Infinity : 0 }}
                d="M50 88 C50 88 12 63 12 37 C12 22 25 13 38 19 C44 22 48 28 50 32 C52 28 56 22 62 19 C75 13 88 22 88 37 C88 63 50 88 50 88 Z"
                fill="url(#wholeHeartGrad)"
                style={{ transformOrigin: "50px 55px" }}
              />
            </svg>
          </motion.div>
          <span className="text-xs sm:text-sm mt-1 tracking-wide" style={{ fontFamily: "'Playfair Display', Georgia, serif", color: "#e8c4c9" }}>
            Together
          </span>
        </div>
      </motion.div>

      <motion.div
        animate={isMended ? { opacity: 0, y: 20 } : { opacity: 1, y: 0 }}
        className="relative z-20 text-center mt-10 sm:mt-16 px-4"
      >
        <p className="text-xl sm:text-2xl font-medium tracking-wide" style={{ fontFamily: "'Playfair Display', Georgia, serif", color: "#fbe8d8" }}>
          {progress >= 95 ? "Healing Our Heart..." : "Slide to join us together"}
        </p>
        <p className="text-sm sm:text-base mt-1 tracking-wide" style={{ fontFamily: "'Playfair Display', Georgia, serif", color: "#e6b8c4" }}>
          Forgive me, let&apos;s heal this bond
        </p>
        <button
          type="button"
          onClick={() => {
            if (isMendedRef.current) return;
            isMendedRef.current = true;
            setProgress(100);
            progressRef.current = 100;
            setIsMended(true);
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
