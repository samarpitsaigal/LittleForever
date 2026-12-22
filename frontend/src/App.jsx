import { Route, Routes, useLocation } from 'react-router-dom'
import Home from './Pages/Home'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import Birthday from './Pages/Birthday'
import Anniversary from './Pages/Anniversary'
import Apology from './Pages/Apology'
import GiftView from './Pages/GiftView'
import AnniversaryGiftView from './Pages/AnniversaryGiftView'
import ApologyGiftView from './Pages/ApologyGiftView'
import { BirthdayLaunchProvider } from './components/BirthdayLaunchProvider'
import { NavigationGuardProvider } from './components/NavigationGuard'

function App() {
  const location = useLocation()
  const isGiftView =
    location.pathname === '/gift' ||
    location.pathname.startsWith('/gift/') ||
    location.pathname === '/anniversary/gift' ||
    location.pathname.startsWith('/anniversary/gift/') ||
    location.pathname === '/apology/gift' ||
    location.pathname.startsWith('/apology/gift/')
  const isWidePage =
    isGiftView || location.pathname === '/anniversary' || location.pathname === '/apology'

  return (
    <NavigationGuardProvider>
      <BirthdayLaunchProvider>
        <div className="min-h-screen bg-pink-50">
          {!isGiftView && <Navbar />}
          <main className={isWidePage ? '' : 'mx-auto w-full max-w-7xl px-5 sm:px-8'}>
            <Routes>
              <Route path='/' element={<Home />} />
              <Route path='/birthday' element={<Birthday/>} />
              <Route path='/anniversary' element={<Anniversary/>} />
              <Route path='/apology' element={<Apology/>} />
              <Route path='/gift' element={<GiftView />} />
              <Route path='/gift/:slug' element={<GiftView />} />
              <Route path='/anniversary/gift' element={<AnniversaryGiftView />} />
              <Route path='/anniversary/gift/:slug' element={<AnniversaryGiftView />} />
              <Route path='/apology/gift' element={<ApologyGiftView />} />
              <Route path='/apology/gift/:slug' element={<ApologyGiftView />} />
            </Routes>
          </main>
          {!isGiftView && <Footer/>}
        </div>
      </BirthdayLaunchProvider>
    </NavigationGuardProvider>
  )
}

export default App
