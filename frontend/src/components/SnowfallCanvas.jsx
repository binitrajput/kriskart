import { useEffect, useRef } from "react";

const LEDGE_SELECTOR =
  ".candy-card, .santa-assigned-card, .lobby-dark-section, .dear-santa-note, .envelope-card, .festive-panel";

/**
 * Lightweight 60fps HTML5 Canvas snowfall with card collision:
 * - Snowflakes fall gently under gravity with subtle horizontal drift
 * - Snow never passes through cards/divs — it lands & accumulates softly on top ledges
 * - Moving the cursor scatters falling flakes and melts accumulated snow underneath
 */
export default function SnowfallCanvas() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if (prefersReduced) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const BUCKET = 6;
    const MAX_FLOOR_PILE = 24;
    const MAX_LEDGE_PILE = 10;
    let floorPile = new Float32Array(Math.ceil(width / BUCKET) + 1);
    let ledges = []; // { el, left, right, top, bottom, pile: Float32Array }
    const pileByEl = new WeakMap();

    function scanLedges() {
      const nodes = document.querySelectorAll(LEDGE_SELECTOR);
      const next = [];
      for (const el of nodes) {
        const r = el.getBoundingClientRect();
        if (r.width < 60 || r.height < 24 || r.bottom < 0 || r.top > height) continue;
        const cs = window.getComputedStyle(el);
        const cornerR = Math.max(
          parseFloat(cs.borderTopLeftRadius) || 0,
          parseFloat(cs.borderTopRightRadius) || 0
        );
        // Keep snow strictly inside the flat straight top edge (skip curved corners)
        const inset = Math.min(r.width * 0.25, Math.max(8, cornerR + 4));
        const flatLeft = r.left + inset;
        const flatRight = r.right - inset;
        const flatWidth = flatRight - flatLeft;
        if (flatWidth < 28) continue;

        const count = Math.max(2, Math.ceil(flatWidth / BUCKET) + 1);
        let p = pileByEl.get(el);
        if (!p || p.length !== count) {
          p = new Float32Array(count);
          pileByEl.set(el, p);
        }
        next.push({
          el,
          left: flatLeft,
          right: flatRight,
          cardLeft: r.left,
          cardRight: r.right,
          top: r.top,
          bottom: r.bottom,
          pile: p,
        });
      }
      ledges = next;
    }

    const FLAKE_COUNT = Math.min(42, Math.max(22, Math.floor(width / 34)));
    const flakes = Array.from({ length: FLAKE_COUNT }, () => makeFlake(width, height, true));
    const mouse = { x: -999, y: -999, active: false };

    function makeFlake(w, h, randomY = false) {
      return {
        x: Math.random() * w,
        y: randomY ? Math.random() * (h * 0.45) : -10 - Math.random() * 60,
        r: 1.0 + Math.random() * 1.9,
        vy: 0.38 + Math.random() * 0.85,
        vx: (Math.random() - 0.5) * 0.35,
        phase: Math.random() * Math.PI * 2,
        opacity: 0.28 + Math.random() * 0.34,
      };
    }

    function handleResize() {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
      floorPile = new Float32Array(Math.ceil(width / BUCKET) + 1);
      scanLedges();
    }

    function meltPile(arr, startX, mouseX, radius, strength) {
      const startIdx = Math.max(0, Math.floor((mouseX - startX - radius) / BUCKET));
      const endIdx = Math.min(arr.length - 1, Math.ceil((mouseX - startX + radius) / BUCKET));
      for (let i = startIdx; i <= endIdx; i++) {
        const bx = startX + i * BUCKET;
        const dist = Math.abs(bx - mouseX);
        if (dist < radius) {
          arr[i] = Math.max(0, arr[i] - strength * (1 - dist / radius));
        }
      }
    }

    function handlePointerMove(e) {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      mouse.active = true;

      if (mouse.y > height - MAX_FLOOR_PILE - 52) {
        meltPile(floorPile, 0, mouse.x, 54, 3.6);
      }
      for (const l of ledges) {
        if (
          mouse.x >= l.left - 36 &&
          mouse.x <= l.right + 36 &&
          mouse.y >= l.top - 40 &&
          mouse.y <= l.top + 32
        ) {
          meltPile(l.pile, l.left, mouse.x, 42, 2.8);
        }
      }
    }

    function handlePointerLeave() {
      mouse.active = false;
      mouse.x = -999;
      mouse.y = -999;
    }

    function drawSnowBank(arr, startX, baseY, maxH) {
      let hasAny = false;
      for (let i = 0; i < arr.length; i++) {
        if (arr[i] > 0.25) {
          hasAny = true;
          break;
        }
      }
      if (!hasAny) return;

      ctx.beginPath();
      ctx.moveTo(startX, baseY);
      for (let i = 0; i < arr.length; i++) {
        const x = startX + i * BUCKET;
        const y = baseY - arr[i];
        if (i === 0) ctx.lineTo(x, y);
        else {
          const prevX = startX + (i - 1) * BUCKET;
          const prevY = baseY - arr[i - 1];
          ctx.quadraticCurveTo(prevX, prevY, (prevX + x) / 2, (prevY + y) / 2);
        }
      }
      ctx.lineTo(startX + (arr.length - 1) * BUCKET, baseY);
      ctx.closePath();

      const grad = ctx.createLinearGradient(0, baseY - maxH, 0, baseY);
      grad.addColorStop(0, "rgba(255, 252, 245, 0.92)");
      grad.addColorStop(1, "rgba(226, 238, 245, 0.72)");
      ctx.fillStyle = grad;
      ctx.fill();
    }

    function deposit(arr, idx, maxH, amount) {
      arr[idx] = Math.min(maxH, arr[idx] + amount);
      if (idx > 0) arr[idx - 1] = Math.min(maxH, arr[idx - 1] + amount * 0.45);
      if (idx < arr.length - 1) arr[idx + 1] = Math.min(maxH, arr[idx + 1] + amount * 0.45);
    }

    scanLedges();
    const scanTimer = setInterval(scanLedges, 280);
    window.addEventListener("resize", handleResize);
    window.addEventListener("scroll", scanLedges, { passive: true });
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerleave", handlePointerLeave);

    let rafId = 0;

    function tick() {
      if (document.hidden) {
        rafId = requestAnimationFrame(tick);
        return;
      }

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        const prevY = f.y;
        f.phase += 0.015;
        f.x += f.vx + Math.sin(f.phase) * 0.25;
        f.y += f.vy;

        if (mouse.active) {
          const dx = f.x - mouse.x;
          const dy = f.y - mouse.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 6400 && d2 > 1) {
            const d = Math.sqrt(d2);
            const push = (80 - d) / 80;
            f.x += (dx / d) * push * 2.2;
            f.y += (dy / d) * push * 0.8;
          }
        }

        if (f.x < -10) f.x = width + 10;
        if (f.x > width + 10) f.x = -10;

        // Check collision with card top ledges
        let landed = false;
        let insideCard = false;
        for (let j = 0; j < ledges.length; j++) {
          const l = ledges[j];
          if (f.x >= l.left + 4 && f.x <= l.right - 4) {
            const li = Math.min(l.pile.length - 1, Math.max(0, Math.floor((f.x - l.left) / BUCKET)));
            const surfaceY = l.top - l.pile[li];
            if (prevY <= l.top + 3 && f.y >= surfaceY) {
              deposit(l.pile, li, MAX_LEDGE_PILE, f.r * 0.26);
              flakes[i] = makeFlake(width, height, false);
              landed = true;
              break;
            }
            if (f.y > l.top && f.y < l.bottom && f.x >= l.cardLeft + 4 && f.x <= l.cardRight - 4) {
              insideCard = true;
            }
          }
        }
        if (landed) continue;

        // Floor collision
        const bIdx = Math.min(floorPile.length - 1, Math.max(0, Math.floor(f.x / BUCKET)));
        if (f.y >= height - floorPile[bIdx]) {
          deposit(floorPile, bIdx, MAX_FLOOR_PILE, f.r * 0.3);
          flakes[i] = makeFlake(width, height, false);
          continue;
        }

        // Skip drawing snowflakes over card interiors so text stays 100% clean
        if (insideCard) continue;

        ctx.beginPath();
        ctx.fillStyle = `rgba(255, 250, 240, ${f.opacity})`;
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw accumulated snow on top of each card ledge
      for (const l of ledges) {
        drawSnowBank(l.pile, l.left, l.top + 2, MAX_LEDGE_PILE);
      }

      // Draw bottom floor snow bank
      drawSnowBank(floorPile, 0, height, MAX_FLOOR_PILE);

      rafId = requestAnimationFrame(tick);
    }

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      clearInterval(scanTimer);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("scroll", scanLedges);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerleave", handlePointerLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: "fixed",
        inset: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        zIndex: 4,
      }}
    />
  );
}
