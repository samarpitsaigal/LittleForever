import { Link, useNavigate } from "react-router-dom"
import { CiGift } from "react-icons/ci"
import { useBirthdayLaunch } from "./birthdayLaunchContext"
import { useNavigationGuard } from "./navigationGuardContext"
import { prefetchPage } from "../utils/prefetch"
import { warmBackend } from "../utils/apiWarmup"

const links = ["Gifts", "How it works", "Help"]

const categories = [
  "Birthday",
  "Girl Friend",
  "Anniversary",
  "Apology",
  "Photo puzzle",
  "Raksha Bandhan",
]

const Navbar = () => {
  const { launchBirthday, launchAnniversary, launchApology } = useBirthdayLaunch()
  const navigate = useNavigate()
  const guard = useNavigationGuard()

  // Ask for confirmation first if the current page has unsaved work.
  const guarded = (action) => (event) => {
    if (event) event.preventDefault()
    if (guard) guard.request(action)
    else action()
  }

  return (
    <header className="sticky top-0 z-50 border-b border-dotted border-pink-200 bg-white/90 backdrop-blur">
      <div className="mx-auto w-full max-w-7xl px-5 sm:px-8">
        <div className="flex items-center justify-between gap-6 py-4">
          <Link to="/" onClick={guarded(() => navigate('/'))} className="flex items-center gap-2">
            <img
              src="heart.webp"
              width={34}
              height={34}
              alt="LittleForever heart"
              className="h-8 w-8 object-contain"
            />
            <span className="font-serif text-xl font-bold tracking-tight text-gray-900 sm:text-2xl">
              Little<span className="text-pink-600">Forever</span>
            </span>
          </Link>

          <div className="flex items-center gap-8">
            <nav className="hidden items-center gap-7 md:flex">
              {links.map((link) => (
                <Link
                  key={link}
                  to="/"
                  onClick={guarded(() => navigate('/'))}
                  className="text-sm font-medium text-gray-600 transition-colors hover:text-pink-600"
                >
                  {link}
                </Link>
              ))}
            </nav>

            <button
              type="button"
              onMouseEnter={() => { prefetchPage('/birthday'); warmBackend() }}
              onFocus={() => { prefetchPage('/birthday'); warmBackend() }}
              onClick={guarded(launchBirthday)}
              className="rounded-lg bg-pink-600 px-4 py-2.5 text-sm font-semibold tracking-wide text-white shadow-sm transition-all hover:bg-pink-700 active:scale-95"
            >
              Make a gift
            </button>
          </div>
        </div>

        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-4 [scrollbar-width:none]">
          {categories.map((category) => {
            const to =
              category === 'Birthday'
                ? '/birthday'
                : category === 'Anniversary'
                  ? '/anniversary'
                  : category === 'Apology'
                    ? '/apology'
                    : '/'
            const onClick =
              category === 'Birthday'
                ? guarded(launchBirthday)
                : category === 'Anniversary'
                  ? guarded(launchAnniversary)
                  : category === 'Apology'
                    ? guarded(launchApology)
                    : guarded(() => navigate(to))

            return (
              <Link
                key={category}
                to={to}
                onMouseEnter={() => { prefetchPage(to); warmBackend() }}
                onFocus={() => { prefetchPage(to); warmBackend() }}
                onClick={onClick}
                className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-pink-50 px-3.5 py-2 transition-colors hover:bg-pink-100"
              >
                <CiGift className="text-pink-500" />
                <span className="whitespace-nowrap text-sm font-medium text-pink-700">
                  {category}
                </span>
              </Link>
            )
          })}
        </div>
      </div>
    </header>
  )
}

export default Navbar
