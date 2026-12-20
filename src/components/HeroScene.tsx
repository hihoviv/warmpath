export type DayPeriod = 'morning' | 'afternoon' | 'evening';

export const dayPeriod = (d = new Date()): DayPeriod => {
  const h = d.getHours();
  return h >= 5 && h < 12 ? 'morning' : h >= 12 && h < 18 ? 'afternoon' : 'evening';
};

/**
 * Quiet, abstract backdrop for the Today greeting: layered ridgelines and one fine path
 * ending in a small warm light. Colors come from CSS variables (time of day, dark mode).
 * Decorative only; hidden in high contrast mode.
 */
export function HeroScene() {
  return (
    <svg aria-hidden className="hero-scene absolute bottom-0 right-0 w-full" style={{ aspectRatio: '4 / 1', minHeight: 110 }} viewBox="0 0 1200 300" preserveAspectRatio="xMaxYMax slice">
      <path d="M0 210 C160 180 260 196 400 172 C540 148 640 186 780 164 C920 142 1040 160 1200 138 V300 H0 Z" style={{ fill: 'var(--ridge-1)' }} />
      <path d="M0 246 C180 226 330 244 500 226 C680 207 820 232 980 212 C1080 200 1150 206 1200 200 V300 H0 Z" style={{ fill: 'var(--ridge-2)' }} />
      <path d="M0 278 C220 262 420 280 640 266 C860 252 1020 266 1200 254 V300 H0 Z" style={{ fill: 'var(--ridge-3)' }} />
      {/* The path: a fine dotted line to a warm point of light */}
      <path d="M520 300 C600 270 700 262 800 246 C880 233 930 222 968 206" fill="none" style={{ stroke: 'var(--path)' }} strokeWidth="1.5" strokeLinecap="round" strokeDasharray="1 7" />
      <circle cx="972" cy="204" r="18" style={{ fill: 'var(--path)', opacity: 0.16 }} />
      <circle cx="972" cy="204" r="3.5" style={{ fill: 'var(--path)' }} />
    </svg>
  );
}
