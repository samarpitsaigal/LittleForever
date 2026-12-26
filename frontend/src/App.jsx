import { lazy, Suspense, useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import { BirthdayLaunchProvider } from './components/BirthdayLaunchProvider'
import { NavigationGuardProvider } from './components/NavigationGuard'
import { pageLoaders } from './utils/prefetch'
import { warmBackend } from './utils/apiWarmup'

const Home = lazy(pageLoaders['/'])
const Birthday = lazy(pageLoaders['/birthday'])
const Anniversary = lazy(pageLoaders['/anniversary'])
const Apology = lazy(pageLoaders['/apology'])
const GiftView = lazy(pageLoaders['/gift'])
const AnniversaryGiftView = lazy(pageLoaders['/anniversary/gift'])
const ApologyGiftView = lazy(pageLoaders['/apology/gift'])

function PageFallback() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <span className="h-7 w-7 animate-spin rounded-full border-2 border-[#F3C9D4] border-t-[#C81E4C]" />
    </div>
  )
}

function App() {
  const location = useLocation()

  useEffect(() => {
    // Wake a sleeping API while the visitor is on the landing page.
    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(() => warmBackend(), { timeout: 2000 })
    } else {
      const id = window.setTimeout(warmBackend, 300)
      return () => window.clearTimeout(id)
    }
    return undefined
  }, [])

  const isGiftView =
    location.pathname === '/gift' ||
    location.pathname.startsWith('/gift/') ||
    location.pathname === '/m' ||
    location.pathname.startsWith('/m/') ||
    location.pathname === '/anniversary/gift' ||
    location.pathname.startsWith('/anniversary/gift/') ||
    location.pathname === '/apology/gift' ||
    location.pathname.startsWith('/apology/gift/')
  const isWidePage =
    isGiftView ||
    location.pathname === '/anniversary' ||
    location.pathname === '/apology'

  return (
    <NavigationGuardProvider>
      <BirthdayLaunchProvider>
        <div className="min-h-screen bg-pink-50">
          {!isGiftView && <Navbar />}
          <main className={isWidePage ? '' : 'mx-auto w-full max-w-7xl px-5 sm:px-8'}>
            <Suspense fallback={<PageFallback />}>
              <Routes>
                <Route path='/' element={<Home />} />
                <Route path='/birthday' element={<Birthday/>} />
                <Route path='/anniversary' element={<Anniversary/>} />
                <Route path='/apology' element={<Apology/>} />
                <Route path='/m/:shareSlug' element={<GiftView />} />
                <Route path='/gift' element={<GiftView />} />
                <Route path='/gift/:slug' element={<GiftView />} />
                <Route path='/anniversary/gift' element={<AnniversaryGiftView />} />
                <Route path='/anniversary/gift/:slug' element={<AnniversaryGiftView />} />
                <Route path='/apology/gift' element={<ApologyGiftView />} />
                <Route path='/apology/gift/:slug' element={<ApologyGiftView />} />
              </Routes>
            </Suspense>
          </main>
          {!isGiftView && <Footer/>}
        </div>
      </BirthdayLaunchProvider>
    </NavigationGuardProvider>
  )
}

export default App
