"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Pause, Play, X } from "lucide-react";

function time(seconds: number) {
  const ticks = Math.round(seconds * 100);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(Math.floor(ticks / 6000))}:${pad(Math.floor(ticks / 100) % 60)}.${pad(ticks % 100)}`;
}

async function snapshot(video: HTMLVideoElement) {
  const canvas = document.createElement("canvas");
  const scale = Math.min(
    1,
    1920 / Math.max(video.videoWidth, video.videoHeight),
  );
  canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
  canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
  const context = canvas.getContext("2d");
  if (!context)
    throw Error("Cannot capture this frame. Try uploading an image.");
  context.drawImage(video, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", 0.95),
  );
  if (!blob) throw Error("Could not create the image. Try another frame.");
  return new File([blob], "cover.jpg", { type: "image/jpeg" });
}

export default function FramePicker({
  src,
  name,
  onUse,
  onCancel,
}: {
  src: string;
  name: string;
  onUse: (file: File, report: (progress: number) => void) => Promise<void>;
  onCancel: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const player = useRef<HTMLVideoElement>(null);
  const [duration, setDuration] = useState(0);
  const [position, setPosition] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [ready, setReady] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");
  const saving = progress !== null;

  useEffect(() => {
    const box = dialog.current!;
    box.showModal();
    return () => box.close();
  }, []);

  function seek(seconds: number) {
    const video = player.current!;
    video.pause();
    const next = Math.max(0, Math.min(seconds, duration));
    if (next === video.currentTime) return;
    setReady(false);
    setPosition(next);
    video.currentTime = next;
  }

  function sync() {
    const video = player.current!;
    if (video.seeking || video.readyState < 2) return;
    setPosition(video.currentTime);
    setReady(true);
  }

  async function capture() {
    const video = player.current!;
    if (saving || video.seeking || video.readyState < 2) return;
    video.pause();
    setProgress(0);
    setError("");
    try {
      await onUse(await snapshot(video), setProgress);
    } catch (err) {
      setProgress(null);
      setError(
        err instanceof DOMException && err.name === "SecurityError"
          ? "This video host blocks frame capture. Upload an image instead."
          : err instanceof Error
            ? err.message
            : "Could not save the frame.",
      );
    }
  }

  return (
    <dialog
      ref={dialog}
      className="frame-picker"
      aria-labelledby="frame-heading"
      onCancel={(event) => {
        event.preventDefault();
        if (!saving) onCancel();
      }}
    >
      <div className="frame-heading">
        <h2 id="frame-heading">Choose a {name.toLowerCase()} frame</h2>
        <button
          type="button"
          aria-label="Close frame picker"
          disabled={saving}
          onClick={onCancel}
        >
          <X size={18} />
        </button>
      </div>
      <video
        ref={player}
        className={name === "Cover" ? "gallery-crop" : undefined}
        aria-label="Frame preview"
        crossOrigin="anonymous"
        src={src}
        muted
        playsInline
        preload="auto"
        onLoadedMetadata={(e) => {
          const video = e.currentTarget;
          if (Number.isFinite(video.duration)) {
            setDuration(video.duration);
            video.currentTime = Math.min(1.5, video.duration / 2);
          }
        }}
        onLoadedData={sync}
        onSeeked={sync}
        onTimeUpdate={sync}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onError={() => {
          setReady(false);
          setError(
            "Unable to load this video for frame selection. You can still upload a cover image.",
          );
        }}
      />
      <input
        type="range"
        aria-label="Frame position"
        aria-valuetext={time(position)}
        min={0}
        step={0.01}
        max={duration}
        value={position}
        disabled={!duration || saving}
        onChange={(event) => seek(event.currentTarget.valueAsNumber)}
      />
      <div className="frame-controls">
        <button
          type="button"
          aria-label={playing ? "Pause preview" : "Play preview"}
          disabled={!ready || saving}
          onClick={() => {
            const video = player.current!;
            if (video.paused)
              void video
                .play()
                .catch(() => setError("Preview playback was interrupted."));
            else video.pause();
          }}
        >
          {playing ? <Pause size={17} /> : <Play size={17} />}
        </button>
        {[-1, 1].map((direction) => {
          const label =
            direction < 0 ? "Back 0.05 seconds" : "Forward 0.05 seconds";
          return (
            <button
              type="button"
              key={direction}
              title={label}
              aria-label={label}
              disabled={!duration || saving}
              onClick={() =>
                seek(player.current!.currentTime + direction * 0.05)
              }
            >
              {direction < 0 ? (
                <ChevronLeft size={18} />
              ) : (
                <ChevronRight size={18} />
              )}
            </button>
          );
        })}
        <span>
          {time(position)} <span>/ {time(duration)}</span>
        </span>
      </div>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <div className="frame-actions">
        <p className="muted">
          Drag to scrub. Use the arrows for fine adjustments.
        </p>
        <button type="button" disabled={saving} onClick={onCancel}>
          Cancel
        </button>
        <button
          type="button"
          className="orange"
          disabled={!ready || saving}
          onClick={capture}
        >
          <Check size={16} /> {saving ? `Saving ${progress}%` : "Use frame"}
        </button>
      </div>
    </dialog>
  );
}
