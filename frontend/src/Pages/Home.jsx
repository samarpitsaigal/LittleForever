import BirthdayWishSection from "../components/BirthWishSection"
import FaqChatSection from "../components/FaqChatSection"
import Hero from "../components/Hero"
import Ocassion from "../components/Ocassion"
import Testimonials from "../components/Testimonials"

const Home = () => {
  return (
    <div className="">
      <Hero/>
      <Ocassion/>
      <Testimonials/>
      <FaqChatSection/>
      <BirthdayWishSection/>
    </div>
  )
}

export default Home
