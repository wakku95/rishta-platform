import React from 'react';

/**
 * Tasteful, minimal Pakistani matrimonial arch & bride-and-groom line-art SVG illustration.
 * Uses #29243A linework, #E9DFF2 soft lavender shapes, and #F5C84C warm gold accents.
 * Zero external image download and zero layout shift.
 */
export default function MatrimonialIllustration({ className = '' }) {
  return (
    <svg
      viewBox="0 0 360 200"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`select-none pointer-events-none ${className}`}
    >
      {/* Soft Lavender Backdrop Arch */}
      <path
        d="M96 184 V94 C96 50 138 22 180 14 C222 22 264 50 264 94 V184 Z"
        fill="#F7F3FA"
      />

      {/* Soft Geometric Triangle & Warm Gold Sun Accent */}
      <path
        d="M46 146 Q34 138 44 128 L92 84 Q102 74 106 88 L118 150 Q120 164 106 160 Z"
        fill="#E9DFF2"
        opacity="0.65"
      />
      <circle cx="286" cy="58" r="24" fill="#F5C84C" opacity="0.22" />
      <circle cx="72" cy="56" r="12" fill="#E9DFF2" opacity="0.75" />

      {/* Elegant Islamic / Pakistani Mehراب Arch Outline */}
      <path
        d="M108 182 V96 C108 56 144 31 180 22 C216 31 252 56 252 96 V182"
        stroke="#29243A"
        strokeOpacity="0.22"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M118 182 V99 C118 64 149 40 180 32 C211 40 242 64 242 99 V182"
        stroke="#F5C84C"
        strokeOpacity="0.75"
        strokeWidth="1.4"
        strokeDasharray="4 4"
        strokeLinecap="round"
      />

      {/* Minimal Floral Sprigs Along Left & Right of Arch */}
      <path
        d="M94 176 C84 150 82 124 88 98"
        stroke="#29243A"
        strokeOpacity="0.25"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <path
        d="M85 138 C73 132 71 120 82 118 C85 126 86 132 85 138 Z"
        fill="#E9DFF2"
        stroke="#29243A"
        strokeOpacity="0.25"
        strokeWidth="1.2"
      />
      <path
        d="M266 176 C276 150 278 124 272 98"
        stroke="#29243A"
        strokeOpacity="0.25"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <path
        d="M275 138 C287 132 289 120 278 118 C275 126 274 132 275 138 Z"
        fill="#E9DFF2"
        stroke="#29243A"
        strokeOpacity="0.25"
        strokeWidth="1.2"
      />

      {/* Minimal Dignified Groom Line Silhouette (Left — Sherwani Collar) */}
      <circle
        cx="156"
        cy="98"
        r="13"
        fill="#FFFDF9"
        stroke="#29243A"
        strokeOpacity="0.55"
        strokeWidth="1.7"
      />
      <path
        d="M134 180 C135 144 142 124 156 124 C170 124 177 144 178 180"
        fill="#FFFDF9"
        stroke="#29243A"
        strokeOpacity="0.55"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      {/* Sherwani button line */}
      <path
        d="M156 125 V172"
        stroke="#29243A"
        strokeOpacity="0.32"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      <circle cx="156" cy="138" r="1.6" fill="#F5C84C" />
      <circle cx="156" cy="148" r="1.6" fill="#F5C84C" />
      <circle cx="156" cy="158" r="1.6" fill="#F5C84C" />

      {/* Minimal Dignified Bride Line Silhouette (Right — Graceful Dupatta Drape) */}
      <path
        d="M190 100 C190 83 218 83 220 102 C222 118 228 146 232 180 H184 C186 148 190 122 190 100 Z"
        fill="#E9DFF2"
        fillOpacity="0.55"
      />
      <circle
        cx="204"
        cy="103"
        r="12"
        fill="#FFFDF9"
        stroke="#29243A"
        strokeOpacity="0.55"
        strokeWidth="1.7"
      />
      {/* Graceful Dupatta Veil Line */}
      <path
        d="M191 98 C194 84 215 84 218 100 C221 116 226 146 229 180"
        stroke="#29243A"
        strokeOpacity="0.5"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M185 180 C187 148 193 128 204 128 C215 128 221 148 223 180"
        stroke="#29243A"
        strokeOpacity="0.55"
        strokeWidth="1.7"
        strokeLinecap="round"
      />

      {/* Subtle Golden Heart Emblem Above Couple */}
      <path
        d="M189 63 C189 58.5 183 56 180 60 C177 56 171 58.5 171 63 C171 69 180 74.5 180 74.5 C180 74.5 189 69 189 63 Z"
        fill="#F5C84C"
        fillOpacity="0.35"
        stroke="#29243A"
        strokeOpacity="0.45"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Base Ground Line */}
      <path
        d="M72 182 H288"
        stroke="#EEE9F1"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
