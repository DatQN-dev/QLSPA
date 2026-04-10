import About from "src/components/About/About";
import BackToTop from "src/components/BackToTop/BackToTop";
import Blog from "src/components/Blog/Blog";
import Contact from "src/components/Contact/Contact";
import Counter from "src/components/Counter/Counter";
import Hero from "src/components/Hero/Hero";
import Services from "src/components/Services/Services";
import Testimonials from "src/components/Testimonials/Testimonials";
import Event from "src/components/Event/Event";

export default function HomePage() {
  return (
    <>
      <Hero />
      <About />
      <Services />
      <Event />
      <Counter />
      <Testimonials />
      <Blog />
      <Contact />
      <BackToTop />
    </>
  );
}
