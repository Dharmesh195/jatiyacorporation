import Header from '@/components/Header';
import Hero from '@/components/Hero';
import Stats from '@/components/Stats';
import ServiceChoice from '@/components/ServiceChoice';
import CardShowcase from '@/components/CardShowcase';
import About from '@/components/About';
import Bento from '@/components/Bento';
import Process from '@/components/Process';
import EmiCalculator from '@/components/EmiCalculator';
import Features from '@/components/Features';
import Locations from '@/components/Locations';
import Faq from '@/components/Faq';
import Cta from '@/components/Cta';
import Footer from '@/components/Footer';
import HelpDock from '@/components/HelpDock';

export default function Home() {
  return (
    <>
      <Header />
      <main id="main">
        <Hero />
        <Stats />
        <ServiceChoice />
        <CardShowcase />
        <About />
        <Bento />
        <Process />
        <EmiCalculator />
        <Features />
        <Locations />
        <Faq />
        <Cta />
      </main>
      <Footer />
      <HelpDock />
    </>
  );
}
