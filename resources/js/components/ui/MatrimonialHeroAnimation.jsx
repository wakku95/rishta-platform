import React from 'react';

/**
 * Lightweight, seamless 3.8s looping SVG + CSS animated Pakistani matrimonial illustration.
 * Features a cute, sophisticated cartoon-style bride & groom in traditional outfits gently
 * moving toward each other as a pulsing heart appears between them.
 * Transparent background, fixed viewBox (zero layout shift), respects prefers-reduced-motion.
 */
export default function MatrimonialHeroAnimation({ className = '' }) {
  return (
    <div
      className={`relative w-full aspect-[380/230] flex items-center justify-center select-none ${className}`}
      role="img"
      aria-label="Animated illustration of a Pakistani bride and groom in traditional wedding attire with a glowing heart appearing between them"
    >
      <svg
        viewBox="0 0 380 230"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full overflow-visible"
      >
        <defs>
          {/* Soft Ambient Glow Behind Couple */}
          <radialGradient id="rnAnimGlow" cx="50%" cy="52%" r="48%">
            <stop offset="0%" stopColor="#F5C84C" stopOpacity="0.28" />
            <stop offset="55%" stopColor="#E9DFF2" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#FFFDF9" stopOpacity="0" />
          </radialGradient>

          {/* Heart Gradient (Golden Rose & Soft Pink) */}
          <linearGradient id="rnHeartGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F5C84C" />
            <stop offset="52%" stopColor="#E86B94" />
            <stop offset="100%" stopColor="#C81E5A" />
          </linearGradient>

          {/* Groom Sherwani Gradient */}
          <linearGradient id="rnSherwaniGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFFDF7" />
            <stop offset="100%" stopColor="#F6EFE2" />
          </linearGradient>

          {/* Bride Lehenga & Dupatta Gradients */}
          <linearGradient id="rnBrideDressGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F6C9D8" />
            <stop offset="55%" stopColor="#E9DFF2" />
            <stop offset="100%" stopColor="#DFC9E8" />
          </linearGradient>

          <linearGradient id="rnDupattaGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FCE7EE" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#E9DFF2" stopOpacity="0.88" />
          </linearGradient>

          {/* Golden Trim Gradient */}
          <linearGradient id="rnGoldTrim" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F5C84C" />
            <stop offset="100%" stopColor="#D69E1F" />
          </linearGradient>
        </defs>

        {/* 1. Subtle Decorative Nikah Arch & Ambient Halo */}
        <ellipse cx="190" cy="128" rx="132" ry="76" fill="url(#rnAnimGlow)" className="rn-anim-halo" />

        {/* Delicate Architectural Arch Outline */}
        <path
          d="M54 202 V112 C54 62 114 26 190 26 C266 26 326 62 326 112 V202"
          stroke="#E0D3EC"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M66 202 V116 C66 72 121 38 190 38 C259 38 314 72 314 116 V202"
          stroke="#F5C84C"
          strokeWidth="1.25"
          strokeDasharray="4 6"
          opacity="0.7"
        />

        {/* Soft Ground Ribbon */}
        <ellipse cx="190" cy="204" rx="126" ry="9" fill="#E9DFF2" opacity="0.55" />

        {/* Subtle Floral Corner Accents on Arch */}
        <g opacity="0.85">
          <circle cx="84" cy="70" r="4" fill="#F5C84C" opacity="0.7" />
          <circle cx="77" cy="76" r="2.6" fill="#E889AA" opacity="0.7" />
          <circle cx="296" cy="70" r="4" fill="#F5C84C" opacity="0.7" />
          <circle cx="303" cy="76" r="2.6" fill="#E889AA" opacity="0.7" />
        </g>

        {/* ================================================================
            2. GROOM (LEFT) — Traditional Cream Sherwani, Golden Stole & Turban
            ================================================================ */}
        <g className="rn-anim-groom">
          {/* Groom Shadow */}
          <ellipse cx="132" cy="203" rx="31" ry="5.5" fill="#29243A" opacity="0.09" />

          {/* Sherwani Body */}
          <path
            d="M106 146 C106 130 118 122 132 122 C146 122 158 130 158 146 L163 196 C163 200 159 202 154 202 H110 C105 202 101 200 101 196 Z"
            fill="url(#rnSherwaniGrad)"
            stroke="#DFD4E8"
            strokeWidth="1.6"
          />

          {/* Sherwani Mandarin Collar & Golden Front Placket */}
          <path
            d="M123 122 Q132 128 141 122 L139 130 Q132 135 125 130 Z"
            fill="url(#rnGoldTrim)"
          />
          <line x1="132" y1="131" x2="132" y2="196" stroke="#E5C05C" strokeWidth="1.4" />
          <circle cx="132" cy="142" r="1.8" fill="#D69E1F" />
          <circle cx="132" cy="154" r="1.8" fill="#D69E1F" />
          <circle cx="132" cy="166" r="1.8" fill="#D69E1F" />

          {/* Soft Lavender & Gold Wedding Stole (Shawl) */}
          <path
            d="M111 132 C104 146 105 166 114 182 C118 175 121 155 121 134 Z"
            fill="#E9DFF2"
            stroke="#C9B4DF"
            strokeWidth="1.2"
          />
          <path
            d="M109 138 C105 150 106 165 113 177"
            stroke="#F5C84C"
            strokeWidth="1.2"
            strokeLinecap="round"
          />

          {/* Groom Arms (Gentle welcoming posture) */}
          <path
            d="M153 136 C163 145 164 159 156 169"
            stroke="#F6EFE2"
            strokeWidth="10"
            strokeLinecap="round"
          />
          <path
            d="M153 136 C163 145 164 159 156 169"
            stroke="#DFD4E8"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <circle cx="155" cy="171" r="4.5" fill="#F2C8AA" />

          {/* Neck */}
          <rect x="126.5" y="113" width="11" height="11" rx="5" fill="#E8B999" />

          {/* Head */}
          <circle cx="132" cy="96" r="22" fill="#F5CCB0" />

          {/* Ears */}
          <circle cx="110" cy="97" r="3.8" fill="#EDBE9E" />
          <circle cx="154" cy="97" r="3.8" fill="#EDBE9E" />

          {/* Hair / Sideburns & Neat Groom Beard */}
          <path
            d="M112 92 C112 78 122 73 132 73 C142 73 152 78 152 92 C148 84 140 81 132 81 C124 81 116 84 112 92 Z"
            fill="#322842"
          />
          <path
            d="M113 102 C115 114 123 119 132 119 C141 119 149 114 151 102 C147 109 141 113 132 113 C123 113 117 109 113 102 Z"
            fill="#3B314D"
            opacity="0.88"
          />

          {/* Expressive Cute Eyes, Brows, Rosy Cheeks & Warm Smile */}
          <path d="M120 91 Q124 88.5 128 91" stroke="#322842" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M136 91 Q140 88.5 144 91" stroke="#322842" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="124" cy="96.5" r="2.2" fill="#29243A" />
          <circle cx="124.8" cy="95.7" r="0.7" fill="#FFFFFF" />
          <circle cx="140" cy="96.5" r="2.2" fill="#29243A" />
          <circle cx="140.8" cy="95.7" r="0.7" fill="#FFFFFF" />
          <ellipse cx="118.5" cy="102" rx="3.5" ry="2" fill="#F09EB0" opacity="0.5" />
          <ellipse cx="145.5" cy="102" rx="3.5" ry="2" fill="#F09EB0" opacity="0.5" />
          <path d="M127.5 104.5 Q132 108.5 136.5 104.5" stroke="#8C4A4A" strokeWidth="1.6" strokeLinecap="round" />

          {/* Traditional Pakistani Groom Turban (Kulla / Pagri) with Golden Kalgi */}
          <path
            d="M108 86 C108 69 119 60 132 60 C145 60 156 69 156 86 C147 80 117 80 108 86 Z"
            fill="#6941A5"
          />
          <path
            d="M111 82 C121 73 142 73 153 82"
            stroke="#E9DFF2"
            strokeWidth="2.5"
            strokeLinecap="round"
            opacity="0.75"
          />
          <path
            d="M114 75 C124 68 140 68 150 75"
            stroke="#F5C84C"
            strokeWidth="2"
            strokeLinecap="round"
          />
          {/* Golden Kalgi Brooch & Plume */}
          <path
            d="M132 62 C132 52 138 48 141 51 C138 55 135 58 134 62 Z"
            fill="#F5C84C"
          />
          <circle cx="132" cy="64" r="3.4" fill="#F5C84C" stroke="#FFFDF9" strokeWidth="1.2" />
        </g>

        {/* ================================================================
            3. BRIDE (RIGHT) — Traditional Blush-Lavender Bridal Dress & Dupatta
            ================================================================ */}
        <g className="rn-anim-bride">
          {/* Bride Shadow */}
          <ellipse cx="248" cy="203" rx="33" ry="5.5" fill="#29243A" opacity="0.09" />

          {/* Back Flowing Sheer Bridal Dupatta */}
          <path
            d="M226 84 C216 106 210 144 212 192 C226 198 270 198 286 192 C288 144 282 106 270 84 C264 66 232 66 226 84 Z"
            fill="url(#rnDupattaGrad)"
            stroke="#E2C7DE"
            strokeWidth="1.4"
          />

          {/* Bridal Lehenga / Gown Silhouette */}
          <path
            d="M228 138 C230 125 239 121 248 121 C257 121 266 125 268 138 L280 196 C280 200 276 202 271 202 H225 C220 202 216 200 216 196 Z"
            fill="url(#rnBrideDressGrad)"
            stroke="#D9B7D6"
            strokeWidth="1.5"
          />

          {/* Golden Bridal Embroidery Trim (Neckline & Hem) */}
          <path
            d="M237 123 Q248 132 259 123"
            stroke="url(#rnGoldTrim)"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M220 191 Q248 197 276 191"
            stroke="url(#rnGoldTrim)"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <circle cx="248" cy="136" r="2" fill="#F5C84C" />
          <circle cx="240" cy="144" r="1.5" fill="#F5C84C" />
          <circle cx="256" cy="144" r="1.5" fill="#F5C84C" />

          {/* Soft Draped Dupatta Sash across Shoulder */}
          <path
            d="M227 132 C236 146 252 158 269 166"
            stroke="#F5C84C"
            strokeWidth="1.5"
            strokeDasharray="2 3"
            opacity="0.85"
          />

          {/* Bride Hand */}
          <path
            d="M228 137 C219 147 219 159 227 168"
            stroke="#F6C9D8"
            strokeWidth="9"
            strokeLinecap="round"
          />
          <circle cx="228" cy="170" r="4.2" fill="#F5CCB0" />
          {/* Tiny Golden Bangles */}
          <line x1="224" y1="165" x2="230" y2="167" stroke="#F5C84C" strokeWidth="2.2" strokeLinecap="round" />

          {/* Neck + Delicate Golden Bridal Necklace */}
          <rect x="243" y="112" width="10" height="11" rx="5" fill="#EBBFA1" />
          <path
            d="M240 121 Q248 126.5 256 121"
            stroke="#F5C84C"
            strokeWidth="2"
            strokeLinecap="round"
          />

          {/* Head */}
          <circle cx="248" cy="96" r="21.5" fill="#F7D2B8" />

          {/* Hair Parting under Dupatta */}
          <path
            d="M228 94 C228 79 237 74 248 74 C259 74 268 79 268 94 C263 85 256 82 248 82 C240 82 233 85 228 94 Z"
            fill="#2E243D"
          />

          {/* Golden Jhumka Earrings */}
          <circle cx="227" cy="102" r="2.6" fill="#F5C84C" />
          <circle cx="269" cy="102" r="2.6" fill="#F5C84C" />

          {/* Golden Maang Tikka (Forehead Ornament) */}
          <line x1="248" y1="74" x2="248" y2="83" stroke="#F5C84C" strokeWidth="1.4" />
          <circle cx="248" cy="84.5" r="2.6" fill="#F5C84C" stroke="#FFFDF9" strokeWidth="0.8" />

          {/* Dupatta Crown Border over Head */}
          <path
            d="M225 90 C226 70 237 64 248 64 C259 64 270 70 271 90"
            stroke="#F5C84C"
            strokeWidth="2"
            strokeLinecap="round"
          />

          {/* Expressive Cute Eyes, Eyelashes, Rosy Cheeks & Gentle Smile */}
          <path d="M236 92 Q240 89.5 244 92" stroke="#322842" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M252 92 Q256 89.5 260 92" stroke="#322842" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="240" cy="97" r="2.2" fill="#29243A" />
          <circle cx="240.8" cy="96.2" r="0.7" fill="#FFFFFF" />
          <circle cx="256" cy="97" r="2.2" fill="#29243A" />
          <circle cx="256.8" cy="96.2" r="0.7" fill="#FFFFFF" />
          <ellipse cx="234.5" cy="102.5" rx="3.8" ry="2.1" fill="#F098B0" opacity="0.58" />
          <ellipse cx="261.5" cy="102.5" rx="3.8" ry="2.1" fill="#F098B0" opacity="0.58" />
          <path d="M244 105 Q248 108.5 252 105" stroke="#B5486A" strokeWidth="1.6" strokeLinecap="round" />
        </g>

        {/* ================================================================
            4. ANIMATED FLOATING / PULSING HEART & GOLDEN SPARKLES BETWEEN THEM
            ================================================================ */}
        <g className="rn-anim-heart-wrap" transform="translate(190, 96)">
          {/* Soft Heart Aura */}
          <circle cx="0" cy="0" r="22" fill="#F5C84C" opacity="0.18" className="rn-anim-heart-ring" />

          {/* Main Sculpted Heart */}
          <path
            d="M0 14 C-1.5 12.6 -16 2.5 -16 -6.5 C-16 -12.5 -11.4 -16.8 -6 -16.8 C-2.6 -16.8 0 -14.8 0 -12.2 C0 -14.8 2.6 -16.8 6 -16.8 C11.4 -16.8 16 -12.5 16 -6.5 C16 2.5 1.5 12.6 0 14 Z"
            fill="url(#rnHeartGrad)"
            stroke="#FFFDF9"
            strokeWidth="1.8"
            className="rn-anim-heart"
          />
          {/* Subtle Gloss Highlight on Heart */}
          <path
            d="M-9.5 -8.5 C-9.5 -11.2 -7.2 -12.8 -5 -12.5"
            stroke="#FFFFFF"
            strokeWidth="1.6"
            strokeLinecap="round"
            opacity="0.7"
          />
        </g>

        {/* Delicate Rising Sparkles */}
        <g className="rn-anim-sparkle-1">
          <path d="M174 68 L175.6 71.8 L179.4 73.4 L175.6 75 L174 78.8 L172.4 75 L168.6 73.4 L172.4 71.8 Z" fill="#F5C84C" />
        </g>
        <g className="rn-anim-sparkle-2">
          <path d="M207 62 L208.3 65.2 L211.5 66.5 L208.3 67.8 L207 71 L205.7 67.8 L202.5 66.5 L205.7 65.2 Z" fill="#E889AA" />
        </g>
        <g className="rn-anim-sparkle-3">
          <circle cx="190" cy="54" r="2.3" fill="#B592DC" />
        </g>
      </svg>
    </div>
  );
}
