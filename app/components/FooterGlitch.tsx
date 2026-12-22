"use client";
import { useEffect, useRef } from "react";

/**
 * Animated, interactive band above the footer: the page dissolves into a grid
 * of monospace characters and a jagged black "skyline" that rises into the
 * footer. The skyline swells under the pointer, letters near it scramble, and a
 * click or tap sends a ripple outward. Decorative only (aria-hidden).
 */

const PHRASE =
  "KENYA RED CROSS · DIGITAL TRANSFORMATION · CONNECTING PEOPLE, DATA AND TECHNOLOGY · " +
  "REACHING COMMUNITIES IN EVERY COUNTY · BUILT IN NAIROBI · HUMANITY, POWERED BY DIGITAL · ";
const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789·:.-+/#";
const INK = "#0a0a0a";
const RED = "#ED1C24";
const FPS = 20;

interface Ripple { x: number; y: number; t0: number }

export default function FooterGlitch() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let cols = 0, rows = 0, cw = 0, ch = 0, W = 0, H = 0;
    let seeds = new Float32Array(0);           // per-cell random value, refreshed now and then
    const pointer = { x: -1, y: -1, active: false, sx: -1, sy: -1, strength: 0 };
    const ripples: Ripple[] = [];
    let raf = 0, last = 0, visible = false;
    const start = performance.now();

    const glyph = (v: number) => GLYPHS[Math.floor(v * GLYPHS.length) % GLYPHS.length];

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = wrap!.clientWidth;
      H = wrap!.clientHeight;
      canvas!.width = Math.round(W * dpr);
      canvas!.height = Math.round(H * dpr);
      canvas!.style.width = `${W}px`;
      canvas!.style.height = `${H}px`;
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      const size = W < 640 ? 11 : 13;
      ctx!.font = `700 ${size}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
      cw = Math.ceil(ctx!.measureText("M").width) + 1;
      ch = Math.round(size * 1.75);
      cols = Math.ceil(W / cw) + 1;
      rows = Math.ceil(H / ch);
      seeds = new Float32Array(cols * rows).map(() => Math.random());
      draw(performance.now());
    }

    // Row (from the top) where the black begins in column c at time t, before any interaction.
    function baseline(c: number, t: number) {
      const w =
        0.50 +
        0.16 * Math.sin(c * 0.045 + t * 0.35) +
        0.11 * Math.sin(c * 0.13 - t * 0.6) +
        0.07 * Math.sin(c * 0.31 + t * 1.1);
      return w * rows;
    }

    function draw(now: number) {
      const t = reduce ? 0 : (now - start) / 1000;
      ctx!.clearRect(0, 0, W, H);
      ctx!.textBaseline = "middle";
      ctx!.textAlign = "center";

      // pointer smoothing: the swell eases after the pointer and fades when it leaves
      if (pointer.sx < 0) { pointer.sx = pointer.x; pointer.sy = pointer.y; }
      pointer.sx += (pointer.x - pointer.sx) * 0.25;
      pointer.sy += (pointer.y - pointer.sy) * 0.25;
      pointer.strength += ((pointer.active ? 1 : 0) - pointer.strength) * 0.12;
      const pc = pointer.sx / cw, pr = pointer.sy / ch;

      // drop finished ripples
      for (let i = ripples.length - 1; i >= 0; i--) if (now - ripples[i].t0 > 1600) ripples.splice(i, 1);

      const shift = Math.floor(t * 3);           // slow drift of the phrase in the dark area
      const refresh = reduce ? 0 : 0.07;         // share of cells that re-roll each frame

      for (let c = 0; c < cols; c++) {
        let b = baseline(c, t);
        // swell under the pointer (gaussian across columns)
        if (pointer.strength > 0.01) {
          const d = c - pc;
          b -= pointer.strength * Math.min(rows * 0.45, 5.5) * Math.exp(-(d * d) / 90);
        }
        // ripples: a ring travelling outward that lifts the black as it passes
        for (const rp of ripples) {
          const age = (now - rp.t0) / 1000;
          const radius = age * 70;                 // columns per second
          const dist = Math.abs(c - rp.x / cw);
          const ring = Math.exp(-((dist - radius) ** 2) / 18);
          b -= ring * 4 * Math.max(0, 1 - age / 1.6);
        }
        b = Math.max(1.5, Math.min(rows - 2, b));
        const edge = Math.floor(b);
        const frac = b - edge;
        const x = c * cw + cw / 2;

        for (let r = 0; r < rows; r++) {
          const i = r * cols + c;
          if (Math.random() < refresh) seeds[i] = Math.random();
          const s = seeds[i];
          const y = r * ch + ch / 2;
          const near = pointer.strength > 0.05 ? Math.hypot(c - pc, (r - pr) * 2.2) : 99;
          const hot = near < 7;                    // letters near the pointer churn and may flash red
          const g = hot && !reduce && Math.random() < 0.5 ? glyph(Math.random()) : glyph(s);

          if (r > edge || (r === edge && s < frac)) {
            // dark area
            ctx!.fillStyle = INK;
            ctx!.fillRect(c * cw, r * ch, cw + 0.5, ch + 0.5);
            // letters fade out over the last few rows so the band melts into the plain footer
            const fade = Math.min(1, Math.max(0, (H - (r + 1) * ch) / (ch * 3.5)));
            if (fade <= 0.02) continue;
            ctx!.globalAlpha = fade;
            const depth = r - b;
            if (hot && s > 0.94 && near < 4) {
              // a few solid red cells right around the pointer
              ctx!.fillStyle = RED;
              ctx!.fillRect(c * cw, r * ch, cw + 0.5, ch + 0.5);
              ctx!.fillStyle = "#fff";
              ctx!.fillText(g, x, y);
            } else if (depth < 1.4 && s > 0.35) {
              // bright letters along the top of the black
              ctx!.fillStyle = hot && s > 0.65 ? RED : "#fff";
              ctx!.fillText(g, x, y);
            } else {
              const k = (c + r * 7 + shift) % PHRASE.length;
              const mutated = s > 0.97 || (hot && s > 0.7);
              ctx!.fillStyle = mutated ? (hot ? "rgba(237,28,36,.6)" : "rgba(255,255,255,.32)") : "rgba(255,255,255,.11)";
              ctx!.fillText(mutated ? g : PHRASE[k], x, y);
            }
            ctx!.globalAlpha = 1;
          } else {
            // light area: sparse letters that thin out away from the edge
            const gap = b - r;
            const p = 0.55 * Math.exp(-gap / 1.7) + (hot ? 0.35 : 0);
            if (s < p * 0.22) {
              // occasional black "pixel" breaking away from the skyline
              ctx!.fillStyle = INK;
              ctx!.fillRect(c * cw, r * ch, cw + 0.5, ch + 0.5);
              ctx!.fillStyle = "#fff";
              ctx!.fillText(g, x, y);
            } else if (s < p) {
              ctx!.fillStyle = hot && s < p * 0.55 ? RED : s > 0.985 ? RED : `rgba(10,10,10,${0.22 + 0.4 * Math.exp(-gap / 2.5)})`;
              ctx!.fillText(g, x, y);
            }
          }
        }
      }
    }

    function loop(now: number) {
      raf = requestAnimationFrame(loop);
      if (!visible || now - last < 1000 / FPS) return;
      last = now;
      draw(now);
    }

    // interaction (mouse, touch and pen)
    const toLocal = (e: PointerEvent) => {
      const r = canvas!.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const onMove = (e: PointerEvent) => { const p = toLocal(e); pointer.x = p.x; pointer.y = p.y; pointer.active = true; };
    const onLeave = () => { pointer.active = false; };
    const onDown = (e: PointerEvent) => {
      const p = toLocal(e);
      ripples.push({ x: p.x, y: p.y, t0: performance.now() });
      if (ripples.length > 6) ripples.shift();
      onMove(e);
      if (reduce) draw(performance.now());
    };
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointerleave", onLeave);
    canvas.addEventListener("pointercancel", onLeave);

    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; }, { rootMargin: "100px" });
    io.observe(wrap);
    resize();
    if (!reduce) raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("pointercancel", onLeave);
    };
  }, []);

  return (
    <div className="ft-glitch" ref={wrapRef} aria-hidden="true">
      <canvas ref={canvasRef} />
    </div>
  );
}
