/**
 * Full-width animated swaying grass meadow transitioning seamlessly into
 * layered terracotta soil strata above the earth footer.
 */
export function GrassToSoilTransition() {
  const tufts = Array.from({ length: 30 }, (_, i) => i * 48);

  return (
    <div aria-hidden="true" className="relative w-full overflow-hidden leading-none">
      {/* Swaying multi-layer grass meadow */}
      <svg
        viewBox="0 0 1440 58"
        preserveAspectRatio="none"
        className="relative z-10 -mb-1 block h-11 w-full sm:h-14"
      >
        {/* Back dark grass ridge */}
        <g className="sr-grass-sway-c">
          {tufts.map((x, idx) => (
            <path
              key={`back-${x}`}
              d={`M${x - 8} 58 Q${x + 6} ${20 + (idx % 3) * 5} ${x + 12} ${12 + (idx % 4) * 4} Q${x + 20} 30 ${x + 28} 58 Z`}
              fill="#357323"
            />
          ))}
        </g>

        {/* Mid lush meadow blades */}
        <g className="sr-grass-sway-a">
          {tufts.map((x, idx) => (
            <path
              key={`mid-${x}`}
              d={`M${x + 4} 58 Q${x + 14} ${24 + (idx % 2) * 5} ${x + 24} ${14 + (idx % 3) * 5} Q${x + 30} 32 ${x + 42} 58 Z`}
              fill="#54A035"
            />
          ))}
        </g>

        {/* Sunlit foreground grass tips */}
        <g className="sr-grass-sway-b">
          {tufts.map((x, idx) => (
            <path
              key={`front-${x}`}
              d={`M${x + 16} 58 Q${x + 26} ${30 + (idx % 3) * 4} ${x + 34} ${20 + (idx % 2) * 5} Q${x + 40} 36 ${x + 52} 58 Z`}
              fill="#72BE42"
            />
          ))}
        </g>

        {/* Solid meadow turf base with dark organic outline */}
        <path
          d="M0 44 C180 39, 360 47, 540 42 C720 38, 900 46, 1080 41 C1260 38, 1360 44, 1440 42 L1440 58 L0 58 Z"
          fill="#4A922F"
        />
        <path
          d="M0 54 C240 51, 480 56, 720 53 C960 50, 1200 56, 1440 53 L1440 58 L0 58 Z"
          fill="#2F661E"
        />
      </svg>

      {/* Layered soil strata transition (Root Square earth cross-section) */}
      <svg
        viewBox="0 0 1440 52"
        preserveAspectRatio="none"
        className="block h-10 w-full sm:h-12"
      >
        {/* Topsoil dark root-shadow band */}
        <rect width="1440" height="52" fill="#8D4115" />
        {/* Upper warm clay stratum */}
        <path
          d="M0 10 C220 5, 420 15, 680 9 C960 4, 1180 14, 1440 8 L1440 52 L0 52 Z"
          fill="#D47434"
        />
        {/* Mid terracotta loam stratum */}
        <path
          d="M0 26 C260 21, 500 32, 760 25 C1020 19, 1240 30, 1440 24 L1440 52 L0 52 Z"
          fill="#C05F22"
        />
        {/* Deep soil footer join */}
        <path
          d="M0 40 C280 36, 540 45, 820 39 C1080 34, 1280 44, 1440 39 L1440 52 L0 52 Z"
          fill="#A9501A"
        />
        {/* Subtle earth pebbles */}
        <ellipse cx="140" cy="34" rx="8" ry="3" fill="#9A4614" opacity="0.5" />
        <ellipse cx="420" cy="18" rx="6" ry="2.5" fill="#B65B22" opacity="0.45" />
        <ellipse cx="780" cy="32" rx="9" ry="3" fill="#9A4614" opacity="0.45" />
        <ellipse cx="1140" cy="20" rx="7" ry="2.5" fill="#B65B22" opacity="0.45" />
        <ellipse cx="1320" cy="35" rx="6" ry="2.5" fill="#9A4614" opacity="0.5" />
      </svg>
    </div>
  );
}
