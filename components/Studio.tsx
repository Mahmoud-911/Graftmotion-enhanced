"use client";
import { useEffect, useRef, useState, type RefObject } from "react";
import { ArrowUpRight, Check, LoaderCircle } from "lucide-react";
import { motion } from "motion/react";
import type { Content, Entry } from "@/lib/content";
import type { EventData } from "@/lib/studio";
import "./studio.css";

function post(data: unknown) {
  return fetch("/api/studio", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-GM": "studio" },
    body: JSON.stringify(data),
    keepalive: true,
  });
}
function track(event: EventData) {
  if (
    navigator.doNotTrack !== "1" &&
    !(navigator as Navigator & { globalPrivacyControl?: boolean })
      .globalPrivacyControl
  )
    void post(event).catch(() => {});
}
export function useVisits(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    const timer = setTimeout(() => track({ kind: "visit" }), 250);
    return () => clearTimeout(timer);
  }, [enabled]);
}
export function usePlayback(
  ref: RefObject<HTMLVideoElement | null>,
  src: string,
  enabled: boolean,
) {
  useEffect(() => {
    const v = ref.current;
    if (!v || !src || !enabled) return;
    let last = v.currentTime,
      elapsed = 0,
      started = false;
    function flush() {
      const seconds = Math.floor(elapsed);
      if (seconds > 0) {
        track({ kind: "video", plays: 0, seconds, src });
        elapsed -= seconds;
      }
    }
    function start() {
      last = v!.currentTime;
      if (!started) {
        started = true;
        track({ kind: "video", plays: 1, seconds: 0, src });
      }
    }
    function tick() {
      const now = v!.currentTime,
        delta = now - last;
      if (started && !v!.seeking && delta > 0 && delta < 2 && !document.hidden)
        elapsed += delta / v!.playbackRate;
      last = now;
      if (elapsed >= 30) flush();
    }
    function seek() {
      last = v!.currentTime;
    }
    if (!v.paused && v.readyState >= 3) start();
    v.addEventListener("playing", start);
    v.addEventListener("timeupdate", tick);
    v.addEventListener("seeked", seek);
    v.addEventListener("ended", flush);
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", flush);
    return () => {
      v.removeEventListener("playing", start);
      v.removeEventListener("timeupdate", tick);
      v.removeEventListener("seeked", seek);
      v.removeEventListener("ended", flush);
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", flush);
      flush();
    };
  }, [ref, src, enabled]);
}
export function Glow({
  video,
  strength,
  src,
}: {
  video: RefObject<HTMLVideoElement | null>;
  strength: number;
  src: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const v = video.current,
      ctx = canvas.current?.getContext("2d");
    if (!v || !ctx || !strength) return;
    let timer = 0,
      visible = false;
    const draw = () => {
      window.clearTimeout(timer);
      if (!visible || document.hidden) return;
      if (v.readyState >= 2) ctx.drawImage(v, 0, 0, 24, 14);
      if (!v.paused && !v.ended) timer = window.setTimeout(draw, 150);
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      draw();
    });
    observer.observe(v);
    v.addEventListener("playing", draw);
    v.addEventListener("seeked", draw);
    document.addEventListener("visibilitychange", draw);
    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
      v.removeEventListener("playing", draw);
      v.removeEventListener("seeked", draw);
      document.removeEventListener("visibilitychange", draw);
    };
  }, [strength, src, video]);
  return strength ? (
    <canvas
      aria-hidden="true"
      width={24}
      height={14}
      ref={canvas}
      className="ambient"
      style={{ opacity: strength / 100 }}
    />
  ) : null;
}

