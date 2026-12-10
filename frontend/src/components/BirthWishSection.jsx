import React, { useState } from 'react';

export default function BirthdayWishSection() {
  const [isFlameLit, setIsFlameLit] = useState(true);

  return (
    <section className="w-full bg-[#FBF4F6] px-16 py-20 md:px-16 lg:px-24 ">
      <div className="mx-auto max-w-5xl">
        
        {/* Top Hero Part: Interactive Cake + Text */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-12 items-center">
          
          {/* Left: Interactive Two-Tier Cake SVG */}
          <div className="md:col-span-5 flex flex-col items-center justify-center">
            <div
              onClick={() => setIsFlameLit(!isFlameLit)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') setIsFlameLit(!isFlameLit);
              }}
              title={isFlameLit ? 'Tap the flame to make a wish!' : 'Tap to relight candle'}
              className="relative cursor-pointer select-none group flex flex-col items-center"
            >
              {/* Soft Warm Glow behind Flame */}
              <div
                className={`absolute -top-8 h-32 w-32 rounded-full bg-[#FF9E5E]/25 blur-2xl transition-opacity duration-500 pointer-events-none ${
                  isFlameLit ? 'opacity-100 scale-100' : 'opacity-0 scale-75'
                }`}
              />

              <svg
                viewBox="0 0 260 280"
                className="w-56 sm:w-64 h-auto overflow-visible"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                {/* Flame (Visible when isFlameLit is true) */}
                <g
                  className={`transition-all duration-300 origin-bottom ${
                    isFlameLit
                      ? 'opacity-100 scale-100'
                      : 'opacity-0 scale-50 pointer-events-none'
                  }`}
                >
                  {/* Outer Orange Flame */}
                  <path
                    d="M130 22 C130 22 119 42 119 52 C119 58.5 124 63 130 63 C136 63 141 58.5 141 52 C141 42 130 22 130 22 Z"
                    fill="#F26419"
                    className="animate-pulse"
                  />
                  {/* Inner Yellow Core */}
                  <path
                    d="M130 35 C130 35 124 46 124 52.5 C124 56 126.7 59 130 59 C133.3 59 136 56 136 52.5 C136 46 130 35 130 35 Z"
                    fill="#F6AE2D"
                  />
                </g>

                {/* Candle Wick */}
                <rect x="128.5" y="61" width="3" height="7" rx="1.5" fill="#4A3B3E" />

                {/* Striped Candle Body */}
                <g clipPath="url(#candleClip)">
                  <rect x="123" y="68" width="14" height="44" rx="2" fill="#FFFDFD" />
                  {/* Red Diagonal Stripes */}
                  <path d="M118 78 L142 66 L142 72 L118 84 Z" fill="#C81E4C" />
                  <path d="M118 90 L142 78 L142 84 L118 96 Z" fill="#C81E4C" />
                  <path d="M118 102 L142 90 L142 96 L118 108 Z" fill="#C81E4C" />
                  <path d="M118 114 L142 102 L142 108 L118 120 Z" fill="#C81E4C" />
                </g>
                <defs>
                  <clipPath id="candleClip">
                    <rect x="123" y="68" width="14" height="44" rx="2" />
                  </clipPath>
                </defs>

                {/* Top Cake Tier */}
                <rect x="75" y="112" width="110" height="56" rx="4" fill="#E6A9CC" />
                {/* Top Tier Scalloped Frosting */}
                <path
                  d="M75 112 H185 V123 C185 127 179 130 174 130 C169 130 165 126 165 126 C165 126 161 130 156 130 C151 130 147 126 147 126 C147 126 143 130 138 130 C133 130 129 126 129 126 C129 126 125 130 120 130 C115 130 111 126 111 126 C111 126 107 130 102 130 C97 130 93 126 93 126 C93 126 89 130 84 130 C79 130 75 127 75 123 Z"
                  fill="#F7DCEB"
                />
                {/* Top Tier Sprinkles/Dots */}
                <circle cx="95" cy="146" r="2.2" fill="#C81E4C" />
                <circle cx="118" cy="146" r="2.2" fill="#C81E4C" />
                <circle cx="142" cy="146" r="2.2" fill="#C81E4C" />
                <circle cx="165" cy="146" r="2.2" fill="#C81E4C" />

                {/* Bottom Cake Tier */}
                <rect x="45" y="168" width="170" height="68" rx="6" fill="#E3A1C7" />
                {/* Bottom Tier Scalloped Frosting */}
                <path
                  d="M45 168 H215 V180 C215 185 209 188 204 188 C199 188 195 184 195 184 C195 184 191 188 186 188 C181 188 177 184 177 184 C177 184 173 188 168 188 C163 188 159 184 159 184 C159 184 155 188 150 188 C145 188 141 184 141 184 C141 184 137 188 132 188 C127 188 123 184 123 184 C123 184 119 188 114 188 C109 188 105 184 105 184 C105 184 101 188 96 188 C91 188 87 184 87 184 C87 184 83 188 78 188 C73 188 69 184 69 184 C69 184 65 188 60 188 C55 188 45 185 45 180 Z"
                  fill="#F7DCEB"
                />

                {/* Bottom Tier Sprinkles/Dots (2 Rows) */}
                {[68, 93, 118, 142, 167, 192].map((cx) => (
                  <g key={cx}>
                    <circle cx={cx} cy="204" r="2.3" fill="#C81E4C" />
                    <circle cx={cx} cy="220" r="2.3" fill="#C81E4C" />
                  </g>
                ))}

                {/* Cake Stand / Base */}
                <rect x="36" y="236" width="188" height="7" rx="3.5" fill="#DFC3D2" />
              </svg>
            </div>
          </div>

          {/* Right: Heading, Description & CTA Button */}
          <div className="md:col-span-7 text-left">
            <p className="text-xs sm:text-sm font-medium text-[#C81E4C] tracking-wide mb-2">
              {isFlameLit
                ? 'make a wish, then tap the flame'
                : 'wish made! tap the candle to relight ✨'}
            </p>
            <h2 className="font-serif text-4xl sm:text-5xl font-bold text-[#1E1E1E] leading-[1.12] tracking-tight">
              Make a wish first.
            </h2>
            <p className="mt-4 max-w-md text-sm sm:text-base leading-relaxed text-[#5E585A]">
              On the birthday gift, a countdown holds it until 12:00 am if they tap
              the link early. ₹199, ready the moment you pay.
            </p>

            <div className="mt-7">
              <button
                type="button"
                className="rounded-full bg-[#C81E4C] px-7 py-3 text-sm font-semibold text-white shadow-[0_6px_20px_rgba(200,30,76,0.25)] transition-all hover:bg-[#B01841] active:scale-[0.98] cursor-pointer"
              >
                Make a birthday gift
              </button>
            </div>
          </div>

        </div>

        {/* Bottom Support Card: "Paid but no link?" */}
        <div className="mt-24 flex justify-center">
          <div className="relative w-full max-w-xl rounded-2xl border border-[#EFE3E6] bg-[#FAF1F4] px-7 py-7 sm:px-9 sm:py-8 shadow-[0_4px_24px_rgba(0,0,0,0.02)]">
            
            {/* Decorative Pink Striped Washi Tape on Top Center */}
            <div
              aria-hidden="true"
              className="absolute -top-3 left-1/2 -translate-x-1/2 h-6 w-20 -rotate-1 rounded-xs opacity-75"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(-45deg, #F3C6D8, #F3C6D8 5px, #FCE8F0 5px, #FCE8F0 10px)',
              }}
            />

            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-[#1E1E1E]">
                  Paid but no link?
                </h3>
                <p className="mt-1 text-xs sm:text-sm text-[#5E585A] leading-relaxed">
                  Don&apos;t pay again. Message us the UPI reference and we will send
                  your link by hand.
                </p>

                <div className="mt-4 flex flex-col items-start gap-2.5">
                  <a
                    href="https://wa.me/918434844427"
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs sm:text-sm font-semibold text-[#C81E4C] hover:underline"
                  >
                    WhatsApp +91 84348 44427
                  </a>
                  <a
                    href="mailto:support@ourmoments.live"
                    className="text-xs sm:text-sm font-medium text-[#2A2627] hover:text-[#C81E4C] transition-colors"
                  >
                    support@ourmoments.live
                  </a>
                </div>
              </div>

              {/* Right Tilted WhatsApp Badge Icon */}
              <a
                href="https://wa.me/918434844427"
                target="_blank"
                rel="noreferrer"
                aria-label="Contact on WhatsApp"
                className="shrink-0 mt-1 flex h-11 w-11 rotate-6 items-center justify-center rounded-xl border border-[#E6C5CE] bg-[#FDF7F9] text-[#C81E4C] shadow-xs transition-transform hover:rotate-0 hover:scale-105"
              >
                <svg
                  className="h-5 w-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                  <path d="M9.5 9.5c.5 2 2.5 4 4.5 4.5l1-1c.3-.3.7-.3 1-.1l1.2.8c.3.2.4.6.2.9-.5.8-1.4 1.3-2.4 1.3-3.6 0-7-3.4-7-7 0-1 .5-1.9 1.3-2.4.3-.2.7-.1.9.2l.8 1.2c.2.3.2.7-.1 1l-1 1z" />
                </svg>
              </a>
            </div>

          </div>
        </div>

      </div>
    </section>
  );
}