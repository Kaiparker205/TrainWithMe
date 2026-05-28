"use client";
import { useEffect, useState } from "react";
import { driver } from "driver.js";
import "driver.js/dist/driver.css";

import { useTranslation } from "react-i18next";

const AppTour = () => {
  const { t } = useTranslation();
  const [tourReady, setTourReady] = useState(false);

  useEffect(() => {
    // Wait for page to fully render
    const timeout = setTimeout(() => setTourReady(true), 1500);
    return () => clearTimeout(timeout);
  }, []);

  useEffect(() => {
    if (!tourReady) return;

    const hasSeenTour = localStorage.getItem("trainwithme-tour-seen");
    if (hasSeenTour) return;

    const driverObj = driver({
      showProgress: true,
      animate: true,
      overlayColor: "hsl(0 0% 4% / 0.85)",
      stagePadding: 8,
      stageRadius: 12,
      popoverClass: "trainwithme-tour-popover",
      nextBtnText: t("tour.nextBtn"),
      prevBtnText: t("tour.prevBtn"),
      doneBtnText: t("tour.doneBtn"),
      steps: [
        {
          element: "#home",
          popover: {
            title: t("tour.welcomeTitle"),
            description: t("tour.welcomeDesc"),
            side: "bottom",
            align: "center",
          },
        },
        {
          element: "#services",
          popover: {
            title: t("tour.servicesTitle"),
            description: t("tour.servicesDesc"),
            side: "top",
            align: "center",
          },
        },
        {
          element: "#sport-videos",
          popover: {
            title: t("tour.videosTitle"),
            description: t("tour.videosDesc"),
            side: "top",
            align: "center",
          },
        },
        {
          element: "#testimonials",
          popover: {
            title: t("tour.testimonialsTitle"),
            description: t("tour.testimonialsDesc"),
            side: "top",
            align: "center",
          },
        },
        {
          element: "#pricing",
          popover: {
            title: t("tour.pricingTitle"),
            description: t("tour.pricingDesc"),
            side: "top",
            align: "center",
          },
        },
      ],
      onDestroyed: () => {
        localStorage.setItem("trainwithme-tour-seen", "true");
      },
    });

    driverObj.drive();

    return () => {
      driverObj.destroy();
    };
  }, [tourReady, t]);

  return null;
};

export default AppTour;
