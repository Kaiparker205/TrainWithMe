"use client";
import { useState } from "react";
import { Play, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import Image from "next/image";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import { AIHeroPredictor } from "@/components/AIHeroPredictor";

const Hero = () => {
  const { t } = useTranslation();
  const [showVideo, setShowVideo] = useState(false);
  const heroImagePath = "/assets/images/hero-athlete.jpg";
  const videoIntroPath = "/assets/videos/intro.mp4";
    return (
    <>
      <section
        id="home"
        className="relative min-h-screen flex items-center justify-center overflow-hidden pt-20"
      >
        {/* Background Image */}
        <div className="absolute inset-0 z-0">
          <Image
            src={heroImagePath}
            alt="Athlete training"
            width={1920}
            height={1080}
            className="w-full h-full object-cover object-center animate-scale-up"
            style={{ animationDuration: "1.2s" }}
          />
          <div className="absolute inset-0 bg-gradient-to-r from-background via-background/80 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-background/50" />
        </div>

        {/* Content */}
        <div className="container mx-auto px-4 lg:px-8 relative z-10">
          <div className="max-w-2xl">
            <p
              className="text-muted-foreground mb-4 opacity-0 animate-fade-in-left tracking-widest text-sm"
              style={{ animationDelay: "0.3s" }}
            >
              {t("hero.subtitle")}
            </p>

            <h1
              className="text-5xl md:text-7xl font-heading font-bold text-foreground mb-6 opacity-0 animate-fade-in-up"
              style={{ animationDelay: "0.5s" }}
            >
              {t("hero.titlePart1")}<br />
              <span className="text-gradient">{t("hero.titlePart2")}</span>
            </h1>

            <p
              className="text-lg text-muted-foreground mb-8 max-w-lg opacity-0 animate-fade-in-up"
              style={{ animationDelay: "0.7s" }}
            >
              {t("hero.description")}
            </p>

            <div
              className="flex flex-col sm:flex-row gap-4 opacity-0 animate-fade-in-up"
              style={{ animationDelay: "0.9s" }}
            >
              <Link href="/auth">
                <Button
                  size="lg"
                  className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold px-8 py-6 text-lg animate-pulse-glow hover-scale"
                >
                  {t("hero.getStarted")}
                </Button>
              </Link>

              <Button
                variant="outline"
                size="lg"
                className="border-muted-foreground/30 hover:bg-muted text-foreground font-semibold px-8 py-6 text-lg group hover-scale"
                onClick={() => setShowVideo(true)}
              >
                <Play className="w-5 h-5 mr-2 group-hover:text-primary transition-colors" />
                {t("hero.watchIntro")}
              </Button>
            </div>

            <div className="opacity-0 animate-fade-in-up" style={{ animationDelay: "1.1s" }}>
               <AIHeroPredictor />
            </div>
          </div>
        </div>

        {/* Decorative Elements */}
        <div className="absolute bottom-10 left-1/2 -translate-x-1/2 animate-bounce">
          <div className="w-6 h-10 border-2 border-muted-foreground/30 rounded-full flex items-start justify-center p-2">
            <div className="w-1 h-2 bg-primary rounded-full animate-pulse" />
          </div>
        </div>
      </section>

      {/* Video Modal */}
      {showVideo && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-background/90 backdrop-blur-sm"
          onClick={() => setShowVideo(false)}
        >
          <div
            className="relative w-full max-w-4xl mx-4 aspect-video rounded-2xl overflow-hidden border border-border shadow-2xl shadow-primary/10"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setShowVideo(false)}
              className="absolute top-3 right-3 z-10 w-10 h-10 rounded-full bg-background/80 border border-border flex items-center justify-center text-foreground hover:bg-primary hover:text-primary-foreground transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            <iframe
              src={videoIntroPath}
              title="Platform Introduction"
              className="w-full h-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        </div>
      )}
    </>
  );
};

export default Hero;
