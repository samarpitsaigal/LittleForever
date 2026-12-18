import { Link } from 'react-router-dom'
import { FaHeart, FaWhatsapp, FaInstagram } from 'react-icons/fa'
import { MdEmail } from 'react-icons/md'
import { useBirthdayLaunch } from './birthdayLaunchContext'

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

  return (
    <footer className="mt-16 bg-[#211d29] text-white">
      <div className="h-1 w-full bg-gradient-to-r from-pink-500 via-rose-500 to-purple-500" />

      <div className="mx-auto w-full max-w-7xl px-5 py-12 sm:px-8">
        <div className="flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
          <div className="max-w-xs">
            <h2 className="flex items-center gap-2 font-serif text-xl font-bold">
              <FaHeart className="text-base text-pink-400" />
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
                    ? (event) => {
                        event.preventDefault()
                        launchBirthday()
                      }
                    : gift === 'Anniversary'
                      ? (event) => {
                          event.preventDefault()
                          launchAnniversary()
                        }
                      : undefined
                }
                className="transition-colors hover:text-pink-400"
              >
                {gift}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            <a
              href="https://wa.me/918434844427"
              aria-label="WhatsApp"
              title="WhatsApp +91 84348 44427"
              className="rounded-full bg-white/5 p-2.5 text-lg text-gray-300 transition-colors hover:bg-pink-600 hover:text-white"
            >
              <FaWhatsapp />
            </a>
            <a
              href="mailto:support@ourmoments.live"
              aria-label="Email"
              title="support@ourmoments.live"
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
