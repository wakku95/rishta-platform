import React from 'react';

/**
 * Lightweight inline SVG decorative background elements for the premium Light Theme.
 * Sits strictly behind content (-z-10), pointer-events-none, balanced contrast so shapes
 * are clearly visible on standard monitors while never competing with foreground text/cards.
 */
export default function SectionDecorations({ variant = 'hero' }) {
  if (variant === 'hero') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 -z-10 overflow-hidden"
      >
        {/* Soft Lavender & Warm Gold Ambient Blobs */}
        <div
          className="hidden sm:block absolute -top-20 -right-16 w-[440px] h-[440px] rounded-full opacity-70 blur-3xl"
          style={{ background: 'radial-gradient(circle, #DFCEF0 0%, rgba(223,206,240,0) 70%)' }}
        />
        <div
          className="hidden sm:block absolute -bottom-24 -left-16 w-[390px] h-[390px] rounded-full opacity-50 blur-3xl"
          style={{ background: 'radial-gradient(circle, #F7D774 0%, rgba(247,215,116,0) 70%)' }}
        />

        {/* Large Soft Rounded Geometric Triangle — Top Left (scaled down on mobile) */}
        <svg
          className="block absolute -top-6 -left-8 sm:-top-8 sm:-left-10 w-40 h-40 sm:w-80 sm:h-80 opacity-80 sm:opacity-100"
          viewBox="0 0 320 320"
          fill="none"
        >
          <path
            d="M48 36 Q28 24 32 52 L62 252 Q66 280 92 266 L266 172 Q292 158 268 142 Z"
            fill="#D9C8EC"
            fillOpacity="0.48"
            stroke="#BFA7DC"
            strokeOpacity="0.45"
            strokeWidth="1.5"
          />
        </svg>

        {/* Large Soft Rounded Geometric Triangle — Bottom Right (scaled down on mobile) */}
        <svg
          className="block absolute bottom-2 -right-6 sm:bottom-4 sm:right-2 lg:right-10 w-36 h-36 sm:w-76 sm:h-76 opacity-85 sm:opacity-100"
          viewBox="0 0 300 300"
          fill="none"
        >
          <path
            d="M250 42 Q272 30 268 56 L236 246 Q232 272 208 258 L46 164 Q22 150 46 136 Z"
            fill="#F5C84C"
            fillOpacity="0.22"
            stroke="#E5B530"
            strokeOpacity="0.38"
            strokeWidth="1.5"
          />
        </svg>

        {/* Outlined Hearts, Soft Ring & Botanical Dots — Upper Center */}
        <svg
          className="hidden md:block absolute top-8 right-[40%] w-44 h-44 text-[#6B4E8E]"
          viewBox="0 0 160 160"
          fill="none"
        >
          <circle cx="116" cy="42" r="22" stroke="#E5B530" strokeOpacity="0.35" strokeWidth="1.8" strokeDasharray="4 4" />
          <path
            d="M48 44 C48 35 37 30 31 37 C25 30 14 35 14 44 C14 55 31 65 31 65 C31 65 48 55 48 44 Z"
            fill="#E9DFF2"
            fillOpacity="0.55"
            stroke="currentColor"
            strokeOpacity="0.28"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M110 96 C110 90 102 86 98 91 C94 86 86 90 86 96 C86 104 98 111 98 111 C98 111 110 104 110 96 Z"
            fill="#FEF3C7"
            fillOpacity="0.7"
            stroke="#C9961A"
            strokeOpacity="0.38"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="68" cy="64" r="3.5" fill="#C9961A" fillOpacity="0.3" />
          <circle cx="130" cy="76" r="2.5" fill="currentColor" fillOpacity="0.25" />
        </svg>
      </div>
    );
  }

  if (variant === 'trust') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 -z-10 overflow-hidden"
      >
        {/* Soft Rounded Geometric Triangle — Top Right (scaled on mobile) */}
        <svg
          className="block absolute -right-8 top-4 sm:-right-10 sm:top-6 w-40 h-40 sm:w-80 sm:h-80 opacity-80 sm:opacity-100"
          viewBox="0 0 320 320"
          fill="none"
        >
          <path
            d="M262 38 Q284 28 278 54 L228 264 Q222 288 200 272 L46 154 Q26 138 50 126 Z"
            fill="#D4C0EA"
            fillOpacity="0.45"
            stroke="#B69AD6"
            strokeOpacity="0.4"
            strokeWidth="1.5"
          />
        </svg>

        {/* Warm Gold Rounded Triangle — Top Left */}
        <svg
          className="hidden md:block absolute top-10 -left-10 w-56 h-56"
          viewBox="0 0 240 240"
          fill="none"
        >
          <path
            d="M40 44 Q24 30 46 26 L202 58 Q222 62 208 80 L104 206 Q90 224 80 202 Z"
            fill="#F5C84C"
            fillOpacity="0.20"
            stroke="#E5B530"
            strokeOpacity="0.35"
            strokeWidth="1.5"
          />
        </svg>

        {/* Minimal Floral / Wedding Botanical Line Stem — Bottom Left */}
        <svg
          className="hidden md:block absolute bottom-2 left-8 w-56 h-56 text-[#5B437A]"
          viewBox="0 0 200 200"
          fill="none"
        >
          <path
            d="M24 176 C58 136 92 98 148 44"
            stroke="currentColor"
            strokeOpacity="0.22"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M66 130 C52 110 58 92 78 96 C76 114 72 124 66 130 Z"
            fill="#FFFDF9"
            fillOpacity="0.7"
            stroke="currentColor"
            strokeOpacity="0.24"
            strokeWidth="1.7"
          />
          <path
            d="M96 98 C116 94 128 106 118 122 C104 118 98 108 96 98 Z"
            fill="#F5C84C"
            fillOpacity="0.22"
            stroke="currentColor"
            strokeOpacity="0.24"
            strokeWidth="1.7"
          />
          <path
            d="M114 78 C102 60 108 44 126 48 C124 64 120 72 114 78 Z"
            fill="#FFFDF9"
            fillOpacity="0.7"
            stroke="currentColor"
            strokeOpacity="0.24"
            strokeWidth="1.7"
          />
        </svg>
      </div>
    );
  }

  if (variant === 'nationwide') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 -z-10 overflow-hidden"
      >
        {/* Interlocking Matrimonial Rings — Top Left (scaled on mobile) */}
        <svg
          className="block absolute -top-6 -left-6 sm:-top-8 sm:-left-6 w-36 h-36 sm:w-68 sm:h-68 opacity-85 sm:opacity-100"
          viewBox="0 0 240 240"
          fill="none"
        >
          <circle cx="102" cy="102" r="66" stroke="#B69AD6" strokeOpacity="0.38" strokeWidth="2.2" />
          <circle cx="142" cy="128" r="54" stroke="#E5B530" strokeOpacity="0.42" strokeWidth="2.2" />
        </svg>

        {/* Soft Warm Yellow Rounded Diamond/Square — Bottom Right */}
        <svg
          className="hidden md:block absolute -bottom-12 right-6 w-72 h-72"
          viewBox="0 0 280 280"
          fill="none"
        >
          <rect
            x="36"
            y="36"
            width="208"
            height="208"
            rx="58"
            transform="rotate(18 140 140)"
            fill="#F5C84C"
            fillOpacity="0.18"
            stroke="#E5B530"
            strokeOpacity="0.34"
            strokeWidth="1.6"
          />
        </svg>

        {/* Outlined Heart & Soft Triangle — Center Right */}
        <svg
          className="hidden lg:block absolute top-14 right-12 w-40 h-40"
          viewBox="0 0 160 160"
          fill="none"
        >
          <path
            d="M116 48 C116 39 105 34 99 41 C93 34 82 39 82 48 C82 59 99 69 99 69 C99 69 116 59 116 48 Z"
            fill="#E9DFF2"
            fillOpacity="0.6"
            stroke="#8B6BB8"
            strokeOpacity="0.32"
            strokeWidth="1.8"
          />
        </svg>
      </div>
    );
  }

  if (variant === 'steps') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 -z-10 overflow-hidden"
      >
        {/* Large Soft Lavender Rounded Triangle — Center Left (scaled on mobile) */}
        <svg
          className="block absolute top-6 -left-10 sm:top-12 sm:-left-12 w-40 h-40 sm:w-76 sm:h-76 opacity-80 sm:opacity-100"
          viewBox="0 0 280 280"
          fill="none"
        >
          <path
            d="M42 48 Q26 32 48 28 L238 64 Q262 68 246 88 L118 244 Q102 264 92 240 Z"
            fill="#D4C0EA"
            fillOpacity="0.45"
            stroke="#B69AD6"
            strokeOpacity="0.4"
            strokeWidth="1.5"
          />
        </svg>

        {/* Delicate Nikah Arch & Heart Line Art — Top Right */}
        <svg
          className="hidden md:block absolute top-6 right-8 w-52 h-52"
          viewBox="0 0 180 180"
          fill="none"
        >
          <path
            d="M36 154 V84 C36 50 62 28 90 20 C118 28 144 50 144 84 V154"
            stroke="#7B5EA7"
            strokeOpacity="0.26"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M46 154 V87 C46 58 68 38 90 31 C112 38 134 58 134 87 V154"
            stroke="#E5B530"
            strokeOpacity="0.42"
            strokeWidth="1.5"
            strokeDasharray="4 4"
            strokeLinecap="round"
          />
          <path
            d="M103 76 C103 69 95 65 90 70 C85 65 77 69 77 76 C77 84 90 92 90 92 C90 92 103 84 103 76 Z"
            fill="#F5C84C"
            fillOpacity="0.28"
            stroke="#7B5EA7"
            strokeOpacity="0.32"
            strokeWidth="1.7"
          />
        </svg>
      </div>
    );
  }

  if (variant === 'hub') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 -z-10 overflow-hidden"
      >
        {/* Soft Rounded Yellow Triangle — Top Right (scaled on mobile) */}
        <svg
          className="block absolute -top-4 -right-4 sm:-top-6 sm:right-6 w-36 h-36 sm:w-68 sm:h-68 opacity-85 sm:opacity-100"
          viewBox="0 0 260 260"
          fill="none"
        >
          <path
            d="M212 34 Q234 26 228 50 L188 220 Q182 242 162 228 L38 132 Q20 118 42 108 Z"
            fill="#F5C84C"
            fillOpacity="0.2"
            stroke="#E5B530"
            strokeOpacity="0.36"
            strokeWidth="1.5"
          />
        </svg>

        {/* Soft Lavender Rounded Shape — Bottom Left */}
        <div className="hidden sm:block absolute -bottom-10 -left-8 w-72 h-44 rounded-full bg-[#DAC8EE] opacity-55 border border-[#BFA7DC]/50 -rotate-12" />
      </div>
    );
  }

  // Default / 'faq' variant
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none absolute inset-0 -z-10 overflow-hidden"
    >
      {/* Rounded Geometric Triangle — Top Left (scaled on mobile) */}
      <svg
        className="block absolute top-4 -left-6 sm:top-10 sm:left-6 w-36 h-36 sm:w-56 sm:h-56 opacity-80 sm:opacity-100"
        viewBox="0 0 200 200"
        fill="none"
      >
        <path
          d="M36 38 Q24 26 42 24 L172 52 Q188 56 176 70 L84 174 Q72 188 64 170 Z"
          fill="#D4C0EA"
          fillOpacity="0.38"
          stroke="#9E82C4"
          strokeOpacity="0.38"
          strokeWidth="1.8"
        />
      </svg>

      {/* Botanical Leaf & Heart Accent — Bottom Right */}
      <svg
        className="hidden md:block absolute bottom-6 right-8 w-52 h-52 text-[#5B437A]"
        viewBox="0 0 180 180"
        fill="none"
      >
        <path
          d="M148 152 C122 118 94 86 48 44"
          stroke="currentColor"
          strokeOpacity="0.22"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M114 114 C128 96 122 78 104 82 C106 98 109 108 114 114 Z"
          fill="#FFFDF9"
          fillOpacity="0.75"
          stroke="currentColor"
          strokeOpacity="0.25"
          strokeWidth="1.6"
        />
        <path
          d="M84 82 C66 78 56 90 64 104 C76 100 82 92 84 82 Z"
          fill="#F5C84C"
          fillOpacity="0.26"
          stroke="currentColor"
          strokeOpacity="0.25"
          strokeWidth="1.6"
        />
      </svg>
    </div>
  );
}
