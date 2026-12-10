const testimonials = [
  {
    quote:
      '"I was ver amazing to this precious gift and now i am waiting for my hubby\'s reaction"',
    image: "03020ae6-a5b3-4467-8333-08ca2246bb49.png",
    alt: "Birthday WhatsApp review",
  },
  {
    quote: '"He really liked it especially the letter part"',
    image: "03020ae6-a5b3-4467-8333-08ca2246bb49.png",
    alt: "Customer WhatsApp review",
  },
  {
    quote:
      '"Customer care I didn\'t expect they will do this as soon as possible"',
    image: "03020ae6-a5b3-4467-8333-08ca2246bb49.png",
    alt: "Customer support WhatsApp review",
  },
  {
    quote:
      '"Customer care I didn\'t expect they will do this as soon as possible"',
    image: "03020ae6-a5b3-4467-8333-08ca2246bb49.png",
    alt: "Customer support WhatsApp review",
  },
  {
    quote:
      '"Customer care I didn\'t expect they will do this as soon as possible"',
    image: "03020ae6-a5b3-4467-8333-08ca2246bb49.png",
    alt: "Customer support WhatsApp review",
  },
  {
    quote:
      '"Customer care I didn\'t expect they will do this as soon as possible"',
    image: "03020ae6-a5b3-4467-8333-08ca2246bb49.png",
    alt: "Customer support WhatsApp review",
  },
];

const quoteStyle =
  "mx-2 w-full max-w-[88%] sm:max-w-[78%] lg:max-w-[80%] rounded-xl bg-white px-3 py-3 text-center text-[12px] italic leading-5 text-[#4a4452] shadow-md sm:text-[13px] md:mx-4 md:px-4 md:text-[14px] lg:text-[15px]";

const Testimonials = () => {
  return (
    <div className="min-h-screen py-10 px-4 sm:py-14 sm:px-6 md:py-16 md:px-12">
      <div className="max-w-7xl mx-auto">
        {/* Heading */}
        <div className="mb-8 sm:mb-10 md:mb-12">
          <h1 className="text-xl sm:text-3xl md:text-5xl font-serif font-bold text-[#302a32]">
            Messages we got after the gift was opened
          </h1>

          <p className="text-gray-500 mt-2 text-[12px] sm:text-sm md:mt-4 md:text-lg">
            Real chats with customers. Names, numbers and links hidden.
          </p>
        </div>

        {/* Cards */}
        <div className="flex gap-3 overflow-x-auto snap-x snap-mandatory pb-4 md:grid md:grid-cols-2 lg:grid-cols-3 md:gap-4 md:overflow-visible md:pb-0">
          {testimonials.map((item, index) => (
            <div
              key={`${item.alt}-${index}`}
              className="relative flex min-w-[82%] shrink-0 snap-center flex-col items-center pt-2 sm:min-w-[60%] md:min-w-0"
            >
              {/* Gradient - Above Quote */}
              <div className="relative z-20 -mb-3 h-3 w-24 rounded-full bg-gradient-to-r from-pink-300 via-rose-400 to-purple-400 shadow-sm sm:h-4 sm:w-28 md:h-5 md:w-32" />

              {/* Quote - Behind Both */}
              <p className={`${quoteStyle} relative z-0 pt-5 pb-6`}>
                {item.quote}
              </p>

              {/* Image - Above Quote */}
              <img
                src={item.image}
                alt={item.alt}
                className="relative z-10 -mt-4 h-[400px] w-[90%] -translate-x-1 rotate-[2deg] rounded-2xl object-cover object-top sm:h-[420px] sm:w-[80%] sm:left-3 md:left-5 md:h-[440px] md:w-[72%] md:-translate-x-2 lg:h-[480px]"
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Testimonials;
