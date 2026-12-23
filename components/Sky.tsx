"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Content } from "@/lib/content";
import "./sky.css";

export function useMotionPreference() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const key = "gm-full-motion";
    let full = false;
    function update() {
      const request = location.hash;
      try {
        full = localStorage.getItem(key) === "yes";
      } catch {}
      if (request === "#motion=on" || request === "#motion=system") {
        full = request === "#motion=on";
        try {
          if (full) localStorage.setItem(key, "yes");
          else localStorage.removeItem(key);
        } catch {}
        history.replaceState(
          history.state,
          "",
          location.pathname + location.search,
        );
      }
      document.documentElement.toggleAttribute("data-full-motion", full);
      setReduced(!full && media.matches);
    }
    update();
    media.addEventListener("change", update);
    window.addEventListener("hashchange", update);
    window.addEventListener("storage", update);
    window.addEventListener("pageshow", update);
    return () => {
      media.removeEventListener("change", update);
      window.removeEventListener("hashchange", update);
      window.removeEventListener("storage", update);
      window.removeEventListener("pageshow", update);
      document.documentElement.removeAttribute("data-full-motion");
    };
  }, []);
  return reduced;
}

// Stable star positions let the server and client render the same sky.
function stars(seed: number, count: number) {
  let value = seed;
  const rnd = () => {
    value = (value * 16807) % 2147483647;
    return value / 2147483647;
  };
  return Array.from({ length: count }, (_, j) => (
    <circle
      key={j}
      cx={Math.floor(rnd() * 1600)}
      cy={Math.floor(rnd() * 740)}
      r={j % 12 === 0 ? 1.45 : 0.45 + rnd() * 0.65}
      opacity={0.26 + rnd() * 0.72}
    />
  ));
}
const distant = stars(725, 180),
  near = stars(917, 66);
type Props = {
  appearance: Content["appearance"];
  moving: boolean;
  paused: boolean;
};
export function Sky({ appearance: a, moving, paused }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const sky = ref.current;
    if (!sky || !moving || paused || !a.skyStrength) return;
    let frame = 0;
    function move(e: PointerEvent) {
      if (e.pointerType !== "mouse" || sky!.getBoundingClientRect().bottom < 0)
        return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        sky!.style.setProperty(
          "--sx",
          ((e.clientX / window.innerWidth - 0.5) * 30).toFixed(1) + "px",
        );
        sky!.style.setProperty(
          "--sy",
          ((e.clientY / window.innerHeight - 0.5) * 18).toFixed(1) + "px",
        );
      });
    }
    const observer = new IntersectionObserver(([entry]) =>
      sky.toggleAttribute("data-away", !entry.isIntersecting),
    );
    observer.observe(sky);
    window.addEventListener("pointermove", move, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("pointermove", move);
      cancelAnimationFrame(frame);
    };
  }, [moving, paused, a.skyStrength]);
  const style = {
    "--sky": a.skyTint,
    "--strength": a.skyStrength / 100,
  } as CSSProperties;
  return (
    <>
      {a.skyStrength > 0 && (
        <div
          aria-hidden
          className="edge-light"
          style={style}
          data-paused={paused}
        />
      )}
      <div
        aria-hidden
        ref={ref}
        className="sky"
        data-paused={paused}
        style={style}
      >
        {a.background && <img src={a.background} alt="" fetchPriority="high" />}
        {a.skyStrength > 0 && (
          <div className="orbit">
            <div className="horizon">
              <i />
              <i />
            </div>
            <svg
              viewBox="0 0 1600 740"
              preserveAspectRatio="xMidYMin slice"
              focusable="false"
            >
              <g>{distant}</g>
              <g>{near}</g>
            </svg>
            <div className="streaks">
              <i />
              <i />
            </div>
          </div>
        )}
      </div>
    </>
  );
}
