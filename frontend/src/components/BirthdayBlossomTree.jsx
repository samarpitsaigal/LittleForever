import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { playChime } from '../utils/sfx';

/**
 * A canvas "blooming heart-tree" opening scene.
 * Trunk grows from the bottom, branches spread, then a heart-shaped canopy
 * fills with layered petals. (Same tree form as the reference, different heart color.)
 */

const PETAL_PALETTE = [
  { light: '#ffd2da', deep: '#d9365a' },
  { light: '#ffbfcc', deep: '#c92f56' },
  { light: '#ffb3c4', deep: '#be264f' },
  { light: '#ffd8c9', deep: '#ef6a5f' },
  { light: '#ffe9c2', deep: '#efb35a' },
  { light: '#ffc9da', deep: '#d84572' },
];

const GLOW_TINTS = ['255,214,190', '255,190,205', '255,228,200'];

const TIMING = {
  trunkStart: 0.2,
  branchSpan: 3.6,
  bloomT0: 2.2,
  bloomSpan: 3.8,
  petalT0: 4.2,
  hold: 2.5, // extra hold before "ready"
};

const SPRITE_SIZE = 168;

const rand = (min, max) => min + Math.random() * (max - min);
const pick = (list) => list[(Math.random() * list.length) | 0];
const clamp = (value, min, max) => (value < min ? min : value > max ? max : value);
const clamp01 = (value) => clamp(value, 0, 1);
const mix = (from, to, t) => from + (to - from) * t;
const easeOutCubic = (t) => 1 - (1 - t) ** 3;
const easeOutBack = (t) => {
  const c = 1.70158;
  return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2;
};

function shade(hex, delta) {
  const value = parseInt(hex.slice(1), 16);
  const r = clamp((value >> 16) + delta, 0, 255);
  const g = clamp(((value >> 8) & 255) + delta, 0, 255);
  const b = clamp((value & 255) + delta, 0, 255);
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}

function petalPath(ctx, cx, top, w, h) {
  ctx.beginPath();
  ctx.moveTo(cx, top + h * 0.28);
  ctx.bezierCurveTo(cx, top, cx - w * 0.5, top, cx - w * 0.5, top + h * 0.28);
  ctx.bezierCurveTo(cx - w * 0.5, top + h * 0.6, cx - w * 0.16, top + h * 0.8, cx, top + h);
  ctx.bezierCurveTo(cx + w * 0.16, top + h * 0.8, cx + w * 0.5, top + h * 0.6, cx + w * 0.5, top + h * 0.28);
  ctx.bezierCurveTo(cx + w * 0.5, top, cx, top, cx, top + h * 0.28);
  ctx.closePath();
}

function createPetalSprite(pair, soft) {
  const size = SPRITE_SIZE;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const w = size * 0.62;
  const h = size * 0.58;
  const cx = size / 2;
  const top = size * 0.17;

  ctx.save();
  ctx.shadowColor = 'rgba(130,30,60,0.32)';
  ctx.shadowBlur = size * 0.085;
  ctx.shadowOffsetY = size * 0.05;
  ctx.fillStyle = pair.deep;
  petalPath(ctx, cx, top, w, h);
  ctx.fill();
  ctx.restore();

  const gradient = ctx.createRadialGradient(
    cx - w * 0.2,
    top + h * 0.2,
    h * 0.04,
    cx,
    top + h * 0.42,
    h * 0.92
  );
  gradient.addColorStop(0, pair.light);
  gradient.addColorStop(0.55, pair.deep);
  gradient.addColorStop(1, shade(pair.deep, -26));
  petalPath(ctx, cx, top, w, h);
  ctx.fillStyle = gradient;
  ctx.fill();

  ctx.save();
  petalPath(ctx, cx, top, w, h);
  ctx.clip();
  const veil = ctx.createLinearGradient(0, top, 0, top + h);
  veil.addColorStop(0, 'rgba(255,255,255,0)');
  veil.addColorStop(0.65, 'rgba(120,18,48,0)');
  veil.addColorStop(1, 'rgba(120,18,48,0.24)');
  ctx.fillStyle = veil;
  ctx.fillRect(0, 0, size, size);
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(cx - w * 0.15, top + h * 0.24, w * 0.17, h * 0.11, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (!soft) return canvas;

  const blurred = document.createElement('canvas');
  blurred.width = size;
  blurred.height = size;
  const blurCtx = blurred.getContext('2d');
  blurCtx.filter = 'blur(2.6px)';
  blurCtx.drawImage(canvas, 0, 0);
  blurCtx.filter = 'none';
  blurCtx.globalCompositeOperation = 'source-atop';
  blurCtx.globalAlpha = 0.42;
  blurCtx.fillStyle = '#fff3ea';
  blurCtx.fillRect(0, 0, size, size);
  return blurred;
}

function createGlowSprite(rgb) {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, `rgba(${rgb},0.9)`);
  gradient.addColorStop(0.45, `rgba(${rgb},0.22)`);
  gradient.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  return canvas;
}

