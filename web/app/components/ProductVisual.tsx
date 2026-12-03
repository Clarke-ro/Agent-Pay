import { Swatch } from "./Swatch";

/** Uses a real product photo when we have one; otherwise the CSS kente pattern. */
export function ProductVisual({
  src, seed, alt = "", className = "", imgClassName = "",
}: { src?: string | null; seed: string; alt?: string; className?: string; imgClassName?: string }) {
  if (src) {
    return (
      <div className={`relative overflow-hidden bg-[#1a1510] ${className}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt} className={`h-full w-full object-cover ${imgClassName}`} />
      </div>
    );
  }
  return <Swatch seed={seed} className={className} />;
}
