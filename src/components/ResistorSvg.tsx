import { forwardRef } from 'react';
import { type BandCount, COLOR_DEFS, type ResistorColor } from '../core/colorCode';

interface ResistorSvgProps {
  bandCount: BandCount;
  bands: ResistorColor[];
  labels?: string[];
  activeSlot?: number | null;
  onSelectSlot?: (slotIndex: number) => void;
  compact?: boolean;
  className?: string;
}

function getBandPositions(bandCount: BandCount): number[] {
  switch (bandCount) {
    case 3:
      return [176, 224, 272];
    case 4:
      return [172, 218, 264, 344];
    case 5:
      return [162, 202, 242, 282, 348];
    case 6:
      return [154, 190, 226, 262, 318, 360];
  }
}

export const ResistorSvg = forwardRef<SVGSVGElement, ResistorSvgProps>(
  ({ bandCount, bands, labels, activeSlot = null, onSelectSlot, compact = false, className = '' }, ref) => {
    const positions = getBandPositions(bandCount);
    const bodyFill = bandCount >= 5 ? '#38bdf8' : '#e6cfa9';
    const bodyStroke = bandCount >= 5 ? '#0284c7' : '#a16207';
    const capFill = bandCount >= 5 ? '#0ea5e9' : '#d6b685';
    const bandWidth = bandCount === 6 ? 19 : 22;

    return (
      <svg
        ref={ref}
        viewBox={compact ? '60 36 400 108' : '0 0 520 185'}
        className={`w-full h-auto select-none ${className}`}
        role="img"
        aria-label="Axial resistor color code diagram"
      >
        <defs>
          <linearGradient id="dlLeadGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#cbd5e1" />
            <stop offset="45%" stopColor="#f8fafc" />
            <stop offset="100%" stopColor="#64748b" />
          </linearGradient>
          <linearGradient id="dlBodyShade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.34" />
            <stop offset="28%" stopColor="#ffffff" stopOpacity="0.08" />
            <stop offset="72%" stopColor="#000000" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.28" />
          </linearGradient>
          <clipPath id="dlBodyClip">
            <path d="M128,60 C128,46 144,44 166,44 L354,44 C376,44 392,46 392,60 L392,120 C392,134 376,136 354,136 L166,136 C144,136 128,134 128,120 Z" />
          </clipPath>
        </defs>

        {/* Axial metallic leads */}
        <rect x="20" y="83" width="118" height="14" rx="4" fill="url(#dlLeadGrad)" stroke="#64748b" strokeWidth="1" />
        <rect x="382" y="83" width="118" height="14" rx="4" fill="url(#dlLeadGrad)" stroke="#64748b" strokeWidth="1" />

        {/* Resistor body base */}
        <path
          d="M128,60 C128,46 144,44 166,44 L354,44 C376,44 392,46 392,60 L392,120 C392,134 376,136 354,136 L166,136 C144,136 128,134 128,120 Z"
          fill={bodyFill}
          stroke={bodyStroke}
          strokeWidth="2"
        />
        {/* Slightly raised end caps */}
        <g clipPath="url(#dlBodyClip)">
          <rect x="128" y="44" width="22" height="92" fill={capFill} opacity="0.65" />
          <rect x="370" y="44" width="22" height="92" fill={capFill} opacity="0.65" />

          {/* Color bands */}
          {positions.map((x, idx) => {
            const colorId = bands[idx] ?? 'none';
            const def = COLOR_DEFS[colorId];
            const isNone = colorId === 'none';
            const isActive = activeSlot === idx;
            return (
              <g
                key={idx}
                onClick={onSelectSlot ? () => onSelectSlot(idx) : undefined}
                style={{ cursor: onSelectSlot ? 'pointer' : 'default' }}
              >
                <rect
                  x={x - bandWidth / 2}
                  y="42"
                  width={bandWidth}
                  height="96"
                  fill={isNone ? 'transparent' : def.hex}
                  stroke={isNone ? '#64748b' : isActive ? '#0f766e' : 'rgba(15,23,42,0.18)'}
                  strokeDasharray={isNone ? '4 3' : undefined}
                  strokeWidth={isActive ? 2.5 : 1}
                />
                {colorId === 'gold' && (
                  <rect x={x - bandWidth / 2 + 3} y="42" width="5" height="96" fill="#fef08a" opacity="0.45" />
                )}
                {colorId === 'silver' && (
                  <rect x={x - bandWidth / 2 + 3} y="42" width="5" height="96" fill="#ffffff" opacity="0.55" />
                )}
              </g>
            );
          })}

          {/* Gloss and shading */}
          <rect x="128" y="44" width="264" height="92" fill="url(#dlBodyShade)" pointerEvents="none" />
          <rect x="148" y="54" width="224" height="7" rx="3.5" fill="#ffffff" opacity="0.28" pointerEvents="none" />
        </g>

        {/* Outer contour highlight */}
        <path
          d="M128,60 C128,46 144,44 166,44 L354,44 C376,44 392,46 392,60 L392,120 C392,134 376,136 354,136 L166,136 C144,136 128,134 128,120 Z"
          fill="none"
          stroke={bodyStroke}
          strokeWidth="2"
          pointerEvents="none"
        />

        {/* Band labels underneath */}
        {!compact &&
          positions.map((x, idx) => {
            const colorId = bands[idx] ?? 'none';
            const def = COLOR_DEFS[colorId];
            const isActive = activeSlot === idx;
            return (
              <g
                key={`lbl-${idx}`}
                onClick={onSelectSlot ? () => onSelectSlot(idx) : undefined}
                style={{ cursor: onSelectSlot ? 'pointer' : 'default' }}
              >
                <line
                  x1={x}
                  y1="138"
                  x2={x}
                  y2="150"
                  stroke={isActive ? '#0d9488' : '#94a3b8'}
                  strokeWidth={isActive ? 2 : 1.2}
                />
                <circle
                  cx={x}
                  cy="151"
                  r="3"
                  fill={colorId === 'none' ? 'transparent' : def.hex}
                  stroke="#64748b"
                  strokeWidth="1"
                />
                {labels?.[idx] && (
                  <text
                    x={x}
                    y="168"
                    textAnchor="middle"
                    fontSize="10"
                    fontFamily="Inter, system-ui, sans-serif"
                    fontWeight={isActive ? 700 : 500}
                    fill={isActive ? '#0d9488' : '#64748b'}
                  >
                    {labels[idx]}
                  </text>
                )}
              </g>
            );
          })}
      </svg>
    );
  },
);

ResistorSvg.displayName = 'ResistorSvg';
