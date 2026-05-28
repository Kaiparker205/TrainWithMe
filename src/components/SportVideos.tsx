"use client";
import { useState } from "react";
import { Play, X } from "lucide-react";
import { useScrollAnimation } from "@/hooks/useScrollAnimation";
import Image from "next/image";

const sportBoxingPath = "/assets/images/sport-boxing.jpg";
const sportGymPath = "/assets/images/sport-gym.jpg";
const sportRunningPath = "/assets/images/sport-running.jpg";
const sportSwimmingPath = "/assets/images/sport-swimming.jpg";

import { useTranslation } from "react-i18next";

const SportVideos = () => {
  const { t } = useTranslation();
  const { ref: headerRef, isVisible: headerVisible } = useScrollAnimation();
  const [activeVideo, setActiveVideo] = useState<any>(null);

  const videos = [
    {
      title: t("videos.boxingTitle"),
      description: t("videos.boxingDesc"),
      image: sportBoxingPath,
      category: "combat_sports",
      youtubeId: "JeEXkSBkQwo",
    },
    {
      title: t("videos.gymTitle"),
      description: t("videos.gymDesc"),
      image: sportGymPath,
      category: "fitness",
      youtubeId: "vc1E5CfRfos",
    },
    {
      title: t("videos.runningTitle"),
      description: t("videos.runningDesc"),
      image: sportRunningPath,
      category: "outdoor_sports",
      youtubeId: "kVnyY17VS9Y",
    },
    {
      title: t("videos.swimmingTitle"),
      description: t("videos.swimmingDesc"),
      image: sportSwimmingPath,
      category: "outdoor_sports",
      youtubeId: "gh5mAtmeR3Y",
    },
  ];

  return (
    <section id="sport-videos" className="py-24 bg-secondary/20">
      <div className="container mx-auto px-4 lg:px-8">
        {/* Header */}
        <div
          ref={headerRef}
          className={`text-center mb-16 transition-all duration-700 ${
            headerVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
          }`}
        >
          <h2 className="text-4xl md:text-5xl font-heading font-bold text-foreground mb-4">
            {t("videos.title")}
          </h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            {t("videos.subtitle")}
          </p>
        </div>

        {/* Video cards grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6 max-w-6xl mx-auto">
          {videos.map((video, index) => (
            <VideoCard
              key={video.title}
              video={video}
              index={index}
              onPlay={setActiveVideo}
            />
          ))}
        </div>
      </div>

      {/* Video Modal */}
      {activeVideo && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-background/90 backdrop-blur-sm"
          onClick={() => setActiveVideo(null)}
        >
          <div
            className="relative w-full max-w-xl mx-4 rounded-2xl overflow-hidden border border-border shadow-2xl shadow-primary/10"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal header */}
            <div className="flex items-center justify-between px-5 py-4 bg-card border-b border-border">
              <div>
                <h3 className="text-lg font-heading font-bold text-foreground">
                  {activeVideo.title}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {activeVideo.description}
                </p>
              </div>
              <button
                onClick={() => setActiveVideo(null)}
                className="w-9 h-9 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:bg-primary hover:text-primary-foreground transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Video embed */}
            <div className="aspect-video">
              <iframe
                src={`https://www.youtube.com/embed/${activeVideo.youtubeId}?autoplay=1&rel=0`}
                title={activeVideo.title}
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

const VideoCard = ({
  video,
  index,
  onPlay,
}: {
  video: any;
  index: number;
  onPlay: (video: any) => void;
}) => {
  const { ref, isVisible } = useScrollAnimation(0.1);

  return (
    <div
      ref={ref}
      onClick={() => onPlay(video)}
      className={`group relative rounded-xl overflow-hidden cursor-pointer transition-all duration-500 ${
        isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-12"
      }`}
      style={{ transitionDelay: `${index * 120}ms` }}
    >
      <div className="aspect-[3/4] relative">
        <Image
          width={500}
          height={500}
          src={video.image}
          alt={video.title}
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
        />
        {/* Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/30 to-transparent" />

        {/* Play button */}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <div className="w-16 h-16 rounded-full bg-primary/90 flex items-center justify-center backdrop-blur-sm shadow-lg scale-90 group-hover:scale-100 transition-transform duration-300">
            <Play className="w-7 h-7 text-primary-foreground ml-1" />
          </div>
        </div>

        {/* Text content */}
        <div className="absolute bottom-0 left-0 right-0 p-5">
          <h3 className="text-xl font-heading font-bold text-foreground mb-1">
            {video.title}
          </h3>
          <p className="text-sm text-muted-foreground">{video.description}</p>
        </div>
      </div>
    </div>
  );
};

export default SportVideos;
