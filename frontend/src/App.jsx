import { Route, Routes } from 'react-router-dom'
import Home from './Pages/Home'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import Birthday from './Pages/Birthday'

function App() {
  return (
    <div className="min-h-screen bg-pink-50">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl px-5 sm:px-8">
        <Routes>
          <Route path='/' element={<Home />} />
          <Route path='/birthday' element={<Birthday/>} />
        </Routes>
      </main>
      <Footer/>
    </div>
  )
}

export default App
