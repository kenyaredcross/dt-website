"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { type TeamMember } from "../data/content";
import { fileUrl } from "../lib/files";

/**
 * Team "washing line": photo cards hang by clips from a drooping string and
 * drift along it. Drag to scrub (with momentum); cards tilt with the string and
 * swing with the speed. Click a card (without dragging) to open the profile.
 */

const AUTO_SPEED = 20;          // px per second, leftward
const TILE_BG = ["#fde2e0", "#ececec", "#ED1C24", "#0a0a0a"];
const TILE_FG = ["#0a0a0a", "#0a0a0a", "#fff", "#fff"];

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
}

export default function TeamGarland({ team }: { team: TeamMember[] }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const cardRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const dragged = useRef(false);
  const [copies, setCopies] = useState(team.length ? 2 : 0);
  const [geo, setGeo] = useState({ cw: 210, gap: 44, sag: 70, top: 28, height: 502 });

  // how many repeats of the team keep the line full at the current width
  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap || !team.length) return;
    const measure = () => {
      const W = wrap.clientWidth;
      const small = W < 640;
      const cw = small ? 150 : 210;
      const gap = small ? 30 : 44;
      const sag = small ? 42 : 70;
      const top = small ? 22 : 28;
      const cardH = cw * 1.25 + (small ? 62 : 74);
      setGeo({ cw, gap, sag, top, height: Math.round(top + sag + cardH + 36) });
      const S = cw + gap;
      setCopies(Math.max(2, Math.ceil((W + 3 * S) / (team.length * S))));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [team.length]);

  const items = Array.from({ length: copies * team.length }, (_, k) => team[k % team.length]);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap || !items.length) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const { cw, gap, sag, top, height } = geo;
    const cardH = height - top - sag - 36;
    const S = cw + gap;
    const T = items.length * S;              // length of one full loop
    const n = items.length;
    let W = wrap.clientWidth;
    let offset = 0, vel = 0, last = performance.now(), raf = 0, visible = true;
    const drag = { on: false, x: 0, startX: 0, lastT: 0 };
    const pointer = { x: 0, y: 0, vx: 0, t: 0, card: -1 };

    // per-card physics: clip pull (dx, dy) as springs, and the card as a pendulum (angle)
    const dx = new Float32Array(n), vdx = new Float32Array(n);
    const dy = new Float32Array(n), vdy = new Float32Array(n);
    const ang = new Float32Array(n), vang = new Float32Array(n);
    const cxs = new Float32Array(n);         // current clip x of each card

    // resting string: a parabola that dips in the middle
    const restY = (x: number) => top + sag * (1 - ((x - W / 2) / (W / 2)) ** 2);
    const slopeAt = (x: number) => (-2 * sag * (x - W / 2)) / (W / 2) ** 2;
    // a pulled clip drags the line down around it, so neighbours sag with it
    const spread = S * 0.75;
    const lineY = (x: number) => {
      let y = restY(x);
      for (let k = 0; k < n; k++) if (Math.abs(dy[k]) > 0.2) y += dy[k] * Math.exp(-(((x - cxs[k]) / spread) ** 2));
      return y;
    };

    function drawString() {
      let d = "";
      for (let x = -40; x <= W + 40; x += 16) d += `${d ? "L" : "M"}${x.toFixed(1)},${lineY(x).toFixed(1)}`;
      pathRef.current?.setAttribute("d", d);
    }

    function frame(now: number) {
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      if (!drag.on) {
        offset += (reduce ? 0 : AUTO_SPEED) * dt + vel * dt;
        vel *= Math.pow(0.9, dt * 60);       // momentum decays after a drag
        if (Math.abs(vel) < 2) vel = 0;
      }
      const t = now / 1000;
      const scrollLean = Math.max(-14, Math.min(14, -(vel + (drag.on || reduce ? 0 : AUTO_SPEED)) * 0.02));
      const rect = wrap!.getBoundingClientRect();
      const px = pointer.x - rect.left, py = pointer.y - rect.top;

      for (let k = 0; k < n; k++) {
        const x = ((((k * S - offset) % T) + T) % T) - S;   // left edge, wraps round
        cxs[k] = x + cw / 2;
      }
      for (let k = 0; k < n; k++) {
        const el = cardRefs.current[k];
        if (!el) continue;
        const cx = cxs[k];
        const held = k === pointer.card && !drag.on && !reduce;

        // pull: the clip follows the hand (mostly down, a little sideways), then springs back
        const pivot = restY(cx);
        const tdx = held ? Math.max(-16, Math.min(16, (px - cx) * 0.14)) : 0;
        const tdy = held ? Math.max(6, Math.min(30, 14 + (py - (pivot + cardH * 0.5)) * 0.18)) : 0;
        vdx[k] += ((tdx - dx[k]) * 170 - vdx[k] * 8) * dt; dx[k] += vdx[k] * dt;
        vdy[k] += ((tdy - dy[k]) * 170 - vdy[k] * 8) * dt; dy[k] += vdy[k] * dt;

        // pendulum: rests at the string's slope (capped) plus a gentle sway, swings when pushed
        const tilt = Math.max(-12, Math.min(12, (Math.atan(slopeAt(cx)) * 180) / Math.PI));
        const rest = tilt + scrollLean + (reduce ? 0 : Math.sin(t * 1.3 + k * 1.7) * 1.1) + dx[k] * 0.5;
        if (reduce) { ang[k] = tilt; vang[k] = 0; }
        else { vang[k] += (-(ang[k] - rest) * 48 - vang[k] * 4.2) * dt; ang[k] += vang[k] * dt; }

        el.style.transform = `translate(${(cx - cw / 2 + dx[k]).toFixed(1)}px, ${(lineY(cx) - 8).toFixed(1)}px) rotate(${ang[k].toFixed(2)}deg)`;
      }
      drawString();
    }

    function loop(now: number) {
      raf = requestAnimationFrame(loop);
      if (!visible) { last = now; return; }
      frame(now);
    }

    const cardIndex = (target: EventTarget | null) => {
      const el = (target as HTMLElement | null)?.closest?.(".tg-card") as HTMLElement | null;
      return el ? Number(el.dataset.k) : -1;
    };

    // hover: pull the card under the hand; brushing across a card pushes it into a swing
    const onHover = (e: PointerEvent) => {
      const now = performance.now();
      const dts = Math.max(0.008, (now - pointer.t) / 1000);
      pointer.vx = pointer.vx * 0.5 + ((e.clientX - pointer.x) / dts) * 0.5;
      pointer.x = e.clientX; pointer.y = e.clientY; pointer.t = now;
      const k = drag.on ? -1 : cardIndex(e.target);
      pointer.card = k;
      if (k >= 0 && !reduce) {
        // push harder the lower down the card the hand is (longer lever from the clip)
        const r = wrap.getBoundingClientRect();
        const lever = Math.max(0.15, Math.min(1, (e.clientY - r.top - restY(cxs[k])) / cardH));
        vang[k] += Math.max(-60, Math.min(60, pointer.vx * 0.012 * lever));
      }
    };
    const onLeave = () => { pointer.card = -1; };

    // dragging (mouse, touch, pen)
    const onDown = (e: PointerEvent) => {
      drag.on = true; drag.x = drag.startX = e.clientX; drag.lastT = performance.now();
      dragged.current = false; vel = 0;
      wrap.classList.add("grabbing");
      // no pointer capture yet: capturing now would send a plain click to the
      // line instead of the card, so it happens once the pointer has moved
    };
    const onMove = (e: PointerEvent) => {
      onHover(e);
      if (!drag.on) return;
      const now = performance.now();
      const ddx = e.clientX - drag.x;
      offset -= ddx;
      const dts = Math.max(0.008, (now - drag.lastT) / 1000);
      vel = vel * 0.6 + (-ddx / dts) * 0.4;   // smoothed px/s, used for momentum on release
      drag.x = e.clientX; drag.lastT = now;
      if (!dragged.current && Math.abs(e.clientX - drag.startX) > 6) {
        dragged.current = true;                 // a real drag: keep following even off the line
        pointer.card = -1;
        wrap.setPointerCapture(e.pointerId);
      }
      if (reduce) frame(now);
    };
    const onUp = (e: PointerEvent) => {
      if (!drag.on) return;
      drag.on = false;
      wrap.classList.remove("grabbing");
      if (wrap.hasPointerCapture(e.pointerId)) wrap.releasePointerCapture(e.pointerId);
      vel = Math.max(-2400, Math.min(2400, vel));
    };
    wrap.addEventListener("pointerdown", onDown);
    wrap.addEventListener("pointermove", onMove);
    wrap.addEventListener("pointerup", onUp);
    wrap.addEventListener("pointercancel", onUp);
    wrap.addEventListener("pointerleave", onLeave);

    const ro = new ResizeObserver(() => { W = wrap.clientWidth; frame(performance.now()); });
    ro.observe(wrap);
    const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; }, { rootMargin: "120px" });
    io.observe(wrap);
    frame(performance.now());
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      wrap.removeEventListener("pointerdown", onDown);
      wrap.removeEventListener("pointermove", onMove);
      wrap.removeEventListener("pointerup", onUp);
      wrap.removeEventListener("pointercancel", onUp);
      wrap.removeEventListener("pointerleave", onLeave);
    };
  }, [items.length, geo]);

  if (!team.length) return null;

  return (
    <div
      className="tg"
      ref={wrapRef}
      style={{ height: geo.height, "--tg-cw": `${geo.cw}px` } as React.CSSProperties}
      aria-label="Team members"
    >
      <svg className="tg-string" aria-hidden="true">
        <path ref={pathRef} />
      </svg>
      {items.map((m, k) => {
        const copy = k >= team.length;            // repeats exist only to fill the loop
        const photo = fileUrl(m.photo);
        const i = k % team.length;
        return (
          <Link
            key={`${m.s}-${k}`}
            href={`/team/${m.s}`}
            className="tg-card"
            data-k={k}
            ref={(el) => { cardRefs.current[k] = el; }}
            draggable={false}
            tabIndex={copy ? -1 : undefined}
            aria-hidden={copy || undefined}
            onClick={(e) => { if (dragged.current) e.preventDefault(); }}
          >
            <span className="tg-clip" aria-hidden="true" />
            <span className="tg-photo" style={photo ? undefined : { background: TILE_BG[i % 4], color: TILE_FG[i % 4] }}>
              {photo ? <img src={photo} alt="" draggable={false} /> : <span className="tg-ini">{m.i || initials(m.n)}</span>}
            </span>
            <b>{m.n}</b>
            <em>{m.r}</em>
          </Link>
        );
      })}
    </div>
  );
}
