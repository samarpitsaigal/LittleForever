import { useState } from 'react';

const STEPS = [
  { num: '01', label: 'The star' },
  { num: '02', label: 'The cake' },
  { num: '03', label: 'Balloons' },
  { num: '04', label: 'Photos' },
  { num: '05', label: 'The letter' },
];

const STEP_META = {
  1: {
    heading: "Who's the birthday star?",
    sub: "You're about to make someone's day unforgettable",
  },
  2: {
    heading: 'Pick their cake',
    sub: 'Choose a sweet style for the celebration',
  },
  3: {
    heading: 'Add the balloons',
    sub: 'A little extra pop for their big day',
  },
  4: {
    heading: 'Add photos',
    sub: 'A few memories to make it personal',
  },
  5: {
    heading: 'Write the letter',
    sub: 'Say what you really feel',
  },
};

const CAKES = [
  { id: 'chocolate', name: 'Chocolate Bliss', emoji: '🎂', note: 'Rich, classic & loved by all' },
  { id: 'strawberry', name: 'Strawberry Dream', emoji: '🍰', note: 'Sweet, pink & full of joy' },
  { id: 'vanilla', name: 'Vanilla Sprinkle', emoji: '🧁', note: 'Light, fun & celebratory' },
];

const SUGGESTIONS = [
  'You make every day brighter',
  'Stay awesome, always',
  'More laughs, more memories',
  'Cheers to your best year',
  'Forever grateful for you',
  'Keep shining, birthday star',
];

function BalloonIcon({ className }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <ellipse cx="12" cy="9" rx="6" ry="7" />
      <path d="M12 16v2" />
      <path d="M10.5 18h3l-1.5 2z" fill="currentColor" stroke="none" />
      <path d="M12 20c0 1.2-.8 1.8-.8 2.8" />
    </svg>
  );
}

