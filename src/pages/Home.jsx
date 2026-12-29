import { useEffect, useRef } from 'react';
import Navbar from '../components/Navbar';
import WorkspaceScene from '../components/Workspacescene';

/**
 * Draws its text as particles that gather into place and scatter from the pointer.
 * The real text stays in the DOM (hidden visually) for layout and screen readers.
 */
function ParticleText({ text, colors = ['#ffffff'], gap = 3, size = 2 }) {
  const textRef = useRef(null);
  const canvasRef = useRef(null);
  const colorKey = colors.join(',');

  useEffect(() => {
    const el = textRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const PAD = 30; // room for particles to move outside the text box
    const palette = colorKey.split(',');
    const mouse = { x: -999, y: -999 };
    let particles = [];
    let width = 0;
    let height = 0;
    let frame;
    let cancelled = false;

    const build = () => {
      const box = el.getBoundingClientRect();
      if (!box.width) return;
      const dpr = window.devicePixelRatio || 1;
      width = Math.ceil(box.width) + PAD * 2;
      height = Math.ceil(box.height) + PAD * 2;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      // Draw the text offscreen, word by word, where the browser laid it out
      const off = document.createElement('canvas');
      off.width = width;
      off.height = height;
      const o = off.getContext('2d', { willReadFrequently: true });
      const style = getComputedStyle(el);
      o.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      if (style.letterSpacing !== 'normal') o.letterSpacing = style.letterSpacing;
      o.textBaseline = 'middle';

      const gradient = o.createLinearGradient(PAD, 0, width - PAD, 0);
      palette.forEach((c, i) =>
        gradient.addColorStop(palette.length > 1 ? i / (palette.length - 1) : 0, c)
      );
      o.fillStyle = gradient;

      const range = document.createRange();
      for (const match of text.matchAll(/\S+/g)) {
        range.setStart(el.firstChild, match.index);
        range.setEnd(el.firstChild, match.index + match[0].length);
        const r = range.getBoundingClientRect();
        o.fillText(match[0], r.left - box.left + PAD, r.top - box.top + r.height / 2 + PAD);
      }

      const { data } = o.getImageData(0, 0, width, height);
      particles = [];
      for (let y = 0; y < height; y += gap) {
        for (let x = 0; x < width; x += gap) {
          const i = (y * width + x) * 4;
          if (data[i + 3] > 100) {
            particles.push({
              x: Math.random() * width,
              y: Math.random() * height,
              tx: x,
              ty: y,
              vx: 0,
              vy: 0,
              color: `rgb(${data[i]},${data[i + 1]},${data[i + 2]})`,
            });
          }
        }
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      el.style.color = 'transparent';
    };

    const animate = () => {
      ctx.clearRect(0, 0, width, height);
      for (const p of particles) {
        const dx = p.x - mouse.x;
        const dy = p.y - mouse.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 40 && dist > 0) {
          const force = (40 - dist) / 40;
          p.vx += (dx / dist) * force * 2;
          p.vy += (dy / dist) * force * 2;
        }
        p.vx = (p.vx + (p.tx - p.x) * 0.03) * 0.84;
        p.vy = (p.vy + (p.ty - p.y) * 0.03) * 0.84;
        p.x += p.vx;
        p.y += p.vy;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, size, size);
      }
      frame = requestAnimationFrame(animate);
    };

    // Listen on window, since the hero has pointer-events-none
    const move = (e) => {
      const r = canvas.getBoundingClientRect();
      mouse.x = e.clientX - r.left;
      mouse.y = e.clientY - r.top;
    };
    window.addEventListener('pointermove', move);

    const observer = new ResizeObserver(build);
    document.fonts.ready.then(() => {
      if (cancelled) return;
      observer.observe(el);
      animate();
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('pointermove', move);
      el.style.color = '';
    };
  }, [text, colorKey, gap, size]);

  return (
    <span className="relative block">
      <span ref={textRef} className="block">{text}</span>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute max-w-none"
        style={{ left: -30, top: -30 }}
      />
    </span>
  );
}

const stars = [
  [1, 8, 12, '255,255,255', 0.9], [1.5, 17, 37, '180,255,210', 0.8], [1, 29, 8, '255,255,255', 0.7],
  [2, 41, 22, '220,255,235', 0.9], [1, 53, 11, '255,255,255', 0.6], [1, 64, 42, '180,255,210', 0.7],
  [1.5, 76, 16, '255,255,255', 0.9], [1, 88, 33, '220,255,235', 0.7], [1, 94, 7, '255,255,255', 0.8],
  [1, 12, 65, '180,255,210', 0.6], [1.5, 35, 78, '255,255,255', 0.6], [1, 72, 71, '220,255,235', 0.7],
  [1, 91, 83, '255,255,255', 0.7],
]
  .map(([s, x, y, c, a]) => `radial-gradient(${s}px ${s}px at ${x}% ${y}%, rgba(${c},${a}) 50%, transparent 100%)`)
  .join(', ');

