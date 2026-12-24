import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useBirthdayLaunch } from './birthdayLaunchContext'
import { useNavigationGuard } from './navigationGuardContext'
import { prefetchPage } from '../utils/prefetch'
import { warmBackend } from '../utils/apiWarmup'

const previewImages = [
  'birthdayy.jpeg',
  'girlfriend.jpeg',
  'bestFriend.jpeg',
  'anniversary.jpeg',
]

const steps = [
  {
    title: 'Fill it in',
    text: 'Their name, a few photos and a letter.',
  },
  {
    title: 'Watch it free, then pay ₹199',
    text: 'Walk through the whole gift first. Pay by UPI only if you like it.',
  },
  {
    title: 'Send the link',
    text: 'On WhatsApp or anywhere. It stays live for 90 days.',
  },
]

const occasions = [
  {
    name: 'Birthday',
    price: '₹199',
    image: 'birthdayy.jpeg',
    description: 'A bow to pull, a cake, balloons and your letter.',
    tilt: 'hover:-rotate-3 hover:-translate-y-2',
  },
  {
    name: 'Girlfriend',
    price: '₹199',
    image: 'girlfriend.jpeg',
    description: 'Ten rooms of the two of you, opened one at a time.',
    tilt: 'hover:rotate-2 hover:-translate-y-3',
  },
  {
    name: 'Best friend',
    price: '₹199',
    image: 'bestFriend.jpeg',
    description: 'A museum of your friendship. Knock three times.',
    tilt: 'hover:-rotate-2 hover:-translate-y-3',
  },
  {
    name: 'Anniversary',
    price: '₹199',
    image: 'anniversary.jpeg',
    description: 'Your years together, as a timeline in gold.',
    tilt: 'hover:rotate-3 hover:-translate-y-2',
  },
  {
    name: 'Apology',
    price: '₹199',
    image: 'Apology.jpeg',
    description: 'Sorry, in your words — one question with a yes button.',
    tilt: 'hover:-rotate-3 hover:-translate-y-4',
  },
  {
    name: 'Proposal',
    price: '₹199',
    image: 'bestFriend.jpeg',
    description: 'Music, your photos and a question with a yes button.',
    tilt: 'hover:rotate-2 hover:-translate-y-4',
  },
  {
    name: 'Photo puzzle',
    price: '₹199',
    image: 'birthdayy.jpeg',
    description: 'Your photo, scrambled. They solve it to read your note.',
    tilt: 'hover:-rotate-2 hover:-translate-y-3',
  },
  {
    name: 'Raksha Bandhan',
    price: '₹199',
    image: 'anniversary.jpeg',
    description: 'A shut door and an unlit diya.',
    tilt: 'hover:rotate-3 hover:-translate-y-3',
  },
]

