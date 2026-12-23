import { useEffect, useRef, useState } from "react";
import { MOUTHS, type Sound, airPath, moveTongue, tonguePath } from "./mouth";
import { prefersReducedMotion } from "./timecode";

const MOVE_MS = 520;

export function Mouth({ sound }: { sound: Sound }) {
  const shape = MOUTHS[sound];
  const [tongue, setTongue] = useState(shape.tongue);
  const latest = useRef(tongue);

  useEffect(() => {
    const goal = MOUTHS[sound].tongue;
    const show = (next: typeof goal) => {
      latest.current = next;
      setTongue(next);
    };
    if (prefersReducedMotion()) {
      show(goal);
      return;
    }
    const from = latest.current;
    const started = performance.now();
    let frame = 0;
    const move = (now: number) => {
      const share = Math.min(1, Math.max(0, now - started) / MOVE_MS);
      show(moveTongue(from, goal, 1 - (1 - share) ** 3));
      if (share < 1) {
        frame = requestAnimationFrame(move);
      }
    };
    frame = requestAnimationFrame(move);
    return () => cancelAnimationFrame(frame);
  }, [sound]);

  return (
    <svg
      className="pf-mouth"
      viewBox="100 226 500 324"
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label={`Side view of the mouth: ${shape.how}.`}
    >
      <path
        fill="#ffd0bd"
        d="M4000 0H250C206 60 196 130 190 176Q184 200 160 226L116 268Q106 286 134 292L164 296Q172 308 158 322Q130 332 136 348Q144 360 176 358L176 380Q142 378 140 396Q144 414 170 416Q176 432 158 456Q152 506 214 528Q290 548 330 566Q346 590 340 700H4000Z"
      />
      <path fill="#f6b59f" d="M4000 0H450Q540 180 530 380T560 700H4000Z" />
      <path
        fill="#e88f86"
        d="M152 272Q206 206 322 210Q424 212 462 262L448 296Q418 272 330 264Q246 266 204 284Q172 292 152 272Z"
      />
      <path
        className="pf-folds"
        d="M196 262Q270 226 360 236Q410 242 432 262M230 270Q300 246 380 260"
      />
      <path
        fill="#5b0d2b"
        d="M172 360L198 350L212 330Q250 290 330 284Q396 284 424 340L432 384Q446 350 454 304L456 258Q476 258 488 280L496 700H402L396 584Q376 520 330 508L214 446Q198 428 198 410L172 380Z"
      />
      <path
        fill="#ff9c8f"
        d="M204 326Q246 280 330 272Q408 272 434 334Q446 362 436 390Q424 392 420 366Q408 306 330 300Q258 302 214 340Z"
      />
      <path fill="#fff" d="M181 318L206 322Q206 336 197 351Q187 353 184 343Z" />
      <path fill="#fff" d="M183 420L206 420Q206 396 198 380Q189 376 187 388Z" />
      <path fill="#ff9c8f" d="M180 420Q196 412 214 422L236 452 214 470Q186 462 180 440Z" />
      <path className="pf-tongue" d={tonguePath(tongue)} />
      {shape.air > 0 ? (
        <path className="pf-air" d={airPath(tongue)} strokeWidth={shape.air} />
      ) : null}
      <g className="pf-cords" data-voiced={shape.voiced}>
        <path d="M404 532h42M454 532h38" />
      </g>
      <text x="508" y="538">
        {shape.voiced ? "voice on" : "voice off"}
      </text>
    </svg>
  );
}