export default function Birthday() {
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({
    theirName: '',
    yourName: '',
    turningAge: '',
    balloonMessages: ['', '', '', '', ''],
  });
  const [selectedCake, setSelectedCake] = useState('');
  const [suggestionWarning, setSuggestionWarning] = useState('');

  const isStep1Valid =
    formData.theirName.trim().length > 0 && formData.yourName.trim().length > 0;
  const isStep2Valid = selectedCake !== '';
  const isStep3Valid = formData.balloonMessages.some((m) => m.trim().length > 0);

  const canContinue =
    (currentStep === 1 && isStep1Valid) ||
    (currentStep === 2 && isStep2Valid) ||
    (currentStep === 3 && isStep3Valid) ||
    currentStep > 3;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleBalloonChange = (index, value) => {
    setSuggestionWarning('');
    setFormData((prev) => {
      const next = [...prev.balloonMessages];
      next[index] = value.slice(0, 50);
      return { ...prev, balloonMessages: next };
    });
  };

  const handleSuggestionClick = (text) => {
    const emptyIndex = formData.balloonMessages.findIndex((m) => m.trim() === '');
    if (emptyIndex === -1) {
      setSuggestionWarning('All 5 balloon fields are already filled.');
      return;
    }
    setSuggestionWarning('');
    setFormData((prev) => {
      const next = [...prev.balloonMessages];
      next[emptyIndex] = text.slice(0, 50);
      return { ...prev, balloonMessages: next };
    });
  };

  const handleNext = (e) => {
    e.preventDefault();
    if (!canContinue) return;
    setCurrentStep((prev) => Math.min(prev + 1, 5));
  };

  const meta = STEP_META[currentStep] || STEP_META[1];

  return (
    <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-12 bg-[#FAF7F5] text-[#1E1E1E]">
      {/* Left Sidebar Panel (Soft Blush Gradient + Doodles + Stepper) */}
      <aside className="relative lg:col-span-5 bg-gradient-to-b from-[#F5DCE3] via-[#F7E6EA] to-[#F9F3F2] px-8 py-10 sm:px-12 sm:py-12 flex flex-col justify-between overflow-hidden border-b lg:border-b-0 lg:border-r border-[#EDE3E4]">
        {/* Subtle Hand-Drawn Line Doodles (SVG) */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-45"
          viewBox="0 0 400 700"
          fill="none"
        >
          {/* Top-right Party Popper */}
          <g transform="translate(325, 25) rotate(12)" stroke="#D98A4E" strokeWidth="1.4" strokeLinecap="round">
            <path d="M0 24 L14 6 L22 20 Z" />
            <path d="M18 4 L24 0 M23 10 L30 9 M14 0 L13 -6" />
          </g>

          {/* Mini Cake Doodle */}
          <g transform="translate(260, 125) rotate(-8)" stroke="#D97A8A" strokeWidth="1.4" strokeLinecap="round">
            <rect x="4" y="14" width="24" height="12" rx="2" />
            <path d="M4 19 Q10 22 16 19 T28 19" />
            <line x1="16" y1="8" x2="16" y2="14" />
            <circle cx="16" cy="5" r="1.5" />
          </g>

          {/* Balloon Doodle */}
          <g transform="translate(175, 375)" stroke="#D97A8A" strokeWidth="1.4" strokeLinecap="round">
            <ellipse cx="12" cy="14" rx="10" ry="12" />
            <path d="M12 26 L10 29 L14 29 Z" />
            <path d="M12 29 C12 35 9 39 11 45" />
          </g>

          {/* Cake + Star Doodle */}
          <g transform="translate(265, 385)" stroke="#D98A4E" strokeWidth="1.4" strokeLinecap="round">
            <rect x="4" y="18" width="28" height="14" rx="2" />
            <line x1="13" y1="11" x2="13" y2="18" />
            <line x1="23" y1="11" x2="23" y2="18" />
            <path d="M38 4 L40 9 L45 9 L41 12 L42 17 L38 14 L34 17 L35 12 L31 9 L36 9 Z" />
          </g>

          {/* Gift Box Doodle */}
          <g transform="translate(335, 375) rotate(8)" stroke="#D97A8A" strokeWidth="1.4" strokeLinecap="round">
            <rect x="4" y="10" width="20" height="16" rx="1.5" />
            <rect x="2" y="6" width="24" height="4" rx="1" />
            <line x1="14" y1="6" x2="14" y2="26" />
          </g>
        </svg>

        {/* Top Content: Badge + Step Number + Heading */}
        <div className="relative z-10">
          {/* Birthday Pill Badge */}
          <div className="inline-flex items-center gap-2 rounded-full bg-white/75 backdrop-blur-xs px-3.5 py-1.5 text-xs font-medium text-[#5A4E51] shadow-2xs">
            <svg
              className="h-3.5 w-3.5 text-[#A81C34]"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M20 21v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8" />
              <path d="M4 16s.5-1 2-1 2.5 2 4 2 2.5-2 4-2 2.5 2 4 2 2-1 2-1" />
              <path d="M2 21h20" />
              <path d="M7 8v3" />
              <path d="M12 8v3" />
              <path d="M17 8v3" />
              <path d="M7 4h.01" />
              <path d="M12 4h.01" />
              <path d="M17 4h.01" />
            </svg>
            <span>Birthday</span>
          </div>

          {/* Big Step Indicator: 01 / 05 */}
          <div className="mt-8 flex items-baseline gap-1.5">
            <span className="font-serif text-7xl sm:text-8xl font-bold tracking-tight text-[#A61731] leading-none">
              {String(currentStep).padStart(2, '0')}
            </span>
            <span className="text-sm font-medium text-[#8C7B7E]">/ 05</span>
          </div>

          {/* Step Heading */}
          <h1 className="mt-5 font-serif text-3xl sm:text-4xl font-bold text-[#1E1E1E] tracking-tight">
            {meta.heading}
          </h1>
          <p className="mt-2.5 text-sm sm:text-base text-[#6E6365]">{meta.sub}</p>
        </div>

        {/* Bottom Progress Stepper List */}
        <nav aria-label="Progress" className="relative z-10 mt-12 pt-4">
          <ul className="divide-y divide-[#E7D8DA]">
            {STEPS.map((step, idx) => {
              const stepNumber = idx + 1;
              const isActive = stepNumber === currentStep;
              return (
                <li key={step.num} className="py-3 flex items-center gap-4 text-xs sm:text-sm">
                  <span
                    className={`font-semibold tracking-wider ${
                      isActive ? 'text-[#A61731]' : 'text-[#B5A9AB]'
                    }`}
                  >
                    {step.num}
                  </span>
                  <span
                    className={`${
                      isActive
                        ? 'font-semibold text-[#1E1E1E]'
                        : 'font-normal text-[#A89D9F]'
                    }`}
                  >
                    {step.label}
                  </span>
                </li>
              );
            })}
          </ul>
        </nav>
      </aside>

      {/* Right Main Form Area */}
      <main className="lg:col-span-7 flex flex-col justify-between px-8 py-10 sm:px-16 sm:py-12">
        <form id="star-form" onSubmit={handleNext} className="max-w-2xl w-full pt-2">
          {currentStep === 1 && (
            <div className="max-w-lg space-y-6">
              {/* Field 1: Their name */}
              <div className="relative pt-5">
                <label
                  htmlFor="theirName"
                  className="absolute top-0 left-0 inline-block rounded-t-lg border border-b-0 border-[#E5DFDB] bg-[#F2EDE9] px-3 py-1 text-xs font-medium text-[#C81E4C]"
                >
                  Their name
                </label>
                <input
                  id="theirName"
                  name="theirName"
                  type="text"
                  value={formData.theirName}
                  onChange={handleChange}
                  placeholder="e.g. Ananya"
                  className="w-full rounded-xl rounded-tl-none border border-[#E5DFDB] bg-[#F5F1EE] px-4 py-3.5 text-sm sm:text-base text-[#1E1E1E] placeholder-[#9B9391] outline-none transition-colors focus:border-[#C81E4C] focus:bg-white"
                />
              </div>

              {/* Field 2: Your name */}
              <div className="relative pt-5">
                <label
                  htmlFor="yourName"
                  className="absolute top-0 left-0 inline-block rounded-t-lg border border-b-0 border-[#E5DFDB] bg-[#F2EDE9] px-3 py-1 text-xs font-medium text-[#C81E4C]"
                >
                  Your name
                </label>
                <input
                  id="yourName"
                  name="yourName"
                  type="text"
                  value={formData.yourName}
                  onChange={handleChange}
                  placeholder="e.g. Rahul"
                  className="w-full rounded-xl rounded-tl-none border border-[#E5DFDB] bg-[#F5F1EE] px-4 py-3.5 text-sm sm:text-base text-[#1E1E1E] placeholder-[#9B9391] outline-none transition-colors focus:border-[#C81E4C] focus:bg-white"
                />
              </div>

              {/* Field 3: Turning age (optional) */}
              <div className="relative pt-5">
                <label
                  htmlFor="turningAge"
                  className="absolute top-0 left-0 inline-block rounded-t-lg border border-b-0 border-[#E5DFDB] bg-[#F2EDE9] px-3 py-1 text-xs font-medium text-[#C81E4C]"
                >
                  Turning age <span className="font-normal text-[#8E8583]">(optional)</span>
                </label>
                <input
                  id="turningAge"
                  name="turningAge"
                  type="number"
                  min="1"
                  max="120"
                  value={formData.turningAge}
                  onChange={handleChange}
                  placeholder="e.g. 25"
                  className="w-full rounded-xl rounded-tl-none border border-[#E5DFDB] bg-[#F5F1EE] px-4 py-3.5 text-sm sm:text-base text-[#1E1E1E] placeholder-[#9B9391] outline-none transition-colors focus:border-[#C81E4C] focus:bg-white"
                />
              </div>
            </div>
          )}

          {currentStep === 2 && (
            <div>
              <p className="text-sm font-medium text-[#6E6365] mb-5">Choose one cake</p>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {CAKES.map((cake) => {
                  const active = selectedCake === cake.id;
                  return (
                    <button
                      key={cake.id}
                      type="button"
                      onClick={() => setSelectedCake(cake.id)}
                      className={`group relative rounded-2xl border p-5 text-left transition-all duration-200 ${
                        active
                          ? 'border-[#C81E4C] bg-[#FFF5F7] shadow-md ring-2 ring-[#F3C9D4]'
                          : 'border-[#E8E1DD] bg-white hover:-translate-y-1 hover:border-[#E7B8C5] hover:shadow-sm'
                      }`}
                    >
                      <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-[#FAF1F3] text-5xl">
                        <span aria-hidden="true">{cake.emoji}</span>
                      </div>
                      <h3 className="mt-4 text-base font-semibold text-[#1E1E1E]">{cake.name}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-[#7A7072]">{cake.note}</p>
                      {active && (
                        <span className="absolute right-4 top-4 inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#C81E4C] text-xs text-white">
                          ✓
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {currentStep === 3 && (
            <div className="max-w-xl">
              <p className="text-sm font-medium text-[#6E6365] mb-5">
                Write a short message for each balloon
              </p>
              <div className="flex flex-col gap-4">
                {formData.balloonMessages.map((msg, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-3 rounded-xl border border-[#E5DFDB] bg-[#F5F1EE] px-4 py-3 transition-colors focus-within:border-[#C81E4C] focus-within:bg-white"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FBE8ED] text-[#C81E4C]">
                      <BalloonIcon className="h-5 w-5" />
                    </div>
                    <input
                      type="text"
                      value={msg}
                      onChange={(e) => handleBalloonChange(index, e.target.value)}
                      maxLength={50}
                      placeholder={`Balloon message ${index + 1}`}
                      className="min-w-0 flex-1 bg-transparent text-sm sm:text-base text-[#1E1E1E] placeholder-[#9B9391] outline-none"
                      aria-label={`Balloon message ${index + 1}`}
                    />
                    <span className="shrink-0 text-xs font-medium tabular-nums text-[#8E8583]">
                      {msg.length}/50
                    </span>
                  </div>
                ))}
              </div>

              <p className="mt-6 text-sm text-[#6E6365]">
                Need a spark? <span className="font-medium text-[#C81E4C]">Tap to use</span>
              </p>
              <div className="mt-3 grid grid-cols-2 gap-3">
                {SUGGESTIONS.map((text) => (
                  <button
                    key={text}
                    type="button"
                    onClick={() => handleSuggestionClick(text)}
                    className="rounded-xl border border-[#E8DFDC] bg-white px-3 py-2.5 text-left text-sm text-[#5A4E51] transition-all hover:-translate-y-0.5 hover:border-[#E7B8C5] hover:bg-[#FFF8FA] hover:text-[#A61731]"
                  >
                    {text}
                  </button>
                ))}
              </div>
              {suggestionWarning && (
                <p className="mt-3 text-sm text-[#C81E4C]" role="status" aria-live="polite">
                  {suggestionWarning}
                </p>
              )}
            </div>
          )}

          {currentStep > 3 && (
            <div className="max-w-lg rounded-2xl border border-[#E8E1DD] bg-white p-8 text-center">
              <p className="text-lg font-semibold text-[#1E1E1E]">This step is coming next.</p>
              <p className="mt-2 text-sm text-[#6E6365]">
                You can keep going — the button will move you forward.
              </p>
            </div>
          )}
        </form>

        {/* Bottom-Right Action Button */}
        <div className="mt-12 flex justify-end">
          <button
            type="submit"
            form="star-form"
            disabled={!canContinue}
            className={`inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-medium transition-all ${
              canContinue
                ? 'bg-[#C81E4C] text-white shadow-sm hover:bg-[#AE1840] cursor-pointer active:scale-[0.99]'
                : 'bg-[#E5E0DD] text-[#9E9795] cursor-not-allowed'
            }`}
          >
            <span>{currentStep === 1 ? "Let's begin" : 'Continue'}</span>
            <span aria-hidden="true">&rarr;</span>
          </button>
        </div>
      </main>
    </div>
  );
}
