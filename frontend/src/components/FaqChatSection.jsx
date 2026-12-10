import React, { useState } from 'react';

const FAQ_ITEMS = [
  {
    id: 'preview',
    question: 'Can I see it before I pay?',
    answer:
      'Yes. Every gift has a free preview with your own names and photos, exactly as they will see it. You pay only when you are happy with it.',
  },
  {
    id: 'no-link',
    question: "Money left my account but I didn't get a link",
    answer:
      'Please share your payment screenshot or transaction ID with us on WhatsApp at +91 84348 44427, and we will send your link right away.',
  },
  {
    id: 'how-long',
    question: 'How long until I get my link?',
    answer:
      'Your personalized link is generated instantly right after your payment is confirmed.',
  },
  {
    id: 'how-send',
    question: 'How do I send it to them?',
    answer:
      'Once generated, you get a direct shareable link that you can copy and send via WhatsApp, Instagram, or SMS.',
  },
  {
    id: 'stay-live',
    question: 'How long does it stay live?',
    answer:
      'Your gift link stays live for 1 full year so you and your special person can revisit the memories anytime.',
  },
  {
    id: 'cost',
    question: 'What does it cost?',
    answer:
      'Creating and previewing is completely free. Unlocking the final shareable link starts at ₹99.',
  },
  {
    id: 'midnight',
    question: 'Can it open at exactly midnight?',
    answer:
      'Yes! You can set a countdown timer so the surprise unlocks at midnight on their special day.',
  },
  {
    id: 'privacy',
    question: 'Who else can see our photos?',
    answer:
      'Only people who have your private link can view it. Your photos and messages are never listed publicly.',
  },
  {
    id: 'paid-twice',
    question: 'I paid twice by mistake. What now?',
    answer:
      'No worries at all—just message us on WhatsApp with both payment details and we will refund the extra payment within 24 hours.',
  },
];

export default function FaqChatSection() {
  const [selectedId, setSelectedId] = useState('preview');

  const activeFaq = FAQ_ITEMS.find((item) => item.id === selectedId);
  const remainingFaqs = FAQ_ITEMS.filter((item) => item.id !== selectedId);

  return (
    <section className="min-h-screen w-full bg-[#FBF4F6] px-6 py-16 md:px-16 lg:px-24 flex items-center">
      <div className="mx-auto max-w-6xl w-full grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">

        {/* Left Column */}
        <div className="lg:col-span-5 pt-4">
          <h2 className="font-serif text-4xl sm:text-5xl font-bold text-[#1E1E1E] leading-[1.12] tracking-tight">
            Ask us anything
            <br />
            before you pay
          </h2>

          <p className="mt-4 text-base sm:text-lg text-[#5E585A]">
            These are the questions people send us most. Tap one.
          </p>
        </div>

        {/* Right Column */}
        <div className="lg:col-span-7">
          <div className="rounded-3xl bg-[#FDF9FA] border border-[#EFE3E6] shadow-[0_8px_30px_rgba(0,0,0,0.03)] overflow-hidden">

            {/* Chat Header */}
            <div className="px-6 py-4 border-b border-[#EFE3E6] flex items-center gap-3.5 bg-[#FDF9FA]">
              <div className="h-9 w-9 rounded-full bg-[#FCE8EE] flex items-center justify-center shrink-0">
                <svg
                  className="w-4 h-4 text-[#C81E4C]"
                  fill="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                </svg>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-[#1E1E1E]">
                  OurMoments
                </h3>

                <p className="text-xs text-[#6E6769]">
                  also on{' '}
                  <a
                    href="https://wa.me/918434844427"
                    target="_blank"
                    rel="noreferrer"
                    className="underline decoration-[#6E6769] hover:text-[#C81E4C]"
                  >
                    WhatsApp: +91 84348 44427
                  </a>
                </p>
              </div>
            </div>

            {/* Chat Messages */}
            <div className="p-6 space-y-4">

              <div className="flex justify-start">
                <div className="rounded-2xl rounded-tl-sm bg-[#F5ECEE] px-4 py-2.5 text-sm text-[#2A2627]">
                  Hi! What would you like to know?
                </div>
              </div>

              {activeFaq && (
                <>
                  <div className="flex justify-end">
                    <div className="rounded-full bg-[#C81E4C] px-5 py-2.5 text-sm font-medium text-white shadow-sm">
                      {activeFaq.question}
                    </div>
                  </div>

                  <div className="flex justify-start">
                    <div className="max-w-[85%] rounded-2xl rounded-tl-sm bg-[#F5ECEE] px-4 py-3 text-sm leading-relaxed text-[#2A2627]">
                      {activeFaq.answer}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Question Chips */}
            <div className="px-6 py-5 border-t border-[#EFE3E6] bg-[#FAF4F6]/60">
              <div className="flex flex-wrap gap-2.5">
                {remainingFaqs.map((faq) => (
                  <button
                    key={faq.id}
                    type="button"
                    onClick={() => setSelectedId(faq.id)}
                    className="rounded-xl border border-[#EADCE0] bg-white px-3.5 py-2 text-left text-xs sm:text-sm text-[#3A3536] transition-all hover:border-[#C81E4C] hover:text-[#C81E4C] active:scale-[0.99] cursor-pointer"
                  >
                    {faq.question}
                  </button>
                ))}
              </div>
            </div>

          </div>
        </div>

      </div>
    </section>
  );
}