export function GlassLinks({
  items,
  close,
  speed,
}: {
  items: Entry[];
  close: () => void;
  speed: number;
}) {
  const [over, set] = useState(-1);
  return (
    <div
      className="glass-links"
      onPointerLeave={() => set(-1)}
      onBlur={() => set(-1)}
    >
      {items.map((l, j) => (
        <a
          key={j}
          href={l.link}
          onClick={close}
          onPointerEnter={() => set(j)}
          onFocus={() => set(j)}
        >
          {over === j && speed > 0 && (
            <motion.span
              className="liquid-lens"
              aria-hidden
              layoutId="nav-lens"
              transition={{
                type: "spring",
                duration: speed / 1000,
                bounce: 0.16,
              }}
            />
          )}
          {l.title}
        </a>
      ))}
    </div>
  );
}
export function Inquiry({
  data,
  preview,
}: {
  data: Content;
  preview: boolean;
}) {
  const [state, change] = useState<"idle" | "pending" | "sent">("idle");
  const [error, warn] = useState("");
  const { studio: s } = data;
  const types = data.sections.services.items
    .filter((i) => !i.hidden && i.title)
    .map((i) => i.title);
  const form = useRef<HTMLFormElement>(null);
  return (
    <form
      ref={form}
      className="brief-form"
      id="inquiry"
      onSubmit={async (e) => {
        e.preventDefault();
        if (state === "pending" || preview) return;
        const fields = Object.fromEntries(new FormData(e.currentTarget));
        warn("");
        change("pending");
        try {
          const r = await post({ kind: "brief", fields });
          if (!r.ok)
            throw Error(
              r.status === 429
                ? "Please wait a few minutes before sending another brief."
                : r.status === 400
                  ? "Check your email and include at least 10 characters in your brief."
                  : "Couldn’t send your brief. Try again or use the email link.",
            );
          change("sent");
          form.current?.focus();
        } catch (e) {
          change("idle");
          warn(e instanceof Error ? e.message : "Please try again.");
        }
      }}
      tabIndex={-1}
    >
      {state === "sent" ? (
        <div role="status" className="brief-success">
          <Check size={30} />
          <h3>{s.success}</h3>
          <button className="pill" type="button" onClick={() => change("idle")}>
            Send another brief
          </button>
        </div>
      ) : (
        <>
          <h3>{s.formTitle}</h3>
          <div className="brief-fields">
            <label>
              Name
              <input
                name="name"
                autoComplete="name"
                required
                maxLength={120}
                placeholder="Your name"
              />
            </label>
            <label>
              Email
              <input
                name="email"
                type="email"
                autoComplete="email"
                required
                maxLength={254}
                placeholder="you@studio.com"
              />
            </label>
            <label>
              Project type
              <select name="type" required defaultValue="">
                <option disabled value="">
                  Choose a service
                </option>
                {types.map((t, j) => (
                  <option key={j}>{t.slice(0, 120)}</option>
                ))}
                <option>Other</option>
              </select>
            </label>
            <label>
              Budget
              <input
                name="budget"
                required
                maxLength={120}
                placeholder="Range or flexible"
              />
            </label>
            <label>
              Video length
              <input
                name="duration"
                required
                maxLength={120}
                placeholder="e.g. 30 seconds"
              />
            </label>
            <label>
              Deadline
              <input
                name="deadline"
                required
                maxLength={120}
                placeholder="Date or flexible"
              />
            </label>
          </div>
          <label>
            Project brief
            <textarea
              name="message"
              required
              rows={3}
              minLength={10}
              maxLength={3000}
              placeholder="What are you making, and who’s it for?"
            />
          </label>
          <input
            type="text"
            hidden
            tabIndex={-1}
            aria-hidden="true"
            name="website"
            autoComplete="off"
          />
          {error && <p role="alert">{error}</p>}
          <div className="brief-end">
            <small>
              {preview
                ? "Draft preview · Sending disabled"
                : "Sent privately to " + data.navigation.brand}
            </small>
            <button
              className="pill white"
              disabled={preview || state === "pending"}
            >
              {s.submit}
              {state === "pending" ? (
                <LoaderCircle size={18} />
              ) : (
                <ArrowUpRight size={18} />
              )}
            </button>
          </div>
        </>
      )}
    </form>
  );
}
