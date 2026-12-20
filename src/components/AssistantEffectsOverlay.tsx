import { useEffect, useRef, useState } from 'react';
import { Heart, Music, PawPrint, Sparkles } from 'lucide-react';

export type BurstKind = 'confetti' | 'dogs' | 'hearts' | 'music';

export interface ActiveBurst {
  id: number;
  kind: BurstKind;
}

const DOG_THUMBS = [
  './assets/dogs/together_window.jpg',
  './assets/dogs/puppy_plush.jpg',
  './assets/dogs/puppy_bed.jpg',
  './assets/dogs/golden_rug.jpg',
  './assets/dogs/golden_snow.jpg',
  './assets/dogs/golden_garden.jpg',
];

const CONFETTI_COLORS = ['#a86c70', '#5d6e54', '#d9a441', '#c75b5b', '#4d7c8a', '#e8b4a6'];

interface FloatingItem {
  id: number;
  left: number;
  delay: number;
  dur: number;
  driftX: number;
  spin: number;
  dogSrc?: string;
}

export function AssistantEffectsOverlay({ burst }: { burst: ActiveBurst | null }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [floaters, setFloaters] = useState<{ kind: BurstKind; items: FloatingItem[] } | null>(null);

  useEffect(() => {
    if (!burst) {
      setFloaters(null);
      return;
    }

    if (burst.kind === 'confetti') {
      setFloaters(null);
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = window.innerWidth;
      const height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.scale(dpr, dpr);

      const pieces = Array.from({ length: 120 }, () => ({
        x: Math.random() * width,
        y: -20 - Math.random() * height * 0.45,
        vx: (Math.random() - 0.5) * 3.6,
        vy: 3.2 + Math.random() * 4.5,
        w: 6 + Math.random() * 7,
        h: 4 + Math.random() * 5,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.22,
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
      }));

      let raf = 0;
      const start = performance.now();
      const maxMs = 4600;

      const draw = (now: number) => {
        const elapsed = now - start;
        ctx.clearRect(0, 0, width, height);
        const fade = elapsed > 3600 ? Math.max(0, 1 - (elapsed - 3600) / 1000) : 1;
        ctx.globalAlpha = fade;

        for (const p of pieces) {
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.04;
          p.rot += p.vrot;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
          ctx.restore();
        }

        if (elapsed < maxMs) {
          raf = window.requestAnimationFrame(draw);
        } else {
          ctx.clearRect(0, 0, width, height);
        }
      };

      raf = window.requestAnimationFrame(draw);
      return () => {
        window.cancelAnimationFrame(raf);
        ctx.clearRect(0, 0, width, height);
      };
    }

    const count = burst.kind === 'dogs' ? 12 : 22;
    const items: FloatingItem[] = Array.from({ length: count }, (_, idx) => ({
      id: burst.id * 100 + idx,
      left: 6 + Math.random() * 88,
      delay: Math.random() * 1.1,
      dur: 3.1 + Math.random() * 1.7,
      driftX: (Math.random() - 0.5) * 90,
      spin: (Math.random() - 0.5) * 40,
      dogSrc: burst.kind === 'dogs' ? DOG_THUMBS[idx % DOG_THUMBS.length] : undefined,
    }));
    setFloaters({ kind: burst.kind, items });

    const timer = window.setTimeout(() => setFloaters(null), 5600);
    return () => window.clearTimeout(timer);
  }, [burst]);

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-[70] ${
          burst?.kind === 'confetti' ? 'block' : 'hidden'
        }`}
      />
      {floaters && (
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[70] overflow-hidden">
          {floaters.items.map((item) => {
            const style = {
              left: `${item.left}%`,
              bottom: '-80px',
              animationDelay: `${item.delay}s`,
              '--dur': `${item.dur}s`,
              '--drift-x': `${item.driftX}px`,
              '--spin': `${item.spin}deg`,
            } as React.CSSProperties;

            if (floaters.kind === 'dogs' && item.dogSrc) {
              return (
                <div
                  key={item.id}
                  style={style}
                  className="assistant-float absolute rounded-lg border-2 border-white bg-white p-1 shadow-lg"
                >
                  <img
                    src={item.dogSrc}
                    alt=""
                    className="h-14 w-14 rounded-md object-cover sm:h-16 sm:w-16"
                  />
                </div>
              );
            }

            if (floaters.kind === 'hearts') {
              return (
                <div
                  key={item.id}
                  style={style}
                  className="assistant-float absolute text-rose drop-shadow-sm"
                >
                  <Heart className="h-8 w-8 fill-rose/85 sm:h-10 sm:w-10" />
                </div>
              );
            }

            if (floaters.kind === 'music') {
              return (
                <div
                  key={item.id}
                  style={style}
                  className="assistant-float absolute text-sage-dark drop-shadow-sm"
                >
                  {item.id % 2 === 0 ? (
                    <Music className="h-8 w-8 sm:h-9 sm:w-9" />
                  ) : (
                    <Sparkles className="h-7 w-7 text-rose sm:h-8 sm:w-8" />
                  )}
                </div>
              );
            }

            return (
              <div
                key={item.id}
                style={style}
                className="assistant-float absolute text-sage-dark"
              >
                <PawPrint className="h-7 w-7" />
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
