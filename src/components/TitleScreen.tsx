interface TitleScreenProps {
  onStart: () => void;
}

export function TitleScreen({ onStart }: TitleScreenProps) {
  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-8 sm:p-12">
      {/* Subtle dark top vignette scrim solely behind title typography so sky stays luminous */}
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 28% 28%, rgba(28,22,16,0.52) 0%, rgba(28,22,16,0.16) 45%, rgba(28,22,16,0) 75%)',
        }}
      />

      {/* Left-third negative space bespoke SVG title lockup */}
      <div className="relative z-10 max-w-xl pt-4 sm:pt-8">
        <svg
          viewBox="0 0 540 165"
          className="w-full max-w-[490px] drop-shadow-[0_6px_18px_rgba(0,0,0,0.55)]"
          role="img"
          aria-label="Chhattisgarh – The Real Village Life"
        >
          {/* Decorative paddy-stalk & Bastar arch crest */}
          <g fill="none" stroke="#f0b650" strokeWidth="2.5" strokeLinecap="round">
            <path d="M12 36 Q28 18 48 16" />
            <path d="M18 32 L14 21 M28 24 L25 13 M39 20 L38 10" />
            <path d="M48 16 Q68 18 84 36" />
            <path d="M78 32 L82 21 M68 24 L71 13 M57 20 L58 10" />
            <circle cx="48" cy="28" r="5" fill="#d96b2b" stroke="#f8e8c8" strokeWidth="1.5" />
          </g>
          <text
            x="96"
            y="34"
            fill="#f7d996"
            fontSize="16"
            fontWeight="700"
            letterSpacing="4"
            fontFamily="Georgia, serif"
          >
            धान का कटोरा · INDIA
          </text>

          {/* Main Display Wordmark */}
          <text
            x="10"
            y="98"
            fill="#fcf6ea"
            stroke="#2a1d13"
            strokeWidth="7"
            paintOrder="stroke fill"
            fontSize="58"
            fontWeight="900"
            letterSpacing="2.5"
            fontFamily="Georgia, serif"
          >
            CHHATTISGARH
          </text>

          {/* Warm terracotta underline bar */}
          <rect x="12" y="114" width="380" height="4" rx="2" fill="#d96b2b" />
          <rect x="12" y="114" width="110" height="4" rx="2" fill="#f0b650" />

          <text
            x="12"
            y="146"
            fill="#f5e6c8"
            stroke="#241810"
            strokeWidth="4"
            paintOrder="stroke fill"
            fontSize="24"
            fontWeight="600"
            letterSpacing="5.5"
            fontFamily="system-ui, sans-serif"
          >
            THE REAL VILLAGE LIFE
          </text>
        </svg>

        <div className="pointer-events-auto mt-7 flex items-center gap-4 pl-2">
          <button
            type="button"
            data-start="true"
            onClick={onStart}
            className="cursor-pointer rounded border-2 border-[#f4cb7a] bg-[#b84c24] px-8 py-3.5 text-lg font-bold tracking-wider text-[#fff8eb] shadow-[0_6px_0_#662712,0_12px_24px_rgba(0,0,0,0.45)] transition-transform duration-150 hover:bg-[#cc5629] active:translate-y-1 active:shadow-[0_2px_0_#662712]"
          >
            Enter Village
          </button>
        </div>
      </div>

      {/* Single flat control-hint line in bottom safe margin */}
      <div className="relative z-10 flex items-center justify-center">
        <p className="text-xs font-semibold tracking-widest text-[#f6ebd4] uppercase drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)] sm:text-sm">
          WASD Move · Shift Run · Space Jump · E Interact · F Drive · C Camera · Esc Pause
        </p>
      </div>
    </div>
  );
}
