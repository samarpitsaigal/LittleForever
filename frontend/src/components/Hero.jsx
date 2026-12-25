const Hero = () => {
  return (
    <section className="grid grid-cols-1 items-center gap-10 py-10 md:grid-cols-2 md:gap-14 md:py-16">
      <div className="order-2 flex flex-col gap-6 md:order-1">
        <div className="flex flex-col gap-3">
          <span className="text-xs font-semibold uppercase tracking-[0.25em] text-pink-500">
            Digital keepsake
          </span>
          <h1 className="font-serif text-4xl font-bold leading-[1.1] text-gray-900 sm:text-5xl">
            Who is it <span className="text-pink-600">for?</span>
          </h1>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-pink-500">
            Their name
          </p>
          <h2 className="mt-1 text-3xl font-bold text-gray-900">Ishita</h2>
        </div>

        <div className="border-t-2 border-dotted border-pink-300" />

        <p className="max-w-md text-base leading-relaxed text-gray-600">
          Their name goes on the tag. Inside: a bow to pull, a cake, your
          photos and a letter in your words.
        </p>

        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <p className="text-3xl font-extrabold text-gray-900">₹199</p>
          <p className="text-sm text-gray-500">
            paid once by UPI, sent as one link
          </p>
        </div>

        <button className="self-start rounded-xl bg-pink-600 px-7 py-3.5 text-sm font-semibold tracking-wide text-white shadow-lg shadow-pink-200 transition-all hover:-translate-y-0.5 hover:bg-pink-700 active:scale-95">
          Make the rest of the gift
        </button>
      </div>

      <div className="relative order-1 flex flex-col items-center gap-8 sm:flex-row sm:items-start sm:justify-center sm:gap-10 md:order-2">
        <div className="absolute -left-2 -top-6 z-20 flex w-36 flex-col gap-3 sm:static sm:w-44 sm:gap-4">
          <div className="group [perspective:1200px]">
            <div className="relative grid animate-glow-pulse rounded-2xl shadow-xl transition-transform duration-700 ease-out [transform-style:preserve-3d] group-hover:[transform:rotateY(180deg)]">
              {/* Front */}
              <div className="relative col-start-1 row-start-1 overflow-hidden rounded-2xl border border-pink-200/80 bg-gradient-to-br from-white via-pink-50 to-rose-100 px-3 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] [backface-visibility:hidden]">
                <div className="pointer-events-none absolute -right-3 -top-3 h-12 w-12 rounded-full bg-pink-200/60 blur-2xl" />
                <div className="pointer-events-none absolute -bottom-2 -left-2 h-10 w-10 rounded-full bg-rose-200/50 blur-xl" />
                <div className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 animate-shine bg-gradient-to-r from-transparent via-white/70 to-transparent" />
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-pink-500">
                  For
                </p>
                <h3 className="mt-1 animate-gradient-x bg-gradient-to-r from-pink-600 via-rose-500 to-fuchsia-500 bg-[length:200%_auto] bg-clip-text text-2xl font-extrabold leading-tight tracking-tight text-transparent drop-shadow-[0_1px_1px_rgba(236,72,153,0.25)]">
                  Ishita
                </h3>
                <p className="mt-1 text-xs font-semibold italic text-rose-500">
                  with love, Samarpit
                </p>
                <div className="mt-2 h-0.5 w-9 rounded-full bg-gradient-to-r from-pink-400 to-rose-300" />
              </div>

              {/* Back */}
              <div className="relative col-start-1 row-start-1 flex flex-col justify-center overflow-hidden rounded-2xl border border-rose-200/80 bg-gradient-to-br from-rose-50 via-pink-100 to-rose-200 px-3 py-2.5 shadow-lg [backface-visibility:hidden] [transform:rotateY(180deg)]">
                <div className="pointer-events-none absolute -bottom-2 -left-2 h-10 w-10 rounded-full bg-white/60 blur-xl" />
                <div className="pointer-events-none absolute -right-2 -top-2 h-8 w-8 rounded-full bg-pink-300/30 blur-lg" />
                <div className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 animate-shine bg-gradient-to-r from-transparent via-white/60 to-transparent" />
                <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-pink-600/80">
                  A little surprise
                </p>
                <h3 className="mt-0.5 text-sm font-extrabold leading-snug text-rose-700">
                  Made just for you
                </h3>
                <p className="mt-1 text-[11px] leading-snug text-rose-900/70">
                  One playful link, full of moments.
                </p>
                <div className="mt-1.5 inline-flex self-start animate-float-soft rounded-full bg-white/70 px-2 py-0.5 text-[9px] font-semibold text-pink-600 shadow-sm ring-1 ring-pink-200/60">
                  ✨ just for you
                </div>
              </div>
            </div>
          </div>

          <span className="animate-float-soft cursor-pointer self-start rounded-full bg-pink-600 px-4 py-2 text-xs font-medium text-white shadow-lg">
            drag me, or tap to flip
          </span>
        </div>

        <img
          src="hero4.jpeg"
          alt="Birthday gift preview"
          className="h-[400px] w-[75%] max-w-[300px] rotate-[10deg] rounded-3xl border-4 border-pink-300 object-cover shadow-2xl ring-1 ring-pink-100 sm:h-[460px] sm:w-[60%] sm:max-w-[300px]"
        />
      </div>
    </section>
  )
}

export default Hero