const constellations = [
  { word: 'WORKSPACE', place: 'left-[3%] top-[10%] h-160px w-[48%]', box: [700, 160], count: 50, step: 13.4, base: 75, wave: 1.7, amp: 38, every: 5, size: 72, spacing: 8, textY: 105, glow: true },
  { word: 'DEALS', place: 'right-[-2%] top-[38%] h-170px w-[38%]', box: [500, 180], count: 35, step: 13.2, base: 90, wave: 1.8, amp: 40, every: 6, size: 90, spacing: 12, textY: 110 },
  { word: 'GROWTH', place: 'bottom-[5%] left-[30%] h-150px w-[45%]', box: [600, 160], count: 40, step: 14, base: 80, wave: 1.5, amp: 42, every: 5, size: 90, spacing: 12, textY: 110 },
];

export default function Home() {
  return (
    <main className="relative isolate min-h-screen overflow-hidden bg-[#020504] text-white">

      {/* Forest green ambient light from below */}
      <div
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          background: `
            radial-gradient(ellipse 100% 65% at 50% 110%, rgba(0,255,100,0.32), rgba(0,120,55,0.18) 35%, transparent 75%),
            radial-gradient(ellipse 75% 50% at 20% 100%, rgba(0,180,75,0.22), transparent 75%),
            radial-gradient(ellipse 70% 45% at 85% 100%, rgba(0,150,65,0.20), transparent 75%),
            linear-gradient(to bottom, #020504 0%, #030906 55%, #04140a 100%)
          `,
        }}
      />

      {/* Subtle green horizon glow */}
      <div
        className="pointer-events-none absolute bottom-0 left-0 z-0 h-[28%] w-full"
        style={{
          background: 'radial-gradient(ellipse 80% 20% at 50% 100%, rgba(0,255,100,0.25), transparent 75%)',
          filter: 'blur(25px)',
        }}
      />

      {/* Uneven starfield */}
      <div className="pointer-events-none absolute inset-0 z-0" style={{ backgroundImage: stars }} />

      {/* Constellation typography */}
      <div className="pointer-events-none absolute inset-0 z-1 select-none overflow-hidden">
        {constellations.map((c) => (
          <svg
            key={c.word}
            className={`absolute opacity-60 ${c.place}`}
            viewBox={`0 0 ${c.box[0]} ${c.box[1]}`}
            fill="none"
          >
            {c.glow && (
              <defs>
                <filter id="starGlow">
                  <feGaussianBlur stdDeviation="2" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>
            )}
            <g fill="#D7FFE6" filter={c.glow ? 'url(#starGlow)' : undefined}>
              {Array.from({ length: c.count }).map((_, i) => (
                <circle
                  key={i}
                  cx={20 + i * c.step}
                  cy={c.base + Math.sin(i * c.wave) * c.amp}
                  r={i % c.every === 0 ? 1.8 : 1}
                />
              ))}
            </g>
            <text
              x={c.box[0] / 2}
              y={c.textY}
              textAnchor="middle"
              fill="#A8FFC9"
              fillOpacity="0.035"
              fontSize={c.size}
              fontWeight="900"
              letterSpacing={c.spacing}
            >
              {c.word}
            </text>
          </svg>
        ))}
      </div>

      {/* Three.js scene */}
      <div className="absolute inset-0 z-2">
        <WorkspaceScene />
      </div>

      {/* Navbar */}
      <div className="relative z-20">
        <Navbar />
      </div>

      {/* Hero */}
      <section className="pointer-events-none absolute left-8 top-1/3 z-20 max-w-xl md:left-16">

        <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-950/40 px-4 py-2 text-xs font-medium tracking-widest text-emerald-300 backdrop-blur-md">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_10px_#34d399]" />
          YOUR BUSINESS. ONE WORKSPACE.
        </span>

        <h1 className="text-3xl font-semibold leading-tight tracking-tight text-white md:text-5xl">
          <ParticleText text="OneSpace Workspace" colors={['#ffffff', '#d1fae5', '#34d399']} gap={2} size={1.7} />
        </h1>

        <p className="mt-6 max-w-md text-base leading-7 text-white/60 md:text-lg">
          <ParticleText text="One space, multiple possibilities." colors={['#a7b5ae']} gap={1} size={1} />
        </p>

        <a
          href="/register"
          className="pointer-events-auto mt-8 inline-flex items-center gap-3 rounded-xl border border-emerald-400/30 bg-emerald-600/90 px-7 py-3.5 font-semibold text-white shadow-[0_0_30px_rgba(16,185,129,0.15)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-emerald-500 hover:shadow-[0_0_40px_rgba(16,185,129,0.3)]"
        >
          Get Started
        </a>

      </section>
    </main>
  );
}