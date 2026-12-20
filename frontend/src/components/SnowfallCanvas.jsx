import { useEffect, useRef } from "react";

/**
 * Lightweight 60fps HTML5 Canvas snowfall:
 * - Soft snowflakes fall gently under gravity with subtle horizontal drift
 * - Accumulates softly along the bottom edge of the screen
 * - Moving the cursor pushes nearby flakes & melts accumulated snow underneath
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
    const MAX_PILE = 28;
    let pile = new Float32Array(Math.ceil(width / BUCKET) + 1);

    const FLAKE_COUNT = Math.min(95, Math.max(45, Math.floor(width / 16)));
    const flakes = Array.from({ length: FLAKE_COUNT }, () => makeFlake(width, height, true));

    const mouse = { x: -999, y: -999, active: false };

    function makeFlake(w, h, randomY = false) {
      return {
        x: Math.random() * w,
        y: randomY ? Math.random() * h : -10 - Math.random() * 60,
        r: 1.2 + Math.random() * 2.6,
        vy: 0.45 + Math.random() * 1.15,
        vx: (Math.random() - 0.5) * 0.45,
        phase: Math.random() * Math.PI * 2,
        opacity: 0.4 + Math.random() * 0.5,
      };
    }

    function handleResize() {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
      pile = new Float32Array(Math.ceil(width / BUCKET) + 1);
    }

    function handlePointerMove(e) {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      mouse.active = true;

      // Melt accumulated snow near the cursor
      if (mouse.y > height - MAX_PILE - 56) {
        const radius = 52;
        const startIdx = Math.max(0, Math.floor((mouse.x - radius) / BUCKET));
        const endIdx = Math.min(pile.length - 1, Math.ceil((mouse.x + radius) / BUCKET));
        for (let i = startIdx; i <= endIdx; i++) {
          const bx = i * BUCKET;
          const dist = Math.abs(bx - mouse.x);
          if (dist < radius) {
            const factor = 1 - dist / radius;
            pile[i] = Math.max(0, pile[i] - 3.6 * factor);
          }
        }
      }
    }

    function handlePointerLeave() {
      mouse.active = false;
      mouse.x = -999;
      mouse.y = -999;
    }

    window.addEventListener("resize", handleResize);
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerleave", handlePointerLeave);

    let rafId = 0;

    function tick() {
      if (document.hidden) {
        rafId = requestAnimationFrame(tick);
        return;
      }

      ctx.clearRect(0, 0, width, height);

      // Update & draw falling flakes
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.phase += 0.015;
        f.x += f.vx + Math.sin(f.phase) * 0.25;
        f.y += f.vy;

        // Gentle cursor scatter for falling snow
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

        const bIdx = Math.min(pile.length - 1, Math.max(0, Math.floor(f.x / BUCKET)));
        const groundY = height - pile[bIdx];

        if (f.y >= groundY) {
          // Deposit snow into the bottom bank (smoothed to neighbors)
          const add = f.r * 0.32;
          pile[bIdx] = Math.min(MAX_PILE, pile[bIdx] + add);
          if (bIdx > 0) pile[bIdx - 1] = Math.min(MAX_PILE, pile[bIdx - 1] + add * 0.45);
          if (bIdx < pile.length - 1) pile[bIdx + 1] = Math.min(MAX_PILE, pile[bIdx + 1] + add * 0.45);

          flakes[i] = makeFlake(width, height, false);
          continue;
        }

        ctx.beginPath();
        ctx.fillStyle = `rgba(255, 250, 240, ${f.opacity})`;
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw smooth accumulated snow bank at the bottom
      ctx.beginPath();
      ctx.moveTo(0, height);
      for (let i = 0; i < pile.length; i++) {
        const x = i * BUCKET;
        const y = height - pile[i];
        if (i === 0) ctx.lineTo(x, y);
        else {
          const prevX = (i - 1) * BUCKET;
          const prevY = height - pile[i - 1];
          ctx.quadraticCurveTo(prevX, prevY, (prevX + x) / 2, (prevY + y) / 2);
        }
      }
      ctx.lineTo(width, height);
      ctx.closePath();

      const grad = ctx.createLinearGradient(0, height - MAX_PILE, 0, height);
      grad.addColorStop(0, "rgba(255, 252, 245, 0.9)");
      grad.addColorStop(1, "rgba(226, 238, 245, 0.78)");
      ctx.fillStyle = grad;
      ctx.fill();

      rafId = requestAnimationFrame(tick);
    }

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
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
