"use client";
import { Instagram, Twitter, Facebook, Youtube, MapPin, Phone, Mail } from "lucide-react";
import { useScrollAnimation } from "@/hooks/useScrollAnimation";

import { useTranslation } from "react-i18next";
import CurrencySwitcher from "@/components/CurrencySwitcher";

const Footer = () => {
  const { t } = useTranslation();
  const { ref, isVisible } = useScrollAnimation(0.1);

  const socialLinks = [
    { icon: Instagram, href: "#" },
    { icon: Twitter, href: "#" },
    { icon: Facebook, href: "#" },
    { icon: Youtube, href: "#" },
  ];

  const quickLinks = [
    { name: t("footer.aboutUs"), href: "#about" },
    { name: t("nav.services"), href: "#services" },
    { name: t("nav.pricing"), href: "#pricing" },
    { name: t("footer.contact"), href: "#contact" },
  ];

  const services = [
    t("services.strength"),
    t("services.cardio"),
    t("services.personal"),
    t("services.group"),
  ];

  return (
    <footer id="contact" className="bg-card border-t border-border">
      <div
        ref={ref}
        className={`container mx-auto px-4 lg:px-8 py-16 transition-all duration-700 ${
          isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
        }`}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12">
          {/* Brand */}
          <div>
            <h3 className="text-2xl font-heading font-bold text-foreground mb-4">
              Train<span className="text-primary">With</span>Me
            </h3>
            <p className="text-muted-foreground mb-6">
              {t("footer.brandDesc")}
            </p>
            <div className="flex gap-4">
              {socialLinks.map((social, index) => (
                <a
                  key={index}
                  href={social.href}
                  className="w-10 h-10 bg-muted rounded-lg flex items-center justify-center hover:bg-primary hover:text-primary-foreground transition-all duration-300 hover:scale-110 hover:-translate-y-1"
                >
                  <social.icon className="w-5 h-5" />
                </a>
              ))}
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-lg font-heading font-semibold text-foreground mb-4">
              {t("footer.quickLinks")}
            </h4>
            <ul className="space-y-3">
              {quickLinks.map((link) => (
                <li key={link.name}>
                  <a
                    href={link.href}
                    className="text-muted-foreground hover:text-primary transition-colors duration-200 hover:translate-x-1 inline-block"
                  >
                    {link.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Services */}
          <div>
            <h4 className="text-lg font-heading font-semibold text-foreground mb-4">
              {t("services.title")}
            </h4>
            <ul className="space-y-3">
              {services.map((service) => (
                <li key={service}>
                  <span className="text-muted-foreground">{service}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="text-lg font-heading font-semibold text-foreground mb-4">
              {t("footer.contactUs")}
            </h4>
            <ul className="space-y-4">
              <li className="flex items-start gap-3 group">
                <MapPin className="w-5 h-5 text-primary flex-shrink-0 mt-0.5 group-hover:animate-bounce" />
                <span className="text-muted-foreground">
                  {t("footer.address")}
                </span>
              </li>
              <li className="flex items-center gap-3 group">
                <Phone className="w-5 h-5 text-primary group-hover:animate-bounce" />
                <span className="text-muted-foreground">+1 (555) 123-4567</span>
              </li>
              <li className="flex items-center gap-3 group">
                <Mail className="w-5 h-5 text-primary group-hover:animate-bounce" />
                <span className="text-muted-foreground">info@trainwithme.com</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Copyright & Currency */}
        <div className="border-t border-border mt-12 pt-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-muted-foreground">
            © {new Date().getFullYear()} TrainWithMe. {t("footer.copyright")}
          </p>
          <div className="flex items-center gap-6">
            <CurrencySwitcher />
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