function createStarSprite() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const half = size / 2;
  const glow = ctx.createRadialGradient(half, half, 0, half, half, half);
  glow.addColorStop(0, 'rgba(255,255,255,0.95)');
  glow.addColorStop(0.25, 'rgba(255,236,200,0.5)');
  glow.addColorStop(1, 'rgba(255,236,200,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(half, half, half, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.translate(half, half);
  for (let i = 0; i < 2; i += 1) {
    ctx.beginPath();
    ctx.moveTo(0, -half);
    ctx.quadraticCurveTo(0, 0, half, 0);
    ctx.quadraticCurveTo(0, 0, 0, half);
    ctx.quadraticCurveTo(0, 0, -half, 0);
    ctx.quadraticCurveTo(0, 0, 0, -half);
    ctx.fill();
    ctx.rotate(Math.PI / 4);
    ctx.scale(0.5, 0.5);
  }
  return canvas;
}

function createHeartOutline() {
  const raw = [];
  for (let i = 0; i <= 160; i += 1) {
    const t = (i / 160) * Math.PI * 2;
    raw.push([
      16 * Math.sin(t) ** 3,
      13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t),
    ]);
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [x, y] of raw) {
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }

  const cX = (minX + maxX) / 2;
  const cY = (minY + maxY) / 2;
  const halfX = (maxX - minX) / 2;
  const halfY = (maxY - minY) / 2;

  return raw.map(([x, y]) => [(x - cX) / halfX, (y - cY) / halfY]);
}

