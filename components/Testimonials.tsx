"use client";
import { Star, Quote } from "lucide-react";
import { useScrollAnimation } from "@/hooks/useScrollAnimation";

import { useTranslation } from "react-i18next";

const Testimonials = () => {
  const { t } = useTranslation();
  const { ref, isVisible } = useScrollAnimation();

  const testimonials = [
    {
      name: "Sarah Mitchell",
      role: t("services.performance"), // Use a generic role or translate specifically if needed
      avatar: "SM",
      rating: 5,
      text: t("testimonials.sarahText"),
    },
    {
      name: "Ahmed Khalil",
      role: t("services.personal"),
      avatar: "AK",
      rating: 5,
      text: t("testimonials.ahmedText"),
    },
    {
      name: "Maria Santos",
      role: t("services.personal"),
      avatar: "MS",
      rating: 5,
      text: t("testimonials.mariaText"),
    },
    {
      name: "James Cooper",
      role: t("services.personal"),
      avatar: "JC",
      rating: 4,
      text: t("testimonials.jamesText"),
    },
    {
      name: "Lina Dubois",
      role: t("services.personal"),
      avatar: "LD",
      rating: 5,
      text: t("testimonials.linaText"),
    },
    {
      name: "Omar Youssef",
      role: t("services.performance"),
      avatar: "OY",
      rating: 5,
      text: t("testimonials.omarText"),
    },
  ];

  return (
    <section id="testimonials" className="py-20 bg-background relative overflow-hidden">
      {/* Subtle background accent */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-primary/[0.02] to-transparent" />
      
      <div className="container mx-auto px-4 lg:px-8 relative z-10">
        <div
          ref={ref}
          className={`text-center mb-14 transition-all duration-700 ${
            isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
          }`}
        >
          <p className="text-primary tracking-widest text-sm font-semibold mb-3 uppercase">{t("community.tabSportZones")}</p>
          <h2 className="text-4xl md:text-5xl font-heading font-bold text-foreground mb-4">
            {t("testimonials.title")}
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            {t("testimonials.subtitle")}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
          {testimonials.map((testimonial, index) => (
            <TestimonialCard key={index} testimonial={testimonial} index={index} />
          ))}
        </div>
      </div>
    </section>
  );
};

const TestimonialCard = ({ testimonial, index }: { testimonial: any; index: number }) => {
  const { ref, isVisible } = useScrollAnimation();

  return (
    <div
      ref={ref}
      className={`bg-card border border-border rounded-2xl p-6 transition-all duration-700 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/5 ${
        isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
      }`}
      style={{ transitionDelay: `${index * 100}ms` }}
    >
      <Quote className="w-8 h-8 text-primary/30 mb-4" />
      
      <p className="text-muted-foreground text-sm leading-relaxed mb-6">
        "{testimonial.text}"
      </p>

      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-primary font-heading font-bold text-sm">
          {testimonial.avatar}
        </div>
        <div className="flex-1">
          <p className="text-foreground font-semibold text-sm">{testimonial.name}</p>
          <p className="text-muted-foreground text-xs">{testimonial.role}</p>
        </div>
        <div className="flex gap-0.5">
          {Array.from({ length: testimonial.rating }).map((_, i) => (
            <Star key={i} className="w-3.5 h-3.5 fill-primary text-primary" />
          ))}
        </div>
      </div>
    </div>
  );
};

export default Testimonials;
