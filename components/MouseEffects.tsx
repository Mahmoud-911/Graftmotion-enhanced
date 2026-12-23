"use client";

import { useEffect, useRef, type RefObject } from "react";
import { motion, useSpring } from "motion/react";
import { MousePointer2, Play } from "lucide-react";
import "./mouse-effects.css";

const finePointer = "(hover: hover) and (pointer: fine)";

export function canHover() {
  return window.matchMedia(finePointer).matches;
}

// Each pin stays attached to its rotating note. Its child moves in page axes.
export function NoteCursor({
  follow,
  second,
}: {
  follow: boolean;
  second: boolean;
}) {
  const anchor = useRef<HTMLSpanElement>(null);
  const spring = second
    ? { stiffness: 105, damping: 19 }
    : { stiffness: 195, damping: 24 };
  const x = useSpring(0, spring);
  const y = useSpring(0, spring);
  useEffect(() => {
    const pin = anchor.current!;
    const intro = pin.closest<HTMLElement>(".intro")!;
    if (!follow || !canHover()) {
      x.jump(0);
      y.jump(0);
      return;
    }
    function rest() {
      pin.classList.remove("chasing");
      x.set(0);
      y.set(0);
    }
    function chase(e: PointerEvent) {
      if (e.pointerType !== "mouse" || !pin.offsetWidth) return;
      const origin = pin.getBoundingClientRect();
      pin.classList.add("chasing");
      const side = second ? 1 : -1;
      x.set(e.clientX - origin.left + side * 37 - 12);
      y.set(e.clientY - origin.top + side * 26 - 12);
    }
    intro.addEventListener("pointermove", chase);
    intro.addEventListener("pointerleave", rest);
    window.addEventListener("blur", rest);
    window.addEventListener("scroll", rest, { passive: true });
    window.addEventListener("resize", rest);
    return () => {
      pin.classList.remove("chasing");
      intro.removeEventListener("pointermove", chase);
      intro.removeEventListener("pointerleave", rest);
      window.removeEventListener("blur", rest);
      window.removeEventListener("scroll", rest);
      window.removeEventListener("resize", rest);
    };
  }, [follow, second, x, y]);
  return (
    <span ref={anchor} className="note-pin" aria-hidden="true">
      <motion.span style={{ x, y }}>
        <MousePointer2 size={24} strokeWidth={1.5} />
      </motion.span>
    </span>
  );
}

const followSpring = { stiffness: 530, damping: 35, mass: 0.65 };
export function MouseEffects({
  root,
  cursor,
  glass,
  instant,
}: {
  instant: boolean;
  root: RefObject<HTMLElement | null>;
  cursor: boolean;
  glass: boolean;
}) {
  const pointer = useRef<HTMLDivElement>(null);
  const x = useSpring(0, followSpring);
  const y = useSpring(0, followSpring);
  useEffect(() => {
    const page = root.current!;
    const dot = pointer.current!;
    const media = window.matchMedia(finePointer);
    let surface: HTMLElement | null = null;
    let frame = 0;
    function clearSurface() {
      if (!surface) return;
      surface.removeAttribute("data-lit");
      for (const prop of ["--shine-x", "--shine-y", "--pull-x", "--pull-y"])
        surface.style.removeProperty(prop);
      surface = null;
    }
    function hide() {
      cancelAnimationFrame(frame);
      dot.removeAttribute("data-mode");
      clearSurface();
    }
    function move(e: PointerEvent) {
      if (
        e.pointerType !== "mouse" ||
        !media.matches ||
        !(e.target instanceof Element)
      )
        return hide();
      const target = e.target;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (cursor) {
          const mode = target.closest(".project")
            ? "play"
            : target.closest(".reel")
              ? "hidden"
              : target.closest("a,button,summary")
                ? "link"
                : "dot";
          if (instant || !dot.dataset.mode) {
            x.jump(e.clientX);
            y.jump(e.clientY);
          } else {
            x.set(e.clientX);
            y.set(e.clientY);
          }
          if (dot.dataset.mode !== mode) dot.dataset.mode = mode;
        }
        if (!glass) return;
        const next = target.closest<HTMLElement>(
          ".pill,.nav-cta,.panel,.notes aside,.project",
        );
        if (next !== surface) {
          clearSurface();
          surface = next;
        }
        if (!surface) return;
        const rect = surface.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width;
        const py = (e.clientY - rect.top) / rect.height;
        const style = surface.style;
        surface.dataset.lit = "";
        style.setProperty("--shine-x", px * 100 + "%");
        style.setProperty("--shine-y", py * 100 + "%");
        if (surface.matches(".pill,.nav-cta")) {
          style.setProperty("--pull-x", (px - 0.5) * 14 + "px");
          style.setProperty("--pull-y", (py - 0.5) * 9 + "px");
        }
      });
    }
    page.addEventListener("pointermove", move);
    page.addEventListener("pointerleave", hide);
    window.addEventListener("blur", hide);
    window.addEventListener("scroll", hide, { passive: true });
    media.addEventListener("change", hide);
    return () => {
      hide();
      page.removeEventListener("pointermove", move);
      page.removeEventListener("pointerleave", hide);
      window.removeEventListener("blur", hide);
      window.removeEventListener("scroll", hide);
      media.removeEventListener("change", hide);
    };
  }, [root, cursor, glass, instant, x, y]);
  return (
    <motion.div
      className="pointer"
      aria-hidden="true"
      ref={pointer}
      style={{ x, y }}
    >
      <span>
        <Play size={18} fill="currentColor" />
      </span>
    </motion.div>
  );
}