function createTreeEngine(canvas, { reduceMotion = false } = {}) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return { start() {}, stop() {} };

  const heart = createHeartOutline();
  const sprites = {
    crisp: PETAL_PALETTE.map((pair) => createPetalSprite(pair, false)),
    soft: PETAL_PALETTE.map((pair) => createPetalSprite(pair, true)),
  };
  const glows = GLOW_TINTS.map(createGlowSprite);
  const starSprite = createStarSprite();

  let width = 0;
  let height = 0;
  let dpr = 1;

  let treeX = 0;
  let canopyY = 0;
  let canopyRx = 0;
  let canopyRy = 0;
  let groundY = 0;

  let bgFill = null;
  let bloomGlow = null;
  let groundGlow = null;

  let branches = [];
  let canopyPetals = [];
  let risingPetals = [];
  let fallingPetals = [];
  let landedPetals = [];
  let bokeh = [];
  let twinkles = [];

  let rafId = 0;
  let running = false;
  let startedAt = 0;
  let lastFrameAt = 0;
  let lastSpawnAt = 0;

  function insideCanopy(x, y, scale = 0.9) {
    const px = (x - treeX) / (canopyRx * scale);
    const py = (canopyY - y) / (canopyRy * scale);
    let inside = false;
    for (let i = 0, j = heart.length - 1; i < heart.length; j = i, i += 1) {
      const [xi, yi] = heart[i];
      const [xj, yj] = heart[j];
      if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) {
        inside = !inside;
      }
    }
    return inside;
  }

  function quadraticPoint(branch, t) {
    const inv = 1 - t;
    const a = inv * inv;
    const b = 2 * inv * t;
    const c = t * t;
    return {
      x: a * branch.x1 + b * branch.cx + c * branch.x2,
      y: a * branch.y1 + b * branch.cy + c * branch.y2,
    };
  }

  function branchGradient(x1, y1, x2, y2, depth) {
    const gradient = ctx.createLinearGradient(x1, y1, x2, y2);
    gradient.addColorStop(0, `hsl(348 26% ${26 + depth * 3}%)`);
    gradient.addColorStop(1, `hsl(346 24% ${40 + depth * 5}%)`);
    return gradient;
  }

  function addBranch(x, y, angle, length, startWidth, depth, startTime) {
    let endX = x + Math.cos(angle) * length;
    let endY = y + Math.sin(angle) * length;
    let clipped = false;

    if (!insideCanopy(endX, endY)) {
      let lo = 0;
      let hi = 1;
      for (let i = 0; i < 12; i += 1) {
        const mid = (lo + hi) / 2;
        if (insideCanopy(x + Math.cos(angle) * length * mid, y + Math.sin(angle) * length * mid)) {
          lo = mid;
        } else {
          hi = mid;
        }
      }
      endX = x + Math.cos(angle) * length * lo;
      endY = y + Math.sin(angle) * length * lo;
      clipped = true;
    }

    const midX = (x + endX) / 2;
    const midY = (y + endY) / 2;
    const normal = angle + Math.PI / 2;
    const bend = rand(-1, 1) * length * 0.12;
    const endWidth = startWidth * 0.66;

    branches.push({
      x1: x,
      y1: y,
      cx: midX + Math.cos(normal) * bend,
      cy: midY + Math.sin(normal) * bend,
      x2: endX,
      y2: endY,
      w0: startWidth,
      w1: endWidth,
      t0: startTime,
      dur: Math.max(0.2, 0.42 - depth * 0.03),
      depth,
      grad: branchGradient(x, y, endX, endY, depth),
    });

    return { endX, endY, endWidth, clipped };
  }

  function growFrom(x, y, angle, length, startWidth, depth, startTime) {
    const branch = addBranch(x, y, angle, length, startWidth, depth, startTime);
    if (branch.clipped || depth >= 6 || length < canopyRy * 0.06) return;

    const nextTime = startTime + (0.42 - depth * 0.03) * 0.6;
    const children = Math.random() < 0.55 ? 2 : 3;
    for (let i = 0; i < children; i += 1) {
      const spread = 0.6 * (i - (children - 1) / 2) + rand(-0.22, 0.22);
      const wobble = -0.06 + rand(-0.05, 0.05);
      growFrom(
        branch.endX,
        branch.endY,
        angle + spread + wobble,
        length * rand(0.74, 0.84),
        branch.endWidth,
        depth + 1,
        nextTime + i * 0.04
      );
    }
  }

  function buildScene() {
    branches = [];
    canopyPetals = [];
    fallingPetals = [];
    landedPetals = [];
    risingPetals = [];
    bokeh = [];
    twinkles = [];

    const landscape = width / height > 1.2;
    treeX = width * (landscape ? 0.56 : 0.5);
    canopyY = height * (landscape ? 0.37 : 0.38);
    canopyRy = Math.min(height * 0.32, width * 0.33);
    canopyRx = canopyRy * 1.16;
    groundY = height * 0.93;

    bgFill = ctx.createLinearGradient(0, 0, 0, height);
    bgFill.addColorStop(0, '#fff3ea');
    bgFill.addColorStop(0.46, '#ffe7d8');
    bgFill.addColorStop(0.78, '#f9d7cd');
    bgFill.addColorStop(1, '#f2c7bf');

    bloomGlow = ctx.createRadialGradient(
      treeX,
      canopyY,
      canopyRy * 0.1,
      treeX,
      canopyY,
      canopyRy * 1.55
    );
    bloomGlow.addColorStop(0, 'rgba(255,210,180,0.55)');
    bloomGlow.addColorStop(0.5, 'rgba(255,160,165,0.2)');
    bloomGlow.addColorStop(1, 'rgba(255,160,165,0)');

    groundGlow = ctx.createRadialGradient(
      treeX,
      height * 1.02,
      canopyRy * 0.2,
      treeX,
      height * 1.02,
      canopyRy * 1.6
    );
    groundGlow.addColorStop(0, 'rgba(255,205,170,0.45)');
    groundGlow.addColorStop(1, 'rgba(255,205,170,0)');

    const bokehCount = 11;
    for (let i = 0; i < bokehCount; i += 1) {
      bokeh.push({
        x: rand(0, width),
        y: rand(0, height),
        r: rand(width * 0.05, width * 0.17),
        vy: rand(-6, -16),
        drift: rand(-0.3, 0.3),
        phase: rand(0, 6.28),
        alpha: rand(0.05, 0.13),
        sprite: pick(glows),
      });
    }

    const drifting = landscape ? 18 : 15;
    for (let i = 0; i < drifting; i += 1) {
      const depth = Math.random();
      risingPetals.push({
        x: rand(0, width),
        y: rand(-height * 0.1, height * 1.1),
        depth,
        idx: (Math.random() * PETAL_PALETTE.length) | 0,
        box: mix(Math.min(width, height) * 0.025, Math.min(width, height) * 0.075, depth),
        vy: mix(7, 20, depth),
        sway: rand(8, 22),
        phase: rand(0, 6.28),
        rot: rand(-0.4, 0.4),
        vrot: rand(-0.5, 0.5),
        baseAlpha: mix(0.16, 0.5, depth),
        soft: depth < 0.45,
      });
    }

    const trunkTop = canopyY + canopyRy * 0.62;
    const trunkWidth = Math.max(9, width * 0.024);
    addBranch(treeX, height, -Math.PI / 2, height - trunkTop, trunkWidth, 0, TIMING.trunkStart);
    if (branches[0]) branches[0].dur = 0.75;

    const childStart = TIMING.trunkStart + 0.5;
    const childLength = canopyRy * 0.6;
    for (let i = 0; i < 3; i += 1) {
      const angle = -Math.PI / 2 + 0.62 * (i - 1) + rand(-0.12, 0.12);
      growFrom(treeX, trunkTop, angle, childLength, trunkWidth * 0.7, 1, childStart + i * 0.06);
    }

    let latest = 0;
    for (const branch of branches) latest = Math.max(latest, branch.t0 + branch.dur);
    const rescale = (TIMING.branchSpan - TIMING.trunkStart) / (latest - TIMING.trunkStart);
    for (const branch of branches) {
      branch.t0 = TIMING.trunkStart + (branch.t0 - TIMING.trunkStart) * rescale;
    }

    const petalCount = Math.round(clamp((canopyRx * canopyRy) / 56, 260, 460));
    const petalBox = clamp(Math.min(width, height) * 0.115, 30, 74);
    let guard = 0;
    while (canopyPetals.length < petalCount && guard < petalCount * 50) {
      guard += 1;
      const hx = rand(-1.06, 1.06);
      const hy = rand(-1.06, 1.06);
      if (!insideCanopy(treeX + hx * canopyRx, canopyY - hy * canopyRy)) continue;

      const distance = clamp01(Math.hypot(hx, hy + 1) / 2.4);
      const soft = Math.random() < 0.42;
      canopyPetals.push({
        x: treeX + hx * canopyRx,
        y: canopyY - hy * canopyRy,
        idx: (Math.random() * PETAL_PALETTE.length) | 0,
        soft,
        box: petalBox * (soft ? rand(0.6, 0.85) : rand(0.78, 1.12)),
        rot: rand(-0.55, 0.55),
        sway: rand(0, 6.28),
        t0:
          TIMING.bloomT0 +
          distance * (TIMING.bloomSpan * 0.82) +
          rand(0, TIMING.bloomSpan * 0.18),
      });
    }
    canopyPetals.sort((a, b) => (a.soft === b.soft ? a.y - b.y : a.soft ? -1 : 1));
  }

  function drawPetal(sprite, x, y, size, rotate, alpha) {
    if (!sprite || alpha <= 0) return;
    ctx.save();
    ctx.translate(x, y);
    if (rotate) ctx.rotate(rotate);
    ctx.globalAlpha = alpha;
    ctx.drawImage(sprite, -size * 0.5, -size * 0.47, size, size);
    ctx.restore();
  }

  function drawBackground() {
    ctx.globalAlpha = 1;
    ctx.fillStyle = bgFill;
    ctx.fillRect(0, 0, width, height);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = groundGlow;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  function drawRays(t, strength) {
    if (strength <= 0) return;
    const originX = treeX;
    const originY = canopyY - canopyRy * 0.35;
    const reach = Math.hypot(width, height) * 1.1;
    const beams = 9;
    const sway = Math.sin(t * 0.07) * 0.18;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < beams; i += 1) {
      const angle = -Math.PI / 2 + sway + (i - (beams - 1) / 2) * 0.2;
      const spread = 0.035 + 0.02 * (0.5 + 0.5 * Math.sin(t * 0.5 + i * 1.7));
      const from = angle - spread;
      const to = angle + spread;
      const gradient = ctx.createLinearGradient(
        originX,
        originY,
        originX + Math.cos(angle) * reach,
        originY + Math.sin(angle) * reach
      );
      gradient.addColorStop(0, `rgba(255,232,200,${0.1 * strength})`);
      gradient.addColorStop(0.5, `rgba(255,214,185,${0.05 * strength})`);
      gradient.addColorStop(1, 'rgba(255,214,185,0)');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.moveTo(originX, originY);
      ctx.lineTo(originX + Math.cos(from) * reach, originY + Math.sin(from) * reach);
      ctx.lineTo(originX + Math.cos(to) * reach, originY + Math.sin(to) * reach);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawBloomGlow(t) {
    const strength = clamp01((t - TIMING.bloomT0) / (TIMING.bloomSpan * 0.9));
    if (strength <= 0) return;
    ctx.save();
    ctx.globalAlpha = strength;
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = bloomGlow;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  function drawBokeh(t, dt) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const mote of bokeh) {
      mote.y += mote.vy * dt;
      mote.x += Math.sin(t * 0.3 + mote.phase) * mote.drift;
      if (mote.y < -mote.r) {
        mote.y = height + mote.r;
        mote.x = rand(0, width);
      }
      ctx.globalAlpha = mote.alpha;
      ctx.drawImage(mote.sprite, mote.x - mote.r, mote.y - mote.r, mote.r * 2, mote.r * 2);
    }
    ctx.restore();
  }

  function drawRisingPetals(t, dt, near) {
    const fade = clamp01((t - 0.2) / 1.4);
    if (fade <= 0) return;
    for (const petal of risingPetals) {
      if ((petal.depth >= 0.6) !== near) continue;
      petal.y -= petal.vy * dt;
      petal.x += Math.sin(t * 0.5 + petal.phase) * petal.sway * dt;
      petal.rot += petal.vrot * dt;
      if (petal.y < -petal.box) {
        petal.y = height + petal.box;
        petal.x = rand(0, width);
      }
      drawPetal(
        (petal.soft ? sprites.soft : sprites.crisp)[petal.idx],
        petal.x,
        petal.y,
        petal.box,
        petal.rot,
        petal.baseAlpha * fade
      );
    }
  }

  function drawBranches(t) {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const branch of branches) {
      const progress = clamp01((t - branch.t0) / branch.dur);
      if (progress <= 0) continue;

      const eased = easeOutCubic(progress);
      const steps = 12;
      const visible = Math.max(1, Math.ceil(steps * eased));
      let from = quadraticPoint(branch, 0);
      ctx.strokeStyle = branch.grad;
      for (let step = 1; step <= visible; step += 1) {
        const stepT = Math.min(eased, step / steps);
        const to = quadraticPoint(branch, stepT);
        ctx.lineWidth = mix(branch.w0, branch.w1, stepT);
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x, to.y);
        ctx.stroke();
        from = to;
      }
    }
  }

  function drawCanopy(t) {
    if (!canopyPetals.length) return;
    const breath = 1 + Math.sin(t * 0.8) * 0.012;
    for (const petal of canopyPetals) {
      const progress = clamp01((t - petal.t0) / 0.8);
      if (progress <= 0) continue;

      const scale = Math.max(0, easeOutBack(progress));
      let alpha = clamp01(progress * 1.7);
      if (petal.soft) alpha *= 0.82;

      const settle = clamp01((t - petal.t0 - 0.8) / 0.8);
      const swing = settle * Math.sin(t * 1.5 + petal.sway) * (petal.box * 0.05);
      const lift = (1 - easeOutCubic(progress)) * petal.box * 0.45;
      const x = treeX + (petal.x - treeX) * breath + swing;
      const y = canopyY + (petal.y - canopyY) * breath - lift;

      drawPetal(
        (petal.soft ? sprites.soft : sprites.crisp)[petal.idx],
        x,
        y,
        petal.box * scale,
        petal.rot + swing * 0.012,
        alpha
      );
    }
  }

  function drawTwinkles(t, dt) {
    const canSparkle = t > TIMING.bloomT0 + TIMING.bloomSpan * 0.45;
    if (canSparkle && twinkles.length < 9 && Math.random() < 0.5 && canopyPetals.length) {
      const source = pick(canopyPetals);
      twinkles.push({
        x: source.x,
        y: source.y,
        size: rand(0.6, 1.3) * (Math.min(width, height) * 0.05),
        age: 0,
        life: rand(0.7, 1.2),
        rot: rand(0, 6.28),
      });
    }

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = twinkles.length - 1; i >= 0; i -= 1) {
      const twinkle = twinkles[i];
      twinkle.age += dt;
      const life = twinkle.age / twinkle.life;
      if (life >= 1) {
        twinkles.splice(i, 1);
        continue;
      }
      const alpha = Math.sin(life * Math.PI);
      drawPetal(
        starSprite,
        twinkle.x,
        twinkle.y,
        twinkle.size * (0.6 + 0.4 * alpha),
        twinkle.rot + life * 1.2,
        alpha
      );
    }
    ctx.restore();
  }

  function spawnFallingPetal() {
    if (!canopyPetals.length) return;
    const source = pick(canopyPetals);
    fallingPetals.push({
      x: source.x + rand(-8, 8),
      y: source.y + rand(-8, 8),
      vy: rand(14, 30),
      vx: rand(-8, 8),
      sway: rand(0.6, 1.4),
      phase: rand(0, 6.28),
      box: source.box * rand(0.34, 0.6),
      idx: source.idx,
      rot: rand(0, 6.28),
      vrot: rand(-1.4, 1.4),
      age: 0,
      land: groundY + rand(-6, height * 0.05),
    });
  }

  function drawFallingPetals(t, dt) {
    for (let i = fallingPetals.length - 1; i >= 0; i -= 1) {
      const petal = fallingPetals[i];
      petal.age += dt;
      petal.vy += 8 * dt;
      petal.x += (petal.vx + Math.sin(t * petal.sway + petal.phase) * 16) * dt;
      petal.y += petal.vy * dt;
      petal.rot += petal.vrot * dt;

      if (petal.y >= petal.land) {
        landedPetals.push({
          x: clamp(petal.x, 6, width - 6),
          y: petal.land,
          box: petal.box,
          idx: petal.idx,
          rot: petal.rot,
          alpha: rand(0.7, 0.95),
        });
        if (landedPetals.length > 90) landedPetals.shift();
        fallingPetals.splice(i, 1);
        continue;
      }

      const fadeIn = petal.age < 0.3 ? petal.age / 0.3 : 1;
      drawPetal(
        sprites.crisp[petal.idx],
        petal.x,
        petal.y,
        petal.box,
        petal.rot,
        fadeIn
      );
    }
  }

  function drawLandedPetals() {
    for (const petal of landedPetals) {
      drawPetal(sprites.crisp[petal.idx], petal.x, petal.y, petal.box, petal.rot, petal.alpha);
    }
  }

  function render(t, dt, now) {
    drawBackground();
    drawRays(t, clamp01((t - TIMING.bloomT0) / TIMING.bloomSpan));
    drawBloomGlow(t);
    drawBokeh(t, dt);
    drawRisingPetals(t, dt, false);
    drawBranches(t);
    drawCanopy(t);
    drawTwinkles(t, dt);
    if (t > TIMING.petalT0 && now - lastSpawnAt > 150) {
      spawnFallingPetal();
      spawnFallingPetal();
      lastSpawnAt = now;
    }
    drawFallingPetals(t, dt);
    drawLandedPetals();
    drawRisingPetals(t, dt, true);
  }

  function renderStill() {
    drawBackground();
    drawRays(0, 1);
    drawBloomGlow(TIMING.bloomT0 + TIMING.bloomSpan);
    drawBokeh(0, 0);
    drawRisingPetals(99, 0, false);
    drawBranches(99);
    drawCanopy(99);
    for (let i = 0; i < 40; i += 1) {
      const source = pick(canopyPetals);
      if (!source) break;
      landedPetals.push({
        x: clamp(source.x + rand(-width * 0.3, width * 0.3), 6, width - 6),
        y: groundY + rand(-6, height * 0.05),
        box: source.box * 0.5,
        idx: source.idx,
        rot: rand(0, 6.28),
        alpha: 0.85,
      });
    }
    drawLandedPetals();
    drawRisingPetals(99, 0, true);
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildScene();

    if (reduceMotion) renderStill();
  }

  function frame(now) {
    if (!running) return;
    if (!startedAt) {
      startedAt = now;
      lastFrameAt = now;
    }
    const t = (now - startedAt) / 1000;
    const dt = Math.min(0.05, (now - lastFrameAt) / 1000);
    lastFrameAt = now;
    render(t, dt, now);
    rafId = window.requestAnimationFrame(frame);
  }

  let resizeFrame = 0;
  const scheduleResize = () => {
    if (resizeFrame) return;
    resizeFrame = window.requestAnimationFrame(() => {
      resizeFrame = 0;
      resize();
    });
  };

  let observer = null;

  return {
    start() {
      resize();
      if (reduceMotion) {
        renderStill();
        return;
      }
      running = true;
      startedAt = 0;
      lastFrameAt = 0;
      lastSpawnAt = 0;
      if (typeof ResizeObserver !== 'undefined') {
        observer = new ResizeObserver(scheduleResize);
        observer.observe(canvas);
      }
      window.addEventListener('resize', scheduleResize);
      rafId = window.requestAnimationFrame(frame);
    },
    stop() {
      running = false;
      if (rafId) window.cancelAnimationFrame(rafId);
      if (resizeFrame) window.cancelAnimationFrame(resizeFrame);
      rafId = 0;
      resizeFrame = 0;
      if (observer) observer.disconnect();
      observer = null;
      window.removeEventListener('resize', scheduleResize);
    },
  };
}

