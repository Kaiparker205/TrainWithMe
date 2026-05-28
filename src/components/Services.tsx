"use client";
import { Dumbbell, Bike, Trophy, Users, Timer, Heart } from "lucide-react";
import { useScrollAnimation } from "@/hooks/useScrollAnimation";
import { useTranslation } from "react-i18next";

type ServiceItem = {
  icon: React.ElementType;
  title: string;
  description: string;
};

const ServiceCard = ({ service, index }: { service: ServiceItem; index: number }) => {
  const { ref, isVisible } = useScrollAnimation(0.1);

  return (
    <div
      ref={ref}
      className={`group bg-card border border-border rounded-lg p-8 card-hover transition-all duration-500 ${
        isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-10"
      }`}
      style={{ transitionDelay: `${index * 100}ms` }}
    >
      <div className="w-16 h-16 bg-primary/10 rounded-lg flex items-center justify-center mb-6 group-hover:bg-primary/20 group-hover:scale-110 transition-all duration-300">
        <service.icon className="w-8 h-8 text-primary transition-transform duration-300 group-hover:rotate-6" />
      </div>

      <h3 className="text-xl font-heading font-semibold text-foreground mb-3">
        {service.title}
      </h3>

      <p className="text-muted-foreground leading-relaxed">
        {service.description}
      </p>
    </div>
  );
};

const Services = () => {
  const { t } = useTranslation();
  const { ref: headerRef, isVisible: headerVisible } = useScrollAnimation();

  const services: ServiceItem[] = [
    {
      icon: Dumbbell,
      title: t("services.strength"),
      description: t("services.strengthDesc"),
    },
    {
      icon: Heart,
      title: t("services.cardio"),
      description: t("services.cardioDesc"),
    },
    {
      icon: Bike,
      title: t("services.cycling"),
      description: t("services.cyclingDesc"),
    },
    {
      icon: Trophy,
      title: t("services.performance"),
      description: t("services.performanceDesc"),
    },
    {
      icon: Users,
      title: t("services.group"),
      description: t("services.groupDesc"),
    },
    {
      icon: Timer,
      title: t("services.personal"),
      description: t("services.personalDesc"),
    },
  ];

  return (
    <section id="services" className="py-24 bg-background">
      <div className="container mx-auto px-4 lg:px-8">
        {/* Section Header */}
        <div
          ref={headerRef}
          className={`text-center mb-16 transition-all duration-700 ${
            headerVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
          }`}
        >
          <h2 className="text-4xl md:text-5xl font-heading font-bold text-foreground mb-4">
            Our <span className="text-gradient">{t("services.title", "Services")}</span>
          </h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            {t("services.subtitle")}
          </p>
        </div>

        {/* Services Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {services.map((service, index) => (
            <ServiceCard key={service.title} service={service} index={index} />
          ))}
        </div>
      </div>
    </section>
  );
};

export default Services;
