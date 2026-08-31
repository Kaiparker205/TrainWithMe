"use client";

import { useCallback } from "react";
import { usePathname } from "next/navigation";
import { driver } from "driver.js";
import "driver.js/dist/driver.css";
import { HelpCircle } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { getPageTour, ROUTES_WITH_OWN_TOUR } from "@/lib/pageTours";

interface PageTourButtonProps {
  isAdmin?: boolean;
}

const PageTourButton = ({ isAdmin }: PageTourButtonProps) => {
  const { t } = useTranslation();
  const pathname = usePathname() || "";

  const startTour = useCallback(() => {
    const steps = getPageTour(pathname).map((s) => ({
      element: s.element,
      popover: {
        title: t(s.titleKey, s.titleFallback),
        description: t(s.descKey, s.descFallback),
        side: s.side,
        align: s.align,
      },
    }));

    const driverObj = driver({
      showProgress: true,
      animate: true,
      overlayColor: "hsl(0 0% 4% / 0.85)",
      stagePadding: 8,
      stageRadius: 12,
      popoverClass: "trainwithme-tour-popover",
      nextBtnText: t("tour.nextBtn", "Next"),
      prevBtnText: t("tour.prevBtn", "Back"),
      doneBtnText: t("tour.doneBtn", "Done"),
      steps,
    });
    driverObj.drive();
  }, [pathname, t]);

  // Hidden for admins and on pages that already have their own inline tour.
  if (isAdmin) return null;
  if (ROUTES_WITH_OWN_TOUR.some((r) => pathname === r || pathname.startsWith(r + "/"))) {
    return null;
  }

  return (
    <Button
      onClick={startTour}
      size="sm"
      className="fixed bottom-5 end-5 z-40 gap-2 rounded-full shadow-lg shadow-primary/20"
      aria-label={t("tour.startButton", "Start Tour")}
    >
      <HelpCircle className="w-4 h-4" />
      <span className="hidden sm:inline">{t("tour.startButton", "Start Tour")}</span>
    </Button>
  );
};

export default PageTourButton;
