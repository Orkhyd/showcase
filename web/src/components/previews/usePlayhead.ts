import { useCallback, useEffect, useRef, useState } from "react";

const LONGEST_STEP = 0.1;

export interface Playhead {
  time: number;
  playing: boolean;
  seek: (seconds: number) => void;
  play: (until?: number) => void;
  pause: () => void;
}

export function usePlayhead(start: number, end: number): Playhead {
  const [time, setTime] = useState(start);
  const [playing, setPlaying] = useState(false);
  const stopAt = useRef(end);

  useEffect(() => {
    if (!playing) {
      return;
    }
    let last = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const step = Math.min(LONGEST_STEP, Math.max(0, now - last) / 1000);
      last = now;
      setTime((value) => Math.min(stopAt.current, value + step));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  useEffect(() => {
    if (playing && time >= stopAt.current) {
      setPlaying(false);
    }
  }, [playing, time]);

  const seek = useCallback(
    (seconds: number) => {
      stopAt.current = end;
      setTime(Math.min(end, Math.max(0, seconds)));
    },
    [end],
  );

  const play = useCallback(
    (until = end) => {
      stopAt.current = until;
      setTime((value) => (value >= end ? 0 : value));
      setPlaying(true);
    },
    [end],
  );

  const pause = useCallback(() => setPlaying(false), []);

  return { time, playing, seek, play, pause };
}
