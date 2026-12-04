// Product visual without stock or generated imagery: a woven kente pattern drawn with CSS
// gradients. Real seller photos replace this when they arrive from WhatsApp.
const PALETTES = [
  ["#c39a3d", "#c44a08", "#9b3b25", "#141414"],
  ["#d4ae4f", "#141414", "#c44a08", "#b0442a"],
  ["#c44a08", "#c39a3d", "#141414", "#9b3b25"],
];
function hash(s: string) { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; }

export function Swatch({ seed, className = "", label }: { seed: string; className?: string; label?: string }) {
  const p = PALETTES[hash(seed) % PALETTES.length];
  const w = 10 + (hash(seed + "w") % 8);
  const style: React.CSSProperties = {
    backgroundColor: p[0],
    backgroundImage: [
      `repeating-linear-gradient(90deg, ${p[1]} 0 ${w}px, transparent ${w}px ${w * 2}px, ${p[2]} ${w * 2}px ${w * 2 + 6}px, transparent ${w * 2 + 6}px ${w * 4}px)`,
      `repeating-linear-gradient(0deg, ${p[3]}cc 0 6px, transparent 6px ${w * 3}px, ${p[1]}99 ${w * 3}px ${w * 3 + 10}px, transparent ${w * 3 + 10}px ${w * 5}px)`,
    ].join(","),
  };
  return (
    <div className={`relative overflow-hidden ${className}`} style={style}>
      <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-white/10" />
      {label && <div className="absolute bottom-3 left-3 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur">{label}</div>}
    </div>
  );
}
