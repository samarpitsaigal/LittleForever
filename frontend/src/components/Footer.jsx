import { Link, useNavigate } from 'react-router-dom'
import { FaWhatsapp, FaInstagram } from 'react-icons/fa'
import { MdEmail } from 'react-icons/md'
import { useBirthdayLaunch } from './birthdayLaunchContext'
import { useNavigationGuard } from './navigationGuardContext'

const giftLinks = [
  'Birthday',
  'Best friend',
  'Anniversary',
  'Proposal',
  'Apology',
  'Photo puzzle',
]

const policyLinks = ['Privacy', 'Terms', 'Refunds', 'Cookies']

const Footer = () => {
  const { launchBirthday, launchAnniversary } = useBirthdayLaunch()
  const navigate = useNavigate()
  const guard = useNavigationGuard()

  const guarded = (action) => (event) => {
    if (event) event.preventDefault()
    if (guard) guard.request(action)
    else action()
  }

  return (
    <footer className="mt-16 bg-[#211d29] text-white">
      <div className="h-1 w-full bg-gradient-to-r from-pink-500 via-rose-500 to-purple-500" />

      <div className="mx-auto w-full max-w-7xl px-5 py-12 sm:px-8">
        <div className="flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
          <div className="max-w-xs">
            <h2 className="flex items-center gap-2 font-serif text-xl font-bold">
              <img
                src="/logo6.png"
                alt="LittleForever logo"
                className="h-10 w-10 object-contain"
                width={40}
                height={40}
                loading="lazy"
                draggable="false"
              />
              <span>
                Little<span className="text-pink-500">Forever</span>
              </span>
            </h2>
            <p className="mt-2 text-sm leading-6 text-gray-400">
              Gifts you build on your phone and send as one link.
            </p>
          </div>

          <nav className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-gray-300">
            {giftLinks.map((gift) => (
              <Link
                key={gift}
                to={gift === 'Birthday' ? '/birthday' : gift === 'Anniversary' ? '/anniversary' : '/'}
                onClick={
                  gift === 'Birthday'
                    ? guarded(launchBirthday)
                    : gift === 'Anniversary'
                      ? guarded(launchAnniversary)
                      : guarded(() => navigate('/'))
                }
                className="transition-colors hover:text-pink-400"
              >
                {gift}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            <a
              href="https://wa.me/917217799424"
              aria-label="WhatsApp"
              title="WhatsApp +91 72177 99424"
              className="rounded-full bg-white/5 p-2.5 text-lg text-gray-300 transition-colors hover:bg-pink-600 hover:text-white"
            >
              <FaWhatsapp />
            </a>
            <a
              href="mailto:support@littleforever.live"
              aria-label="Email"
              title="support@littleforever.live"
              className="rounded-full bg-white/5 p-2.5 text-lg text-gray-300 transition-colors hover:bg-pink-600 hover:text-white"
            >
              <MdEmail />
            </a>
            <a
              href="#instagram"
              aria-label="Instagram"
              title="@ourmoments_live"
              className="rounded-full bg-white/5 p-2.5 text-lg text-gray-300 transition-colors hover:bg-pink-600 hover:text-white"
            >
              <FaInstagram />
            </a>
          </div>
        </div>

        <div className="mt-9 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-gray-400 sm:flex-row">
          <p>© 2026 LittleForever. All rights reserved.</p>

          <div className="flex flex-wrap justify-center gap-x-5 gap-y-1">
            {policyLinks.map((policy) => (
              <a
                key={policy}
                href="#"
                className="transition-colors hover:text-pink-400"
              >
                {policy}
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  )
}

export default Footer