const Ocassion = () => {
  const { launchBirthday, launchAnniversary, launchApology } = useBirthdayLaunch()
  const navigate = useNavigate()
  const guard = useNavigationGuard()
  const [index, setIndex] = useState(0)
  const [activeStep, setActiveStep] = useState(0)

  const guarded = (action) => (event) => {
    if (event) event.preventDefault()
    if (guard) guard.request(action)
    else action()
  }

  useEffect(() => {
    const id = setInterval(() => {
      setIndex((i) => (i + 1) % previewImages.length)
    }, 3000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    const id = setInterval(() => {
      setActiveStep((s) => (s + 1) % steps.length)
    }, 2000)
    return () => clearInterval(id)
  }, [])

  return (
    <div className="py-14">
      <section>
        <header className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-pink-500">
            Occasions
          </p>
          <h2 className="mt-2 font-serif text-4xl font-bold text-gray-900 md:text-5xl">
            Pick the occasion
          </h2>
          <p className="mt-3 text-gray-500">
            Seven ready today. One more on the way.
          </p>
        </header>

        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {occasions.map((item) => {
            const to =
              item.name === 'Birthday'
                ? '/birthday'
                : item.name === 'Anniversary'
                  ? '/anniversary'
                  : item.name === 'Apology'
                    ? '/apology'
                    : '/'
            const onClick =
              item.name === 'Birthday'
                ? guarded(launchBirthday)
                : item.name === 'Anniversary'
                  ? guarded(launchAnniversary)
                  : item.name === 'Apology'
                    ? guarded(launchApology)
                    : guarded(() => navigate(to))

            return (
            <Link
              key={item.name}
              to={to}
              onMouseEnter={() => { prefetchPage(to); warmBackend() }}
              onFocus={() => { prefetchPage(to); warmBackend() }}
              onClick={onClick}
              className={`group block cursor-pointer rounded-2xl bg-[#faf9f5] p-3 shadow-sm transition-all duration-300 ease-out transform-gpu hover:scale-[1.03] hover:shadow-2xl ${item.tilt}`}
            >
              <div className="relative overflow-hidden rounded-xl">
                <img
                  src={item.image}
                  alt={item.name}
                  loading="lazy"
                  className="h-[240px] w-full object-cover transition duration-500 group-hover:scale-105"
                />
              </div>

              <div className="mt-4 flex items-center justify-between gap-2">
                <h3 className="text-base font-semibold text-gray-800">
                  {item.name}
                </h3>
                <p className="shrink-0 font-semibold text-gray-700">
                  {item.price}
                </p>
              </div>

              <p className="mt-1 text-sm leading-relaxed text-gray-500">
                {item.description}
              </p>
            </Link>
            )
          })}
        </div>
      </section>

      <section className="mt-24 rounded-3xl bg-[#faf9f5] px-6 py-14 md:px-12">
        <div className="grid grid-cols-1 items-center gap-12 md:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#c77e76]">
              How it works
            </p>
            <h2 className="mt-2 font-serif text-3xl font-bold leading-[1.15] text-[#252124] md:text-5xl">
              Three steps, all on your phone
            </h2>

            <div className="mt-8 space-y-4">
              {steps.map((step, i) => {
                const active = i === activeStep

                return (
                  <div
                    key={step.title}
                    className={`flex gap-5 rounded-xl border-b-2 p-4 transition-all duration-500 ${
                      active
                        ? 'scale-[1.02] border-[#d78d83] bg-white shadow-md'
                        : 'border-transparent opacity-60'
                    }`}
                  >
                    <span
                      className={`font-serif text-2xl transition-colors duration-500 ${
                        active ? 'text-[#c77e76]' : 'text-gray-300'
                      }`}
                    >
                      {i + 1}
                    </span>

                    <div>
                      <h3
                        className={`font-semibold transition-colors duration-500 ${
                          active ? 'text-gray-900' : 'text-gray-700'
                        }`}
                      >
                        {step.title}
                      </h3>

                      <p className="mt-2 text-sm leading-relaxed text-gray-500">
                        {step.text}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="relative flex items-center justify-center">
            <div className="absolute h-64 w-64 animate-pulse rounded-full bg-pink-300/40 blur-3xl" />

            <div className="animate-float-soft relative w-[280px] sm:w-[320px] md:w-[350px]">
              <div className="relative aspect-[3/4] w-full overflow-hidden rounded-[2rem] shadow-2xl ring-1 ring-pink-100">
                {previewImages.map((src, i) => (
                  <img
                    key={src}
                    src={src}
                    alt="Gift preview"
                    className={`absolute inset-0 h-full w-full object-cover transition-all duration-1000 ease-out ${
                      i === index
                        ? 'scale-100 opacity-100'
                        : 'scale-110 opacity-0'
                    }`}
                  />
                ))}
              </div>

              <div className="mt-5 flex justify-center gap-2">
                {previewImages.map((_, i) => (
                  <span
                    key={i}
                    className={`h-2 rounded-full transition-all duration-500 ${
                      i === index ? 'w-6 bg-pink-500' : 'w-2 bg-pink-200'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

export default Ocassion
