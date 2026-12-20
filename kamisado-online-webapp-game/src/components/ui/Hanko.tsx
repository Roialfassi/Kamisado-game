import type { Seal } from '../../lib/opponents.js';

/** A square name-seal avatar: carved border, one glyph, slightly uneven ink. */
export function Hanko({ seal, size = 40, tilt = false, className = '' }: { seal: Seal; size?: number; tilt?: boolean; className?: string }) {
  const latin = /^[A-Z0-9?]$/.test(seal.kanji);
  return (
    <span
      aria-hidden="true"
      className={`relative grid shrink-0 place-items-center overflow-hidden ${className}`}
      style={{
        width: size,
        height: size,
        borderRadius: Math.max(4, size * 0.14),
        background: `radial-gradient(120% 90% at 30% 20%, rgba(255,255,255,0.14), transparent 55%), ${seal.ink}`,
        transform: tilt ? 'rotate(-3deg)' : undefined,
        boxShadow: 'inset 0 -2px 0 rgba(0,0,0,0.25), 0 1px 2px rgba(0,0,0,0.4)',
      }}
    >
      <span
        className="absolute"
        style={{
          inset: Math.max(2, size * 0.08),
          borderRadius: Math.max(2, size * 0.08),
          border: `${Math.max(1, size * 0.04)}px solid ${seal.glyph ?? 'rgba(250,240,225,0.88)'}`,
          opacity: 0.85,
        }}
      />
      <span
        className={latin ? 'font-sans font-black' : 'font-brand font-extrabold'}
        style={{ fontSize: size * (latin ? 0.46 : 0.5), lineHeight: 1, color: seal.glyph ?? '#faf0e1', textShadow: '0 1px 0 rgba(0,0,0,0.25)' }}
      >
        {seal.kanji}
      </span>
    </span>
  );
}
