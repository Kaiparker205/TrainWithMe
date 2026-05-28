import AppTour from "@/components/AppTour";
import Footer from "@/components/Footer";
import Hero from "@/components/Hero";
import Navbar from "@/components/Navbar";
import Pricing from "@/components/Pricing";
import Services from "@/components/Services";
import SportVideos from "@/components/SportVideos";
import Testimonials from "@/components/Testimonials";

export default function Index() {
  return (
        <div className="min-h-screen bg-background">
      <Navbar />
      <AppTour />
      <Hero />
      <Services />
      <SportVideos />
      <Testimonials />
      <Pricing />
      <Footer />
    </div>
  );
}
