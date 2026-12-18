import type { VideoRecord } from '../types/archive'

interface DemoThumbArtProps {
  video: VideoRecord
}

export function DemoThumbArt({ video }: DemoThumbArtProps) {
  const scene = video.demoScene || video.category.toLowerCase()

  const accent =
    scene === 'cctv-garage' || video.category === 'SURVEILLANCE'
      ? '#38BDF8'
      : scene === 'briefing-ops' || video.category === 'BRIEFING'
        ? '#34D399'
        : '#E5A93C'

  const bgGradient =
    scene === 'cctv-garage' || video.category === 'SURVEILLANCE'
      ? 'from-[#09121B] via-[#0B1018] to-[#06080C]'
      : scene === 'briefing-ops' || video.category === 'BRIEFING'
        ? 'from-[#091713] via-[#0B1114] to-[#07090D]'
        : 'from-[#18130B] via-[#0D0F14] to-[#07080B]'

  return (
    <div
      className={`relative h-full w-full overflow-hidden bg-gradient-to-br ${bgGradient}`}
    >
      {/* Fine tactical SVG overlay */}
      <svg
        viewBox="0 0 640 360"
        className="h-full w-full opacity-75"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <pattern
            id={`grid-${video.id}`}
            width="32"
            height="32"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 32 0 L 0 0 0 32"
              fill="none"
              stroke={accent}
              strokeOpacity="0.11"
              strokeWidth="1"
            />
          </pattern>
        </defs>
        <rect width="640" height="360" fill={`url(#grid-${video.id})`} />

        {/* Subtle horizon & lens rings */}
        <circle
          cx="320"
          cy="180"
          r="98"
          fill="none"
          stroke={accent}
          strokeOpacity="0.22"
          strokeDasharray="6 6"
          strokeWidth="1.2"
        />
        <circle
          cx="320"
          cy="180"
          r="52"
          fill="none"
          stroke={accent}
          strokeOpacity="0.3"
          strokeWidth="1"
        />
        <line
          x1="150"
          y1="180"
          x2="255"
          y2="180"
          stroke={accent}
          strokeOpacity="0.28"
          strokeWidth="1"
        />
        <line
          x1="385"
          y1="180"
          x2="490"
          y2="180"
          stroke={accent}
          strokeOpacity="0.28"
          strokeWidth="1"
        />
        <line
          x1="320"
          y1="62"
          x2="320"
          y2="122"
          stroke={accent}
          strokeOpacity="0.28"
          strokeWidth="1"
        />
        <line
          x1="320"
          y1="238"
          x2="320"
          y2="298"
          stroke={accent}
          strokeOpacity="0.28"
          strokeWidth="1"
        />

        {/* Scene-specific silhouette accents */}
        {scene === 'briefing-ops' || video.category === 'BRIEFING' ? (
          <g stroke={accent} strokeOpacity="0.45" strokeWidth="2">
            {Array.from({ length: 28 }).map((_, i) => {
              const h = 14 + ((i * 23) % 44)
              return (
                <line
                  key={i}
                  x1={182 + i * 10}
                  y1={180 - h / 2}
                  x2={182 + i * 10}
                  y2={180 + h / 2}
                />
              )
            })}
          </g>
        ) : (
          <g stroke={accent} strokeOpacity="0.32" fill="none" strokeWidth="1.2">
            <rect x="64" y="54" width="512" height="252" strokeOpacity="0.16" />
            <path d="M64 84 V54 H94 M546 54 H576 V84 M576 276 V306 H546 M94 306 H64 V276" />
          </g>
        )}
      </svg>

      {/* Subtle centered telemetry stamp */}
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-mono text-[10px] tracking-[0.28em] text-slate-400/90 uppercase">
          {video.category} // FLUX ARCHIVÉ
        </span>
        <span className="mt-1 font-mono text-xs font-semibold tracking-[0.2em] text-white/75">
          {video.caseCode}
        </span>
      </div>
    </div>
  )
}
