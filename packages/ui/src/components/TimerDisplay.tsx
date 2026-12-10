import { useEffect, useRef, useState } from "react";
import { componentClass } from "./className";

export interface TimerDisplayProps {
  seconds: number;
  label: string;
  announceEverySeconds?: number;
  formatAnnouncement?: (seconds: number, formatted: string) => string;
  className?: string;
}

function formatTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
}

export function TimerDisplay({ seconds, label, announceEverySeconds = 0, formatAnnouncement, className }: TimerDisplayProps) {
  const time = Number.isFinite(seconds) ? Math.min(Number.MAX_SAFE_INTEGER, Math.max(0, Math.floor(seconds))) : 0;
  const interval = Number.isFinite(announceEverySeconds) ? Math.floor(announceEverySeconds) : 0;
  const [announcement, setAnnouncement] = useState("");
  const last = useRef({ time, interval, announcedAt: time });
  const formatted = formatTime(time);

  useEffect(() => {
    const previous = last.current;
    if (interval !== previous.interval) {
      last.current = { time, interval, announcedAt: time };
      setAnnouncement("");
    } else if (interval > 0 && (Math.abs(time - previous.announcedAt) >= interval || (time === 0 && previous.time > 0))) {
      last.current = { time, interval, announcedAt: time };
      setAnnouncement(formatAnnouncement?.(time, formatted) ?? `${label}: ${formatted}`);
    } else {
      last.current = { ...previous, time };
    }
  }, [time, interval, label, formatted, formatAnnouncement]);

  return (
    <>
      <span className={componentClass("sc-ui-timer", className)} role="timer" aria-label={label} aria-live="off">
        {formatted}
      </span>
      {interval > 0 && <span className="sc-ui-visually-hidden" role="status">{announcement}</span>}
    </>
  );
}
