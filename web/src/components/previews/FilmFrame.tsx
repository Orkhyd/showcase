import { memo, useLayoutEffect, useRef, useState } from "react";
import { drawFilm } from "./nocturne";

const RATIO = 2.39;
const SHARPEST = 1600;

interface FilmFrameProps {
  at: number;
  label?: string;
  pixels?: number;
}

export const FilmFrame = memo(function FilmFrame({ at, label, pixels }: FilmFrameProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [measured, setMeasured] = useState(0);
  const width = pixels ?? measured;

  useLayoutEffect(() => {
    const node = canvas.current;
    if (!node || pixels) {
      return;
    }
    const measure = () => {
      const density = Math.min(2, window.devicePixelRatio);
      setMeasured(Math.min(SHARPEST, Math.round(node.clientWidth * density)));
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(node);
    return () => watch.disconnect();
  }, [pixels]);

  useLayoutEffect(() => {
    const node = canvas.current;
    if (!node || width === 0) {
      return;
    }
    if (node.width !== width) {
      node.width = width;
      node.height = Math.round(width / RATIO);
    }
    drawFilm(node, at);
  }, [at, width]);

  return label ? (
    <canvas ref={canvas} className="film" role="img" aria-label={label} />
  ) : (
    <canvas ref={canvas} className="film" />
  );
});