const fadeUp = {
  hidden: { opacity: 0, y: 12, filter: 'blur(5px)' },
  shown: { opacity: 1, y: 0, filter: 'blur(0px)' },
};

export default function BirthdayBlossomTree({ name = '', age = '', onOpen }) {
  const canvasRef = useRef(null);
  const reduceMotion = useReducedMotion();
  const [ready, setReady] = useState(Boolean(reduceMotion));
  const continuedRef = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const engine = createTreeEngine(canvas, { reduceMotion: Boolean(reduceMotion) });
    engine.start();
    return () => engine.stop();
  }, [reduceMotion]);

  useEffect(() => {
    if (reduceMotion) return undefined;
    const timer = window.setTimeout(() => setReady(true), 5200);
    return () => window.clearTimeout(timer);
  }, [reduceMotion]);

  const handleContinue = useCallback(() => {
    if (!ready || continuedRef.current) return;
    continuedRef.current = true;
    playChime();
    onOpen?.();
  }, [ready, onOpen]);

  // Auto-continue after the tree has had time to bloom + hold
  useEffect(() => {
    if (reduceMotion) return undefined;
    const timer = window.setTimeout(() => {
      if (continuedRef.current) return;
      continuedRef.current = true;
      onOpen?.();
    }, 12000);
    return () => window.clearTimeout(timer);
  }, [reduceMotion, onOpen]);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Enter' || event.key === ' ' || event.key === 'ArrowRight') {
        event.preventDefault();
        handleContinue();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleContinue]);

  const heroText = name || 'Happy Birthday';
  const subText = age
    ? `and just like that, you're turning ${age} ??`
    : "here's to a year that blooms";

  const content = (
    <motion.div
      className="fixed inset-0 z-[60] isolate overflow-hidden"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.6, ease: 'easeOut' }}
      role="dialog"
      aria-modal="true"
      aria-label="Your birthday surprise is growing"
    >
      <canvas ref={canvasRef} className="absolute inset-0 block h-full w-full" aria-hidden="true" />

      <div
        className="pointer-events-none absolute inset-0 z-[1]"
        style={{
          background:
            'radial-gradient(125% 96% at 50% 42%, transparent 55%, rgba(70,20,34,0.12) 84%, rgba(48,14,24,0.26) 100%)',
          mixBlendMode: 'multiply',
        }}
        aria-hidden="true"
      />

      <button
        type="button"
        onClick={handleContinue}
        aria-label="Continue to your birthday wishes"
        className={`absolute inset-0 z-[2] h-full w-full focus:outline-none ${ready ? 'cursor-pointer' : 'cursor-default'}`}
      />

      <div className="pointer-events-none absolute bottom-[13%] left-[7%] z-[3] max-w-[min(84%,440px)] text-left">
        <motion.p
          className="m-0 font-serif text-[clamp(13px,3.2vw,22px)] font-semibold italic tracking-[0.05em] text-[#9c4f63]"
          style={{ textShadow: '0 1px 2px #fff8f1, 0 0 8px rgba(255,248,241,0.95)' }}
          variants={fadeUp}
          initial={reduceMotion ? false : 'hidden'}
          animate="shown"
          transition={{ duration: 0.9, delay: 0.25, ease: [0.2, 0.7, 0.2, 1] }}
        >
          it&rsquo;s officially your day
        </motion.p>

        <div className="relative inline-block">
          <span
            className="pointer-events-none absolute -inset-x-[12%] -bottom-[22%] -top-[26%] -z-10 rounded-full opacity-80 blur-[14px]"
            style={{
              background:
                'radial-gradient(60% 70% at 46% 52%, rgba(255,214,168,0.5), rgba(255,150,150,0.2) 52%, transparent 74%)',
            }}
            aria-hidden="true"
          />
          <motion.span
            className="absolute -right-[2%] -top-[14%] text-[clamp(15px,3.6vw,30px)] text-[#ffe1a0]"
            style={{ textShadow: '0 0 12px rgba(255,205,120,0.95)' }}
            animate={reduceMotion ? undefined : { opacity: [0, 0.95, 0.35, 0.95], scale: [0.9, 1, 0.95, 1] }}
            transition={{ duration: 2.6, delay: 2.2, repeat: Infinity, ease: 'easeInOut' }}
            aria-hidden="true"
          >
            ?
          </motion.span>

          <motion.h1
            className="m-0 mt-[-0.02em] bg-[linear-gradient(180deg,#ea6a88_0%,#cf3f66_50%,#a8284f_100%)] bg-clip-text font-script text-[clamp(30px,7vw,55px)] font-bold leading-none text-transparent"
            style={{
              filter:
                'drop-shadow(0 1px 1px rgba(255,252,248,0.98)) drop-shadow(0 2px 6px rgba(130,18,55,0.45))',
            }}
            initial={reduceMotion ? false : { clipPath: 'inset(0 100% -28% -10%)' }}
            animate={{ clipPath: 'inset(0 -10% -28% -10%)' }}
            transition={{ duration: 1.4, delay: 0.7, ease: [0.62, 0.04, 0.24, 1] }}
          >
            {heroText}
          </motion.h1>
        </div>

        <motion.span
          className="mt-[0.12em] mb-[0.48em] block h-[2px] w-[clamp(46px,13vw,110px)] origin-left rounded-full bg-[linear-gradient(90deg,#e39a2e,rgba(227,154,46,0))]"
          style={{ boxShadow: '0 0 8px rgba(255,247,240,0.9)' }}
          initial={reduceMotion ? false : { opacity: 0, scaleX: 0.3, y: 8 }}
          animate={{ opacity: 1, scaleX: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 2.6, ease: [0.2, 0.7, 0.2, 1] }}
          aria-hidden="true"
        />

        <motion.p
          className="m-0 font-serif text-[clamp(13px,3.2vw,20px)] font-semibold italic tracking-[0.03em] text-[#6e3f4a]"
          style={{ textShadow: '0 1px 2px #fff8f1, 0 0 8px rgba(255,248,241,0.98)' }}
          variants={fadeUp}
          initial={reduceMotion ? false : 'hidden'}
          animate="shown"
          transition={{ duration: 0.9, delay: 2.9, ease: [0.2, 0.7, 0.2, 1] }}
        >
          {subText}
        </motion.p>
      </div>

      <motion.p
        className="pointer-events-none absolute inset-x-0 z-[3] m-0 text-center text-[13px] tracking-[0.04em] text-[#9c6b74]"
        style={{
          bottom: 'calc(22px + env(safe-area-inset-bottom, 0px))',
          textShadow: '0 1px 2px rgba(255,248,241,0.9)',
        }}
        animate={{ opacity: ready ? 0.82 : 0 }}
        transition={{ duration: 0.6, delay: ready ? 0.15 : 0 }}
      >
        tap anywhere to continue
      </motion.p>
    </motion.div>
  );

  return typeof document !== 'undefined' ? createPortal(content, document.body) : content;
}
