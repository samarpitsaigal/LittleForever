import React, { useState } from 'react';

const STEPS = [
  { num: '01', label: 'The star' },
  { num: '02', label: 'The cake' },
  { num: '03', label: 'Balloons' },
  { num: '04', label: 'Photos' },
  { num: '05', label: 'The letter' },
];

export default function Birthday() {
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({
    theirName: '',
    yourName: '',
    turningAge: '',
  });

  const isStep1Valid =
    formData.theirName.trim().length > 0 && formData.yourName.trim().length > 0;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleNext = (e) => {
    e.preventDefault();
    if (!isStep1Valid) return;
    // Next step logic yahan add karein
    setCurrentStep((prev) => Math.min(prev + 1, 5));
  };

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
            Who&apos;s the birthday star?
          </h1>
          <p className="mt-2.5 text-sm sm:text-base text-[#6E6365]">
            You&apos;re about to make someone&apos;s day unforgettable
          </p>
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
        
        {/* Top-Aligned Form Fields with Tab-Style Top Labels */}
        <form id="star-form" onSubmit={handleNext} className="max-w-lg w-full pt-2 space-y-6">
          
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
              Turning age{' '}
              <span className="font-normal text-[#8E8583]">(optional)</span>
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

        </form>

        {/* Bottom-Right Action Button */}
        <div className="mt-12 flex justify-end">
          <button
            type="submit"
            form="star-form"
            disabled={!isStep1Valid}
            className={`inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-medium transition-all ${
              isStep1Valid
                ? 'bg-[#C81E4C] text-white shadow-sm hover:bg-[#AE1840] cursor-pointer active:scale-[0.99]'
                : 'bg-[#E5E0DD] text-[#9E9795] cursor-not-allowed'
            }`}
          >
            <span>Let&apos;s begin</span>
            <span aria-hidden="true">→</span>
          </button>
        </div>

      </main>
    </div>
  );
}