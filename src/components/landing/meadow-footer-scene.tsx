import { cn } from "@/lib/utils";

/**
 * Illustrated swaying oak tree rooted into the meadow above the footer.
 * Uses layered storybook foliage clusters with gentle GPU-only breeze sway.
 */
export function AnimatedMeadowTree({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 320 340"
      fill="none"
      aria-hidden="true"
      className={cn("pointer-events-none select-none overflow-visible", className)}
    >
      <g className="sr-tree-sway">
        {/* Trunk & roots */}
        <path
          d="M150 334C154 294 156 246 154 196C146 178 128 164 108 152L116 140C134 150 148 162 158 176C160 156 164 138 170 122L184 128C178 144 176 160 176 178C190 164 206 152 224 144L230 158C210 166 192 178 180 198C178 248 182 296 196 334C186 332 176 328 168 326C160 328 154 332 150 334Z"
          fill="#7D441B"
          stroke="#2E1807"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        {/* Root flares */}
        <path
          d="M152 316C140 324 126 330 112 334C128 335 144 335 156 332"
          fill="#6A3814"
          stroke="#2E1807"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M188 314C202 323 218 330 232 334C216 335 200 335 186 332"
          fill="#6A3814"
          stroke="#2E1807"
          strokeWidth="2"
          strokeLinecap="round"
        />
        {/* Bark highlights */}
        <path
          d="M164 204C163 238 163 274 160 310M172 214C172 246 174 282 178 312"
          stroke="#A8622E"
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.7"
        />

        {/* Deep back foliage layer */}
        <g className="sr-tree-canopy-b">
          <path
            d="M78 178C46 174 28 146 38 118C28 92 48 60 78 58C88 26 126 10 162 20C196 8 238 24 248 56C278 60 296 92 284 120C298 148 278 182 244 184C230 202 198 204 178 192C154 204 122 202 106 188C96 188 86 184 78 178Z"
            fill="#2B6B24"
            stroke="#163F14"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
        </g>

        {/* Mid lush foliage clusters */}
        <g className="sr-tree-canopy-a">
          <circle cx="96" cy="134" r="46" fill="#3F892D" />
          <circle cx="152" cy="86" r="56" fill="#3F892D" />
          <circle cx="222" cy="126" r="48" fill="#3F892D" />
          <circle cx="164" cy="146" r="46" fill="#377B28" />

          {/* Sunlit upper leaf tufts */}
          <circle cx="114" cy="96" r="32" fill="#57A538" />
          <circle cx="176" cy="64" r="36" fill="#5CA93B" />
          <circle cx="228" cy="100" r="30" fill="#54A036" />
          <circle cx="144" cy="130" r="28" fill="#54A036" />
          <circle cx="200" cy="138" r="24" fill="#4B9532" />

          {/* Bright leaf highlight puffs */}
          <ellipse cx="122" cy="80" rx="18" ry="12" fill="#77BE46" opacity="0.85" />
          <ellipse cx="182" cy="52" rx="22" ry="13" fill="#7CC34A" opacity="0.85" />
          <ellipse cx="226" cy="88" rx="16" ry="10" fill="#72B942" opacity="0.8" />
          <ellipse cx="88" cy="124" rx="14" ry="9" fill="#6BB23E" opacity="0.75" />

          {/* Hand-drawn leaf accent strokes */}
          <path
            d="M112 78C118 72 128 72 134 78M168 48C178 42 190 42 198 50M218 88C226 84 234 86 238 92M140 124C148 118 158 118 164 126"
            stroke="#245A1E"
            strokeWidth="1.6"
            strokeLinecap="round"
            opacity="0.55"
          />
        </g>

        {/* Softly drifting leaves */}
        <path
          d="M106 168C114 164 120 168 118 175C112 178 106 174 106 168Z"
          fill="#6FBC41"
          stroke="#1D4B19"
          strokeWidth="1.2"
          className="sr-leaf-drift"
        />
        <path
          d="M214 176C222 172 228 176 226 183C220 186 214 182 214 176Z"
          fill="#57A538"
          stroke="#1D4B19"
          strokeWidth="1.2"
          className="sr-leaf-drift"
          style={{ animationDelay: "3.4s" }}
        />
      </g>
    </svg>
  );
}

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
