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
          <h2 className="mt-1 text-3xl font-bold text-gray-900">Ananya</h2>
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
        <div className="absolute -left-2 -top-6 z-20 flex w-44 flex-col gap-3 sm:static sm:w-auto sm:gap-4">
          <div className="group [perspective:1200px]">
            <div className="relative rounded-2xl shadow-xl transition-transform duration-700 ease-out [transform-style:preserve-3d] group-hover:[transform:rotateY(180deg)]">
              {/* Front */}
              <div className="rounded-2xl border border-pink-100 bg-white px-6 py-5 [backface-visibility:hidden]">
                <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-pink-400">
                  For
                </p>
                <h3 className="animate-gradient-x bg-gradient-to-r from-pink-500 via-rose-500 to-purple-500 bg-[length:200%_auto] bg-clip-text text-2xl font-extrabold text-transparent">
                  Ananya
                </h3>
                <p className="animate-gradient-x bg-gradient-to-r from-gray-500 via-pink-500 to-gray-500 bg-[length:200%_auto] bg-clip-text text-sm italic text-transparent">
                  with love, Vikki
                </p>
              </div>

              {/* Back */}
              <div className="absolute inset-0 flex flex-col justify-center rounded-2xl bg-gradient-to-br from-pink-500 via-rose-500 to-purple-600 px-6 py-5 text-white shadow-lg [backface-visibility:hidden] [transform:rotateY(180deg)]">
                <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-white/70">
                  A little surprise
                </p>
                <h3 className="mt-1 text-xl font-extrabold leading-tight">
                  Made just for you
                </h3>
                <p className="mt-1 text-sm text-white/85">
                  One playful link, full of moments.
                </p>
              </div>
            </div>
          </div>

          <span className="animate-float-soft cursor-pointer self-start rounded-full bg-pink-600 px-4 py-2 text-xs font-medium text-white shadow-lg">
            drag me, or tap to flip
          </span>
        </div>

        <img
          src="birthdayy.jpeg"
          alt="Birthday gift preview"
          className="h-[360px] w-[72%] max-w-[300px] rotate-[10deg] rounded-3xl border-4 border-black object-cover shadow-2xl ring-1 ring-pink-100 sm:h-[420px] sm:w-[45%] sm:max-w-[260px]"
        />
      </div>
    </section>
  )
}

export default Hero
