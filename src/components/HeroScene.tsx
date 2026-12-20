import { useId } from 'react';

export type DayPeriod = 'morning' | 'afternoon' | 'evening';

export const dayPeriod = (d = new Date()): DayPeriod => {
  const h = d.getHours();
  return h >= 5 && h < 12 ? 'morning' : h >= 12 && h < 18 ? 'afternoon' : 'evening';
};

// Pine tree: x position, base y, height.
const TREES: [number, number, number][] = [
  [70, 228, 58], [108, 234, 44], [880, 196, 40], [910, 200, 52], [946, 198, 34], [1110, 214, 60], [1150, 220, 44],
];

/**
 * Decorative winter landscape behind the Today greeting: a winding path leading to a
 * warm-lit house. Colors come from CSS variables, so the sky follows the time of day and
 * dark mode. Hidden from screen readers; switched off in high contrast mode.
 */
export function HeroScene({ period }: { period: DayPeriod }) {
  const id = useId().replace(/:/g, '');
  const night = period === 'evening';
  return (
    <svg aria-hidden className="hero-scene absolute bottom-0 right-0 w-full" style={{ aspectRatio: '4 / 1', minHeight: 140 }} viewBox="0 0 1200 300" preserveAspectRatio="xMaxYMax slice">
      <defs>
        <linearGradient id={`path${id}`} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" style={{ stopColor: 'var(--path)', stopOpacity: 0.95 }} />
          <stop offset="1" style={{ stopColor: 'var(--path)', stopOpacity: 0.55 }} />
        </linearGradient>
        <radialGradient id={`glow${id}`}>
          <stop offset="0" stopColor="#ffcf7a" stopOpacity="0.75" />
          <stop offset="1" stopColor="#ffcf7a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`sun${id}`}>
          <stop offset="0" style={{ stopColor: 'var(--sun)', stopOpacity: 0.9 }} />
          <stop offset="1" style={{ stopColor: 'var(--sun)', stopOpacity: 0 }} />
        </radialGradient>
      </defs>

      {[[640, 40], [720, 78], [812, 30], [900, 64], [1010, 36], [1090, 82], [560, 70], [1160, 30]].map(([x, y], i) => (
        <circle key={i} className="hero-star" cx={x} cy={y} r={i % 3 ? 1.3 : 1.9} fill="#fff" style={{ animationDelay: `${i * 0.7}s` }} />
      ))}
      <circle cx="1120" cy={night ? 60 : period === 'morning' ? 95 : 60} r="90" fill={`url(#sun${id})`} />
      <circle cx="1120" cy={night ? 60 : period === 'morning' ? 95 : 60} r={night ? 20 : 26} style={{ fill: 'var(--sun)' }} />
      {night && <circle cx="1129" cy="54" r="18" style={{ fill: 'var(--sky-mid)' }} />}

      {/* Far mountains */}
      <path d="M0 205 L120 150 L210 185 L330 120 L450 180 L560 140 L690 190 L820 130 L940 175 L1060 135 L1200 170 V300 H0 Z" style={{ fill: 'var(--far)' }} />
      <path d="M330 120 L360 135 L345 138 L330 131 L315 140 L300 134 Z M820 130 L850 146 L833 148 L820 141 L806 150 L792 143 Z M1060 135 L1088 150 L1072 152 L1060 145 L1047 153 Z" style={{ fill: 'var(--snow)', opacity: 0.9 }} />
      {/* Snowy hills */}
      <path d="M0 235 C200 195 380 225 560 215 C740 205 860 175 1000 185 C1100 192 1160 205 1200 200 V300 H0 Z" style={{ fill: 'var(--hill)' }} />
      <path d="M0 262 C180 240 420 270 640 255 C840 242 1020 250 1200 238 V300 H0 Z" style={{ fill: 'var(--snow)' }} />

      {/* The warm path, winding up to the house */}
      <path d="M330 300 C380 272 520 268 560 250 C610 228 760 226 830 212 C880 202 920 196 952 190 L962 193 C930 202 900 210 850 222 C780 240 640 250 600 266 C560 282 470 290 440 300 Z" fill={`url(#path${id})`} />
      {[[468, 286], [560, 262], [680, 238], [790, 222], [890, 203]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="2.4" fill="#ffd58a" className="hero-lamp" style={{ animationDelay: `${i * 0.4}s` }} />
      ))}

      {/* Trees */}
      {TREES.map(([x, y, h], i) => (
        <g key={i}>
          <path d={`M${x} ${y - h} L${x + h * 0.32} ${y} L${x - h * 0.32} ${y} Z`} style={{ fill: 'var(--tree)' }} />
          <path d={`M${x} ${y - h} L${x + h * 0.14} ${y - h * 0.58} L${x - h * 0.14} ${y - h * 0.58} Z`} style={{ fill: 'var(--snow)', opacity: 0.85 }} />
        </g>
      ))}

      {/* House with a lit window */}
      <circle cx="985" cy="180" r="70" fill={`url(#glow${id})`} className="hero-glow" />
      <g transform="translate(958 150)">
        <rect x="4" y="18" width="50" height="34" rx="2" style={{ fill: 'var(--house)' }} />
        <path d="M-4 20 L29 -4 L62 20 Z" style={{ fill: 'var(--roof)' }} />
        <path d="M-4 20 L29 -4 L62 20 L56 20 L29 1 L2 20 Z" style={{ fill: 'var(--snow)' }} />
        <rect x="40" y="-2" width="7" height="12" style={{ fill: 'var(--roof)' }} />
        <rect x="13" y="27" width="12" height="11" rx="1.5" fill="#ffc861" />
        <rect x="33" y="31" width="11" height="21" rx="1.5" fill="#ffb347" />
      </g>
    </svg>
  );
}
